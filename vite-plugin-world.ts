/**
 * `$world/<path>`: the open world's facts, as modules.
 *
 * The app is the general machine; what it shows comes from one folder under `worlds/`
 * (`OVID_WORLD`, King for All when unset). `ovid/world.ts` says what each path holds. A path this
 * world has nothing for is `undefined`, so a world can leave out any part it does not use.
 *
 * In the browser the profile prose stays out of `wiki/entries` and arrives through `wiki/detail`,
 * which `$lib/peopleDetail` attaches when a profile opens (`$lib/peopleDetailState.svelte`). The
 * server has every page whole. The split runs in dev too, so a reader that forgets to wait for the
 * prose shows up while writing it.
 */
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { openWorld, worldDir } from './ovid/world.ts';

const PREFIX = '$world/';
const VIRTUAL = '\0world:';

export function world(dir = worldDir()): Plugin {
	const open = openWorld(dir);
	const onClient = (env: { config: { consumer: string } } | undefined, ssr?: boolean) =>
		env ? env.config.consumer === 'client' : ssr === false;

	const refresh = (server: ViteDevServer, file: string) => {
		if (!path.normalize(file).startsWith(dir + path.sep)) return;
		open.reload();
		const mods = [...server.moduleGraph.idToModuleMap.values()].filter((m) => m.id?.startsWith(VIRTUAL));
		for (const mod of mods) server.moduleGraph.invalidateModule(mod);
		return mods;
	};

	return {
		name: 'ovid-world',
		enforce: 'pre',
		configureServer(server) {
			server.watcher.add(dir);
			for (const event of ['add', 'unlink'] as const)
				server.watcher.on(event, (file) => {
					if (refresh(server, file)) server.ws.send({ type: 'full-reload' });
				});
		},
		resolveId(source) {
			if (source.startsWith(PREFIX)) return VIRTUAL + source.slice(PREFIX.length);
		},
		load(id, options) {
			if (!id.startsWith(VIRTUAL)) return;
			const value = open.get(id.slice(VIRTUAL.length), { lite: onClient(this.environment, options?.ssr) });
			return { code: `export default ${JSON.stringify(value)};`, map: { mappings: '' }, moduleSideEffects: false };
		},
		handleHotUpdate: ({ file, server }) => refresh(server, file)
	};
}
