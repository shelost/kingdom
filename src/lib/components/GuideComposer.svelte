<script lang="ts">
	/** The guide's input: grows with the text, Enter sends, Shift+Enter breaks the line, Stop while she answers. */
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
		if (storyAsk.input.trim()) onsend();
	}

	function onKey(e: KeyboardEvent) {
		if (e.key !== 'Enter' || e.shiftKey) return;
		if (e.isComposing || e.keyCode === 229) return;
		e.preventDefault();
		if (storyAsk.input.trim()) onsend();
	}

	/* Sending clears the input from the store; shrink the box back with it. */
	$effect(() => {
		if (!storyAsk.input) grow();
	});
</script>

<form class="composer" class:large onsubmit={submit}>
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
		oninput={grow}
	></textarea>
	{#if storyAsk.pending}
		<button type="button" class="go stop" onclick={() => storyAsk.stop()} aria-label={ko ? '멈추기' : 'Stop'}>
			<span class="material-symbols-outlined" aria-hidden="true">stop</span>
		</button>
	{:else}
		<button
			type="submit"
			class="go"
			class:ready={!!storyAsk.input.trim()}
			disabled={!storyAsk.input.trim()}
			aria-label={ko ? '보내기' : 'Send'}
		>
			<span class="material-symbols-outlined" aria-hidden="true">arrow_upward</span>
		</button>
	{/if}
</form>

<style lang="scss">
	.composer {
		position: relative;
		width: 100%;
		display: flex;
		align-items: flex-end;
		gap: 0.5rem;
		padding: 0.4rem 0.4rem 0.4rem 1rem;
		border-radius: 14px;
		border: 1px solid var(--guide-line);
		background: var(--guide-raised);
		transition: border-color 0.2s ease;
		&:focus-within {
			border-color: rgba(242, 165, 74, 0.6);
		}
		&.large {
			padding: 0.65rem 0.65rem 0.65rem 1.25rem;
			border-radius: 18px;
			background: rgba(13, 27, 26, 0.88);
		}
	}

	textarea {
		flex: 1;
		resize: none;
		min-height: 1.6rem;
		padding: 0.36rem 0;
		border: none;
		background: transparent;
		color: var(--guide-cream);
		font: inherit;
		/* 16 px or more, so a phone does not zoom in on it. */
		font-size: 1rem;
		line-height: 1.45;
		outline: none;
		&::placeholder {
			color: var(--guide-quiet);
			opacity: 1;
		}
		.large & {
			font-size: 1.08rem;
			padding: 0.4rem 0;
		}
	}

	.go {
		flex: 0 0 auto;
		width: 2.25rem;
		height: 2.25rem;
		display: grid;
		place-items: center;
		border: none;
		border-radius: 10px;
		background: transparent;
		color: var(--guide-quiet);
		cursor: pointer;
		transition:
			background 0.2s ease,
			color 0.2s ease;
		&.ready,
		&.stop {
			background: var(--guide-lamp);
			color: var(--guide-ink);
		}
		&:disabled {
			cursor: default;
		}
		.large & {
			width: 2.6rem;
			height: 2.6rem;
			border-radius: 12px;
		}
		& .material-symbols-outlined {
			font-size: 1.25rem;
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

	.sr {
		position: absolute;
		width: 1px;
		height: 1px;
		overflow: hidden;
		clip: rect(0 0 0 0);
	}
</style>
