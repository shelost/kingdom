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

/** Profile prose the browser loads apart (vite-plugin-people-detail.ts). */
declare module 'virtual:people/detail' {
	const detail: Record<string, Record<string, unknown>>;
	export default detail;
}

declare module 'virtual:story/specimens' {
	const specimens: unknown[];
	export default specimens;
}
