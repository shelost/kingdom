<script lang="ts">
	/**
	 * A long thin picture of what one map layer lays down: the woods and a river, the heights in
	 * bands, the nations' colours, the forts on their wall, the sea roads and ports, the heavens.
	 * Drawn, not photographed, so it reads at a glance and stays light.
	 */
	export type LayerId = 'natural' | 'elevation' | 'political' | 'military' | 'economic' | 'myth';
	let { id }: { id: LayerId } = $props();

	const trees = [18, 34, 52, 71, 96, 118, 141, 166, 190, 214, 241, 266, 288];
	const forts = [60, 130, 205, 270];
	const stars = [
		[40, 6], [68, 17], [92, 8], [120, 19], [150, 5], [176, 14], [204, 7], [232, 18], [258, 9], [284, 15], [300, 6]
	];
</script>

<svg viewBox="0 0 320 24" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
	{#if id === 'natural'}
		<defs>
			<linearGradient id="ls-nat" x1="0" x2="1">
				<stop offset="0" stop-color="#28502f" />
				<stop offset="0.55" stop-color="#4f7d39" />
				<stop offset="1" stop-color="#9caf5f" />
			</linearGradient>
		</defs>
		<rect width="320" height="24" fill="url(#ls-nat)" />
		<path d="M0 17 C40 11 70 22 110 15 S180 9 220 16 S290 21 320 13" fill="none" stroke="#7fb8e6" stroke-width="2.2" />
		{#each trees as x, i (x)}
			<path d="M{x} {i % 2 ? 9 : 5} l4 7 h-8 z" fill="#173a1f" opacity="0.85" />
		{/each}
	{:else if id === 'elevation'}
		<rect width="320" height="24" fill="#3f6d3a" />
		<path d="M0 24 L0 18 C30 16 50 10 80 12 S130 4 160 6 S220 12 250 8 S300 3 320 6 L320 24 Z" fill="#8a9a52" />
		<path d="M40 24 C70 20 90 12 120 12 S160 6 180 9 S230 16 260 12 S300 8 320 10 L320 24 Z" fill="#a98654" />
		<path d="M110 24 C130 20 145 14 160 13 S190 10 205 14 S240 22 250 24 Z" fill="#7d5a3a" />
		<path d="M150 14 l8 -6 l6 5 l6 -3 l8 6 z" fill="#f2efe7" />
		{#each [6, 11, 16, 21] as y (y)}
			<path d="M0 {y} C60 {y - 3} 120 {y + 3} 180 {y - 2} S280 {y + 2} 320 {y - 1}" fill="none" stroke="#1d2a1a" stroke-width="0.45" opacity="0.45" />
		{/each}
	{:else if id === 'political'}
		<rect width="320" height="24" fill="#1d4f73" />
		<path d="M0 0 H86 C82 8 92 14 84 24 H0 Z" fill="#e5484d" />
		<path d="M84 24 C92 14 82 8 86 0 H150 C144 10 156 16 148 24 Z" fill="#f2d33a" />
		<path d="M148 24 C156 16 144 10 150 0 H214 C208 9 220 15 212 24 Z" fill="#5b9cf0" />
		<path d="M212 24 C220 15 208 9 214 0 H252 C248 10 258 16 252 24 Z" fill="#9b6bd8" />
		<path d="M262 0 H320 V24 H266 C272 16 258 8 262 0 Z" fill="#f25ab4" />
		{#each [[40, 12], [118, 9], [182, 14], [232, 11], [292, 12]] as [x, y] (x)}
			<circle cx={x} cy={y} r="2.4" fill="#fff8e6" stroke="#2a1e10" stroke-width="0.8" />
		{/each}
	{:else if id === 'military'}
		<rect width="320" height="24" fill="#3b3a36" />
		<path d="M0 16 C50 13 90 18 140 14 S240 11 320 15" fill="none" stroke="#b8a888" stroke-width="2.4" stroke-dasharray="3 1.5" />
		<path d="M0 8 L320 20" fill="none" stroke="#c8443c" stroke-width="0.9" stroke-dasharray="4 3" opacity="0.8" />
		{#each forts as x (x)}
			<path d="M{x - 7} 18 v-8 h2 v-2 h2 v2 h2 v-2 h2 v2 h2 v-2 h2 v2 h2 v8 z" fill="#d9cba8" stroke="#2a2620" stroke-width="0.6" />
			<path d="M{x + 1} 8 v-6 l4 1.5 l-4 1.5" fill="#c8443c" stroke="#2a2620" stroke-width="0.4" />
		{/each}
	{:else if id === 'economic'}
		<rect width="320" height="24" fill="#1c5677" />
		<path d="M0 24 V14 C20 12 34 18 52 16 L60 24 Z" fill="#5f7d45" />
		<path d="M250 24 C262 14 290 12 320 15 V24 Z" fill="#5f7d45" />
		<path d="M44 16 C100 2 180 4 270 16" fill="none" stroke="#f1a33c" stroke-width="1.4" stroke-dasharray="4 3" />
		{#each [[44, 16], [270, 16]] as [x, y] (x)}
			<circle cx={x} cy={y} r="3" fill="#fff3d6" stroke="#6b4a18" stroke-width="0.8" />
		{/each}
		<path d="M150 7 h12 l-2 3 h-8 z M156 7 v-5 l4 3 z" fill="#f4e7c3" />
		{#each [[24, 20], [290, 19]] as [x, y] (x)}
			<path d="M{x} {y - 3.5} l3 1.75 v3.5 l-3 1.75 l-3 -1.75 v-3.5 z" fill="#d6b34a" stroke="#5a4210" stroke-width="0.5" />
		{/each}
	{:else}
		<defs>
			<linearGradient id="ls-myth" x1="0" x2="1">
				<stop offset="0" stop-color="#151236" />
				<stop offset="0.6" stop-color="#2d2466" />
				<stop offset="1" stop-color="#5a2f6e" />
			</linearGradient>
		</defs>
		<rect width="320" height="24" fill="url(#ls-myth)" />
		{#each stars as [x, y], i (i)}
			<circle cx={x} cy={y} r={i % 3 ? 0.8 : 1.3} fill="#f7ecc9" />
		{/each}
		<path d="M226 3 a9 9 0 1 0 8 13 a7 7 0 1 1 -8 -13 z" fill="#f0d27a" />
		<path d="M150 21 C170 12 190 12 210 21" fill="none" stroke="#e8c870" stroke-width="0.8" opacity="0.7" />
		<path d="M268 12 l1.2 -3.5 l1.2 3.5 l3.5 1.2 l-3.5 1.2 l-1.2 3.5 l-1.2 -3.5 l-3.5 -1.2 z" fill="#fff4d0" />
	{/if}
</svg>

<style>
	svg {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		display: block;
	}
</style>
