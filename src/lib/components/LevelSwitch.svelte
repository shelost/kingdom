<script lang="ts">
	/**
	 * The corner indicator: three bars for the level the app is running at ($lib/level),
	 * and a small menu to pin it lower when a page stutters or the line is weak, or higher
	 * when there is power to spare.
	 */
	import { koChrome } from '$lib/uiLang';
	import { LEVELS, currentLevel, levelUi, setLevel, type Level, type LevelChoice } from '$lib/level.svelte';

	const menuId = $props.id();

	let ko = $derived(koChrome());
	let level = $derived(currentLevel());
	let auto = $derived(levelUi.choice === 'auto');
	let bars = $derived(LEVELS.indexOf(level) + 1);

	const NAME: Record<Level, { en: string; ko: string }> = {
		low: { en: 'Low', ko: '낮음' },
		medium: { en: 'Medium', ko: '보통' },
		high: { en: 'High', ko: '높음' }
	};
	const NOTE: Record<Level, { en: string; ko: string }> = {
		high: { en: 'Everything at full detail', ko: '모든 것을 가장 자세하게' },
		medium: { en: 'Balanced', ko: '균형' },
		low: { en: 'Simpler 3D land and buildings, smaller pictures, nothing fetched ahead', ko: '3D 땅과 건물을 간단하게, 그림은 작게, 미리 받지 않음' }
	};
	const WHY: Record<NonNullable<typeof levelUi.reading.why>, { en: string; ko: string }> = {
		'save-data': { en: 'Data saver is on', ko: '데이터 절약 모드' },
		'slow-network': { en: 'Slow connection', ko: '느린 연결' },
		'small-device': { en: 'Limited memory or processor', ko: '메모리·프로세서 여유가 적음' },
		'no-gpu': { en: 'No 3D graphics here', ko: '3D 그래픽 없음' },
		phone: { en: 'Phone', ko: '휴대폰' }
	};

	const t = (x: { en: string; ko: string }) => (ko ? x.ko : x.en);

	let label = $derived(`${ko ? '성능' : 'Performance'}: ${t(NAME[level])}${auto ? (ko ? ' (자동)' : ' (auto)') : ''}`);
	let detected = $derived.by(() => {
		const r = levelUi.reading;
		const parts = [r.why ? t(WHY[r.why]) : ko ? '여유 있음' : 'Plenty to spare'];
		if (r.mbps != null) parts.push(`${r.mbps} Mbps`);
		return parts.join(' · ');
	});

	let button = $state<HTMLButtonElement>();
	let menu = $state<HTMLDivElement>();
	let open = $state(false);
	let at = $state({ top: 0, right: 0 });

	function place() {
		if (!button) return;
		const r = button.getBoundingClientRect();
		at = { top: r.bottom + 10, right: Math.max(8, document.documentElement.clientWidth - r.right - 6) };
	}

	function pick(choice: LevelChoice) {
		setLevel(choice);
		menu?.hidePopover();
		button?.focus();
	}

	function onToggle(e: ToggleEvent) {
		open = e.newState === 'open';
		if (open) menu?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
	}

	function onKey(e: KeyboardEvent) {
		if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
		e.preventDefault();
		const items = [...(menu?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]') ?? [])];
		const i = items.indexOf(document.activeElement as HTMLButtonElement);
		items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length]?.focus();
	}
</script>

<button
	type="button"
	class="level"
	class:open
	bind:this={button}
	popovertarget={menuId}
	aria-haspopup="menu"
	aria-expanded={open}
	aria-label={label}
	title={label}
>
	<span class="bars" data-bars={bars} aria-hidden="true"><i></i><i></i><i></i></span>
</button>

<div
	bind:this={menu}
	id={menuId}
	class="level-menu"
	popover="auto"
	role="menu"
	tabindex="-1"
	aria-label={ko ? '성능 수준' : 'Performance level'}
	style:top="{at.top}px"
	style:right="{at.right}px"
	onbeforetoggle={(e) => e.newState === 'open' && place()}
	ontoggle={onToggle}
	onkeydown={onKey}
>
	<p class="kicker">{ko ? '성능 수준' : 'Performance level'}</p>
	<button type="button" role="menuitemradio" aria-checked={auto} onclick={() => pick('auto')}>
		<span class="name">{ko ? '자동' : 'Auto'} <small>{t(NAME[levelUi.reading.level])}</small></span>
		<span class="note">{detected}</span>
	</button>
	{#each [...LEVELS].reverse() as id (id)}
		<button type="button" role="menuitemradio" aria-checked={levelUi.choice === id} onclick={() => pick(id)}>
			<span class="name">{t(NAME[id])}</span>
			<span class="note">{t(NOTE[id])}</span>
		</button>
	{/each}
	<p class="hint">
		{ko ? '화면이 끊기거나 느리면 한 단계 낮추세요.' : 'If a page stutters or loads slowly, step it down.'}
	</p>
</div>

<style lang="scss">
	.level {
		display: inline-grid;
		place-items: center;
		width: 2rem;
		height: 2rem;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: transparent;
		color: var(--fg-dim);
		cursor: pointer;
		&:hover, &:focus-visible, &.open {
			color: var(--fg-strong);
			outline: none;
		}
		&:focus-visible {
			box-shadow: 0 0 0 2px color-mix(in srgb, var(--gold) 55%, transparent);
		}
	}

	/* Three bars, lit up to the level: one for low, all three for high. */

	.bars {
		display: inline-flex;
		align-items: flex-end;
		gap: 2px;
		height: 0.85rem;
		& i {
			width: 3px;
			border-radius: 1px;
			background: currentColor;
			opacity: 0.28;
			transition: opacity var(--duration-fast) var(--ease);
		}
		& i:nth-child(1) {
			height: 40%;
		}
		& i:nth-child(2) {
			height: 70%;
		}
		& i:nth-child(3) {
			height: 100%;
		}
		&[data-bars='1'] i:nth-child(-n + 1),
		&[data-bars='2'] i:nth-child(-n + 2),
		&[data-bars='3'] i {
			opacity: 1;
		}
	}

	.level-menu {
		position: fixed;
		inset: auto;
		margin: 0;
		width: min(17.5rem, calc(100vw - 1rem));
		padding: 0.75rem 0.45rem 0.55rem;
		border: 1px solid color-mix(in srgb, var(--fg) 10%, transparent);
		border-radius: 16px;
		background: var(--panel);
		box-shadow: var(--shadow-float), 0 24px 60px -18px rgba(0, 0, 0, 0.55);
		color: var(--fg);
		font-family: var(--ui);
		letter-spacing: var(--tracking-ui);
		line-height: var(--leading-ui);
		opacity: 0;
		transform: translateY(-6px) scale(0.98);
		transform-origin: top right;
		transition: opacity var(--duration-fast) var(--ease), transform var(--duration-normal) var(--ease-out), overlay var(--duration-normal) allow-discrete, display var(--duration-normal) allow-discrete;
		&:popover-open {
			opacity: 1;
			transform: none;
		}
	}

	@starting-style {
		.level-menu:popover-open {
			opacity: 0;
			transform: translateY(-6px) scale(0.98);
		}
	}

	.level-menu::backdrop {
		background: transparent;
	}

	.kicker {
		margin: 0 0.55rem 0.45rem;
		font-size: 0.68rem;
		font-weight: 700;
		letter-spacing: 0.22em;
		text-transform: uppercase;
		color: var(--gold);
	}

	.level-menu button {
		display: grid;
		gap: 0.1rem;
		width: 100%;
		padding: 0.45rem 0.55rem 0.45rem 1.9rem;
		border: 0;
		border-radius: 10px;
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		position: relative;
		&:hover, &:focus-visible {
			background: color-mix(in srgb, var(--fg) 8%, transparent);
			outline: none;
		}
		/* the mark beside the level in force */
		&::before {
			content: '';
			position: absolute;
			left: 0.7rem;
			top: 0.82rem;
			width: 0.5rem;
			height: 0.5rem;
			border-radius: 50%;
			border: 1.5px solid var(--fg-faint);
		}
		&[aria-checked='true']::before {
			border-color: var(--gold);
			background: var(--gold);
		}
	}

	.name {
		font-size: 0.86rem;
		font-weight: 600;
		& small {
			margin-left: 0.3rem;
			font-size: 0.72rem;
			font-weight: 500;
			color: var(--fg-faint);
		}
	}

	.note {
		font-size: 0.72rem;
		color: var(--fg-faint);
	}

	.hint {
		margin: 0.5rem 0.55rem 0;
		padding-top: 0.5rem;
		border-top: 1px solid var(--hairline);
		font-size: 0.7rem;
		color: var(--fg-faint);
	}

	@media (prefers-reduced-motion: reduce) {
		.level-menu {
			transform: none;
			transition: opacity var(--duration-fast) var(--ease);
		}
	}
</style>
