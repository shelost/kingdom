/** The chronicle in parts (vite-plugin-story-json.ts); `$lib/story` and its siblings give them types. */
declare module 'virtual:story/index' {
	const index: unknown[];
	export default index;
}
declare module 'virtual:story/images' {
	const images: unknown[][][];
	export default images;
}
declare module 'virtual:story/blocks' {
	const blocks: unknown[][][];
	export default blocks;
}

declare module 'virtual:story/facts' {
	const facts: unknown;
	export default facts;
}

/** The open world's facts by path (vite-plugin-world.ts); `undefined` where it has none. */
declare module '$world/*' {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	const value: any;
	export default value;
}

declare module 'virtual:story/specimens' {
	const specimens: unknown[];
	export default specimens;
}

/** The script one episode at a time: loaders aligned with the index, `null` where an entry has none. */
declare module 'virtual:story/script' {
	const loaders: ((() => Promise<{ default: unknown[] }>) | null)[][];
	export default loaders;
}

/** The icons the app draws, as the font service's comma list; empty in dev, where the whole font loads (vite-plugin-icon-subset.ts). */
declare module 'virtual:icon-names' {
	const names: string;
	export default names;
}
