/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { compactStoryJson } from './vite-plugin-story-json.ts';
import { world } from './vite-plugin-world.ts';
import { staticAssetHmr } from './vite-plugin-static-hmr.ts';
import { r2Proxy } from './vite-plugin-r2.ts';
import { iconSubset } from './vite-plugin-icon-subset.ts';

const tweakpaneShim = fileURLToPath(new URL('./src/lib/shims/tweakpane.js', import.meta.url));
const claudeDir = fileURLToPath(new URL('./.claude', import.meta.url));

export default defineConfig({
	ssr: {
		// Vercel Node treats gsap/Flip as CJS. A named import crashes every page.
		noExternal: ['gsap']
	},
	resolve: {
		alias: {
			// tweakpane@3 is UMD; three-perf (via @threlte/extras) expects `export { Pane }`.
			tweakpane: tweakpaneShim
		}
	},
	optimizeDeps: {
		// Threlte ships Svelte components; pre-bundled, it carries a second Svelte runtime and the canvas never mounts.
		exclude: ['@threlte/core', '@threlte/extras'],
		include: ['three']
	},
	server: {
		// The concept pictures and clips through our own origin, as `vercel.json` does in a build,
		// so a download can fetch them (the clip bucket sends no CORS headers).
		proxy: {
			'/r2c/': {
				target: 'https://pub-7cb5f7ec7ba043729413fd996830c04a.r2.dev',
				changeOrigin: true,
				rewrite: (p) => p.replace(/^\/r2c/, '')
			},
			'/r2v/': {
				target: 'https://pub-ec047d81e4c449a1958b30aaa0cdda63.r2.dev',
				changeOrigin: true,
				rewrite: (p) => p.replace(/^\/r2v/, '')
			}
		},
		watch: {
			ignored: [
			// agent worktrees: a tsconfig rewritten in one of them forces a full reload here.
			// Anchored to this checkout, so a worktree (itself under .claude/) still watches its own files.
			`${claudeDir}/**`,
			'**/src/lib/data/image-grades.json',
			'**/src/lib/data/image-prompt-house.json',
			'**/scripts/.cache/skip-chronicle-hmr'
		]
		}
	},
	test: {
		// Only the app's own tests (not agent worktrees under .claude/).
		include: ['{src,ovid}/**/*.test.ts'],
		// Tests see a stylesheet as an empty string, even one read with `?raw`. The share cards
		// read these two for the characters each face holds, so the tests get their real text.
		css: { include: [/stele-font\.css/, /noto-serif-kr\/700\.css/] }
	},
	worker: {
		// The ground workers fetch one site's builder each (stage/build/index.ts). As modules they
		// download that site; bundled whole, every worker parsed all 28 sites (1.8 MB) to sample one.
		format: 'es',
		plugins: () => [world()]
	},
	define: {
		'import.meta.env.VERCEL': JSON.stringify(process.env.VERCEL ?? '')
	},
	plugins: [
		compactStoryJson(),
		world(),
		iconSubset(),
		sveltekit({
			// Kit options live in vite.config (2.62+); without this, `<style lang="scss">` $vars fail compile.
			preprocess: vitePreprocess(),
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter({
				// Named, so a build under a Node the adapter does not know yet (26) still succeeds.
				runtime: 'nodejs24.x',
				images: {
					// Must include every `w=` used by `$lib/img` (thumbs through cinema).
					sizes: [64, 96, 128, 256, 384, 640, 750, 828, 1080, 1200, 1920],
					formats: ['image/avif', 'image/webp'],
					minimumCacheTTL: 60 * 60 * 24 * 7,
					domains: []
				}
			})
		}),
		// After sveltekit() so our post-hook can splice before Kit's SSR catch-all.
		staticAssetHmr(),
		r2Proxy()
	]
});
