<script lang="ts">
	import { SPEAKER, ramp, type Emotion } from '$lib/prologue/script';

	/**
	 * What one of the seven carries besides its picture: whose it is, what kind of story,
	 * what the record says, what the legend says, and the people saying it themselves.
	 */
	let { emotion, k, ko, paper = false, mark = true }: { emotion: Emotion; k: number; ko: boolean; paper?: boolean; mark?: boolean } = $props();

	const nameOf = (id: string) => (ko ? SPEAKER[id]?.ko : SPEAKER[id]?.en) ?? id;
	let line = $derived(k < 0.66 ? emotion.lines[0] : emotion.lines[1]);
	let lineIn = $derived(k < 0.66 ? ramp(k, 0.3, 0.36) * (1 - ramp(k, 0.62, 0.66)) : ramp(k, 0.66, 0.72));
	const out = $derived(1 - ramp(k, 0.95, 1));
</script>

<div class={['notes', { paper }]} style:--c={emotion.color} style:opacity={out}>
	{#if mark}<span class="hanja" style:opacity={0.1 * ramp(k, 0, 0.2)}>{emotion.hanja}</span>{/if}

	<div class="head">
		<span class="tone" style:opacity={ramp(k, 0.08, 0.16)}>{ko ? emotion.tone.ko : emotion.tone.en}</span>
		<h2 style:opacity={ramp(k, 0, 0.05)} style:transform="scale({1.5 - 0.5 * ramp(k, 0, 0.07)})">
			{ko ? emotion.ko : emotion.en}<i>.</i>
		</h2>
		<p class="who" style:opacity={ramp(k, 0.06, 0.14)}>
			<b>{ko ? emotion.name.ko : emotion.name.en}</b>
			<span>{ko ? emotion.role.ko : emotion.role.en}</span>
		</p>
	</div>

	<dl>
		<div style:opacity={ramp(k, 0.14, 0.22)} style:transform="translateY({(1 - ramp(k, 0.14, 0.24)) * 12}px)">
			<dt>{ko ? '기록' : 'The record'}</dt>
			<dd>{ko ? emotion.history.ko : emotion.history.en}</dd>
		</div>
		<div style:opacity={ramp(k, 0.46, 0.54)} style:transform="translateY({(1 - ramp(k, 0.46, 0.56)) * 12}px)">
			<dt>{ko ? '전설' : 'The legend'}</dt>
			<dd>{ko ? emotion.myth.ko : emotion.myth.en}</dd>
		</div>
	</dl>

	<blockquote style:opacity={lineIn}>
		<cite>{nameOf(line.who)}</cite>
		{ko ? line.ko : line.en}
	</blockquote>
</div>

<style lang="scss">
	.notes {
		position: absolute;
		inset: 0;
		pointer-events: none;
		--ink: #fbf6ea;
		--dim: rgba(251, 246, 234, 0.72);
		--shade: rgba(0, 0, 0, 0.85);
		color: var(--ink);
		font-family: 'Newsreader', 'Stele Text', 'Noto Serif KR', serif;
		text-shadow:
			0 0 0.6em var(--shade),
			0 0 1.6em var(--shade);
		&.paper {
			--ink: #1b1510;
			--dim: rgba(27, 21, 16, 0.7);
			--shade: rgba(244, 236, 216, 0.9);
		}
	}
	.hanja {
		position: absolute;
		right: 3vw;
		top: 50%;
		translate: 0 -55%;
		font: 900 min(62vh, 44vw) / 1 'Stele Text', 'Noto Serif KR', serif;
		color: var(--c);
		text-shadow: none;
	}
	.head {
		position: absolute;
		left: clamp(1.2rem, 5vw, 4.5rem);
		top: clamp(1.4rem, 9vh, 5rem);
	}
	.tone {
		display: block;
		font: 600 clamp(0.6rem, 1.1vw, 0.8rem) / 1 'Inter', sans-serif;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--c);
		filter: brightness(1.35);
	}
	h2 {
		margin: 0.1em 0 0;
		transform-origin: left center;
		font: 900 clamp(3rem, 11vw, 8.5rem) / 0.95 'Playfair Display', 'Stele Text', 'Noto Serif KR', serif;
		letter-spacing: -0.02em;
		i {
			color: var(--c);
			font-style: normal;
		}
	}
	.who {
		margin: 0.5rem 0 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.7rem;
		align-items: baseline;
		font-size: clamp(0.85rem, 1.5vw, 1.15rem);
		b {
			font-weight: 600;
			color: var(--ink);
		}
		span {
			color: var(--dim);
			font-style: italic;
		}
	}
	dl {
		position: absolute;
		left: clamp(1.2rem, 5vw, 4.5rem);
		bottom: clamp(3.6rem, 11vh, 6.5rem);
		width: min(27rem, 44vw);
		margin: 0;
		display: grid;
		gap: 0.9rem;
		div {
			border-left: 2px solid var(--c);
			padding-left: 0.8rem;
		}
		dt {
			font: 600 0.62rem/1 'Inter', sans-serif;
			letter-spacing: 0.2em;
			text-transform: uppercase;
			color: var(--dim);
			margin-bottom: 0.35rem;
		}
		dd {
			margin: 0;
			font-size: clamp(0.82rem, 1.35vw, 1.05rem);
			line-height: 1.38;
		}
	}
	blockquote {
		position: absolute;
		right: clamp(1.2rem, 5vw, 4.5rem);
		bottom: clamp(3.6rem, 11vh, 6.5rem);
		width: min(26rem, 42vw);
		margin: 0;
		text-align: right;
		font-size: clamp(1rem, 2vw, 1.55rem);
		line-height: 1.3;
		font-style: italic;
		text-wrap: balance;
		cite {
			display: block;
			font: 600 0.62rem/1 'Inter', sans-serif;
			letter-spacing: 0.2em;
			text-transform: uppercase;
			color: var(--c);
			filter: brightness(1.35);
			margin-bottom: 0.5rem;
		}
	}
	@media (max-width: 640px) {
		dl {
			width: auto;
			right: 1.2rem;
			bottom: 9.5rem;
			div:nth-child(2) {
				display: none;
			}
		}
		blockquote {
			width: auto;
			left: 1.2rem;
		}
		.hanja {
			display: none;
		}
	}
</style>
