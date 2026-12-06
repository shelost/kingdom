<script lang="ts">
	import { toggleTheme } from '$lib/themeUi.svelte';
	import LangSwitch from './LangSwitch.svelte';
	import LevelSwitch from './LevelSwitch.svelte';
	import ThemeIcon from './ThemeIcon.svelte';
</script>

<div class="site-chrome" role="group" aria-label="Language, performance and theme">
	<LangSwitch />
	<LevelSwitch />
	<button
		type="button"
		class="theme-toggle"
		onclick={toggleTheme}
		aria-label="Toggle light and dark mode"
		title="Toggle light and dark mode"
	>
		<ThemeIcon />
	</button>
</div>

<style lang="scss">
	.site-chrome {
		position: fixed;
		z-index: 96;
		top: max(1rem, env(safe-area-inset-top, 0px));
		right: max(1rem, env(safe-area-inset-right, 0px));
		/* pushed aside by an open side panel: a slide, not a re-layout on every frame */
		transform: translate3d(calc(-1 * var(--app-push, 0px)), 0, 0);
		transition: transform 0.46s cubic-bezier(0.32, 0.72, 0, 1);
		display: inline-flex;
		align-items: center;
		gap: 0.35rem;
		padding: 0.35rem;
		border-radius: var(--radius-pill);
		background: color-mix(in srgb, var(--bg) 72%, transparent);
		border: 1px solid var(--hairline);
		backdrop-filter: blur(10px);
		-webkit-backdrop-filter: blur(10px);
	}

	.theme-toggle {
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
		&:hover, &:focus-visible {
			color: var(--fg-strong);
			outline: none;
		}
		&:focus-visible {
			box-shadow: 0 0 0 2px color-mix(in srgb, var(--gold) 55%, transparent);
		}
		& :global(.material-symbols-outlined) {
			font-size: 1.15rem;
		}
	}

	.site-chrome :global(.langs) {
		margin-left: 0;
	}

	@media (max-width: 720px) {
		.site-chrome {
			top: max(0.65rem, env(safe-area-inset-top, 0px));
			right: calc(max(0.65rem, env(safe-area-inset-right, 0px)) + var(--app-push, 0px));
			padding: 0.25rem;
			gap: 0.2rem;
		}
	}
</style>
