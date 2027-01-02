<script lang="ts">
	/**
	 * The guide's input: grows with the text, Enter sends, Shift+Enter breaks the line, Stop while
	 * she answers. One lantern lies under it. It wakes when the field has the reader's hand, keeps
	 * under the words as they are typed, widens as they leave, and rows to and fro until she is done.
	 */
	import { onDestroy } from 'svelte';
	import { lift } from '$lib/guideMotion';
	import { storyAsk } from '$lib/storyAsk.svelte';
	import { GUIDE } from '$lib/guide';
	import { reading } from '$lib/readingState.svelte';
	import { resolve } from '$app/paths';

	let {
		id,
		large = false,
		onsend
	}: { id: string; large?: boolean; onsend: () => void } = $props();

	const ko = $derived(reading.lang === 'ko');
	const max = $derived(large ? 220 : 160);

	let field = $state<HTMLTextAreaElement | undefined>();
	const ready = $derived(!!storyAsk.input.trim());

	/* Where the lantern stands: under the caret, in pixels from the box's left edge. */
	let at = $state(40);
	let sent = $state(false);
	let sentTimer: ReturnType<typeof setTimeout> | undefined;
	let ruler: CanvasRenderingContext2D | null = null;
	onDestroy(() => clearTimeout(sentTimer));

	function follow() {
		if (!field) return;
		const cs = getComputedStyle(field);
		ruler ??= document.createElement('canvas').getContext('2d');
		if (!ruler) return;
		ruler.font = cs.font;
		const line = field.value.slice(0, field.selectionEnd).split('\n').pop() ?? '';
		const width = Math.max(1, field.clientWidth);
		at = field.offsetLeft + (ruler.measureText(line).width % width);
	}

	function send() {
		if (!storyAsk.input.trim()) return;
		lift(field);
		sent = true;
		clearTimeout(sentTimer);
		sentTimer = setTimeout(() => (sent = false), 700);
		onsend();
	}

	export function focus() {
		field?.focus({ preventScroll: true });
		grow();
	}

	export function grow() {
		if (!field) return;
		field.style.height = 'auto';
		field.style.height = `${Math.min(field.scrollHeight, max)}px`;
	}

	function submit(e: SubmitEvent) {
		e.preventDefault();
		send();
	}

	function onKey(e: KeyboardEvent) {
		if (e.key !== 'Enter' || e.shiftKey) return;
		if (e.isComposing || e.keyCode === 229) return;
		e.preventDefault();
		send();
	}

	/* Sending clears the input from the store; shrink the box back with it. */
	$effect(() => {
		if (!storyAsk.input) {
			grow();
			follow();
		}
	});
</script>

<form class="composer" class:large class:busy={storyAsk.pending} class:sent onsubmit={submit} style:--at="{at}px">
	<span class="light" aria-hidden="true"></span>
	{#if storyAsk.held}
		<!-- iOS app only (App Store 5.1.2(i)): consent before the first question leaves the device. -->
		<div class="consent" role="alertdialog" aria-labelledby="{id}-consent">
			<p id="{id}-consent">
				{#if ko}
					{GUIDE.name.ko}의 답은 외부 AI 서비스가 씁니다. 답하려면 여기 쓴 질문과 지금 보는 페이지가 OpenAI(예비로 OpenRouter)에
					전달됩니다. 그 밖의 정보는 보내지 않습니다.
				{:else}
					{GUIDE.name.en}'s answers are written by an outside AI service. To answer, your question and the page you're on are
					sent to OpenAI (or OpenRouter as a backup). Nothing else about you is sent.
				{/if}
				<a href={resolve('/privacy')}>{ko ? '개인정보 처리방침' : 'Privacy policy'}</a>
			</p>
			<div class="consent-actions">
				<button type="button" class="no" onclick={() => storyAsk.declineAi()}>{ko ? '나중에' : 'Not now'}</button>
				<button type="button" class="yes" onclick={() => void storyAsk.allowAi()}>
					{ko ? '동의하고 보내기' : 'Agree and send'}
				</button>
			</div>
		</div>
	{/if}
	<label class="sr" for={id}>{ko ? '질문' : 'Question'}</label>
	<textarea
		{id}
		rows="1"
		bind:this={field}
		bind:value={storyAsk.input}
		placeholder={ko ? GUIDE.ask.ko : GUIDE.ask.en}
		autocomplete="off"
		enterkeyhint="send"
		onkeydown={onKey}
		oninput={() => {
			grow();
			follow();
		}}
		onselect={follow}
		onkeyup={follow}
		onpointerup={follow}
	></textarea>
	<!-- One button in two moods, so its mark can turn from an arrow to a stop under the finger. -->
	<button
		type={storyAsk.pending ? 'button' : 'submit'}
		class="go"
		class:ready
		class:stop={storyAsk.pending}
		disabled={!storyAsk.pending && !ready}
		onclick={storyAsk.pending ? () => storyAsk.stop() : undefined}
		aria-label={storyAsk.pending ? (ko ? '멈추기' : 'Stop') : ko ? '보내기' : 'Send'}
	>
		<svg viewBox="0 0 24 24" aria-hidden="true">
			<path class="arrow" d="M12 19V5.5M5.8 11.4 12 5.2l6.2 6.2" />
			<rect class="square" x="7.5" y="7.5" width="9" height="9" rx="2" />
		</svg>
	</button>
</form>

<style lang="scss">
	$ease: cubic-bezier(0.22, 1, 0.36, 1);

	.composer {
		position: relative;
		width: 100%;
		display: flex;
		align-items: flex-end;
		gap: 0.5rem;
		padding: 0.4rem 0.4rem 0.4rem 1.05rem;
		border-radius: 1.45rem;
		background: rgba(240, 228, 203, 0.06);
		box-shadow: inset 0 0 0 1px rgba(240, 228, 203, 0.09);
		transition:
			background 0.5s ease,
			box-shadow 0.5s ease;
		&:hover {
			box-shadow: inset 0 0 0 1px rgba(240, 228, 203, 0.17);
		}
		&:focus-within {
			background: rgba(240, 228, 203, 0.075);
			box-shadow: inset 0 0 0 1px rgba(240, 228, 203, 0.2);
		}
		&.large {
			padding: 0.6rem 0.6rem 0.6rem 1.4rem;
			border-radius: 1.95rem;
			background: rgba(16, 32, 30, 0.72);
			backdrop-filter: blur(18px) saturate(1.2);
			&:focus-within {
				background: rgba(18, 35, 33, 0.82);
			}
		}
	}

	/* The lantern under the field: a pool of light and the lit stretch of the edge above it. */
	.light {
		position: absolute;
		inset: 0;
		overflow: hidden;
		border-radius: inherit;
		container-type: inline-size;
		pointer-events: none;
		&::before,
		&::after {
			content: '';
			position: absolute;
			left: -9rem;
			width: 18rem;
			opacity: 0;
			transform: translateX(var(--at));
			transition:
				transform 0.45s $ease,
				opacity 0.6s ease;
		}
		&::before {
			bottom: -3.4rem;
			height: 6.8rem;
			background: radial-gradient(closest-side, rgba(242, 165, 74, 0.3), rgba(242, 165, 74, 0.1) 45%, transparent);
		}
		&::after {
			bottom: 0;
			height: 1.5px;
			background: linear-gradient(90deg, transparent, var(--guide-lamp) 50%, transparent);
		}
		.composer:focus-within &::before,
		.composer:focus-within &::after {
			opacity: 1;
		}
		.composer.sent &::before,
		.composer.sent &::after {
			opacity: 0;
			transform: translateX(var(--at)) scaleX(4);
			transition:
				transform 0.7s $ease,
				opacity 0.7s ease;
		}
		.composer.busy:not(.sent) &::before,
		.composer.busy:not(.sent) &::after {
			animation: row 3.4s cubic-bezier(0.45, 0, 0.55, 1) infinite alternate;
		}
	}

	@keyframes row {
		from {
			opacity: 0.75;
			transform: translateX(2rem);
		}
		50% {
			opacity: 1;
		}
		to {
			opacity: 0.75;
			transform: translateX(calc(100cqw - 2rem));
		}
	}

	textarea {
		position: relative;
		flex: 1;
		resize: none;
		min-height: 1.6rem;
		padding: 0.36rem 0;
		border: none;
		background: transparent;
		color: var(--guide-cream);
		caret-color: var(--guide-lamp);
		font: inherit;
		/* 16 px or more, so a phone does not zoom in on it. */
		font-size: 1rem;
		line-height: 1.45;
		outline: none;
		&::placeholder {
			color: var(--guide-quiet);
			opacity: 1;
			transition: opacity 0.4s ease;
		}
		.busy &::placeholder {
			opacity: 0.45;
		}
		.large & {
			font-family: var(--guide-voice);
			font-size: 1.22rem;
			line-height: 1.4;
			padding: 0.36rem 0;
		}
	}

	.go {
		position: relative;
		flex: 0 0 auto;
		width: 2.25rem;
		height: 2.25rem;
		display: grid;
		place-items: center;
		padding: 0;
		border: none;
		border-radius: 50%;
		background: transparent;
		color: var(--guide-quiet);
		cursor: pointer;
		transition: color 0.3s ease;
		/* The light the mark stands on rises from a point when there is something to send. */
		&::before {
			content: '';
			position: absolute;
			inset: 0;
			border-radius: inherit;
			background: var(--guide-lamp);
			opacity: 0;
			transform: scale(0.3);
			transition:
				transform 0.45s $ease,
				opacity 0.3s ease;
		}
		&.ready,
		&.stop {
			color: var(--guide-ink);
			&::before {
				opacity: 1;
				transform: none;
			}
		}
		&.ready:hover::before {
			transform: scale(1.07);
		}
		&.stop::before {
			transform: scale(0.9);
		}
		&:disabled {
			cursor: default;
		}
		.large & {
			width: 2.7rem;
			height: 2.7rem;
		}
	}

	svg {
		position: relative;
		width: 1.25rem;
		height: 1.25rem;
		overflow: visible;
		.large & {
			width: 1.4rem;
			height: 1.4rem;
		}
	}

	.arrow,
	.square {
		transform-box: fill-box;
		transform-origin: center;
		transition:
			transform 0.45s $ease,
			opacity 0.25s ease;
	}

	.arrow {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
		stroke-linejoin: round;
		.stop & {
			opacity: 0;
			transform: translateY(-0.7rem);
		}
	}

	.square {
		fill: currentColor;
		opacity: 0;
		transform: scale(0.3) rotate(-45deg);
		.stop & {
			opacity: 1;
			transform: none;
		}
	}

	.consent {
		position: absolute;
		left: 0;
		right: 0;
		bottom: calc(100% + 0.6rem);
		z-index: 2;
		padding: 1rem 1.1rem 0.8rem;
		border-radius: 14px;
		border: 1px solid var(--guide-line);
		background: var(--guide-raised);
		font-size: 0.85rem;
		line-height: 1.5;
		p {
			margin: 0;
		}
		a {
			color: var(--guide-lamp);
			margin-left: 0.25rem;
		}
	}

	.consent-actions {
		display: flex;
		justify-content: flex-end;
		gap: 0.5rem;
		margin-top: 0.7rem;
		button {
			padding: 0.5rem 0.95rem;
			border: none;
			border-radius: 10px;
			font: inherit;
			font-size: 0.85rem;
			font-weight: 600;
			cursor: pointer;
		}
		.no {
			background: transparent;
			color: var(--guide-soft);
		}
		.yes {
			background: var(--guide-lamp);
			color: var(--guide-ink);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.light::before,
		.light::after,
		.go::before,
		.arrow,
		.square {
			transition-property: opacity;
		}
		.composer.busy:not(.sent) .light::before,
		.composer.busy:not(.sent) .light::after {
			animation: none;
			opacity: 1;
		}
	}

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
