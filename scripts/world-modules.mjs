/**
 * `$world/<path>` (and `$lib/<module>`) outside Vite, for scripts that load the app's own modules.
 *
 *   await import('./world-modules.mjs');               // then, and only then:
 *   const { PLACES } = await import('../src/lib/places.ts');
 */
import { registerHooks } from 'node:module';
import { world } from './world.mjs';

const code = (path) => `export default ${JSON.stringify(world.get(path))};`;
const PREFIX = '$world/';

/** `$lib/…`, and the app's imports that leave out their `.ts`. */
const LIB = new URL('../src/lib/', import.meta.url).href;
const spelled = (to) => {
	const at = to.startsWith('$lib/') ? LIB + to.slice(5) : to;
	return /^(\.|file:)/.test(at) && !/\.(ts|js|mjs|json|svelte)$/.test(at) ? `${at}.ts` : at;
};

registerHooks({
	resolve: (to, context, next) =>
		to.startsWith(PREFIX) ? { url: `data:text/javascript,${encodeURIComponent(code(to.slice(PREFIX.length)))}`, shortCircuit: true } : next(context.parentURL?.startsWith(LIB) ? spelled(to) : to, context)
});
