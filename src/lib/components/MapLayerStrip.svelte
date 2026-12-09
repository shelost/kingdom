<script lang="ts">
	/**
	 * A long thin picture of what one map layer lays down, kept to a few flat shapes: the heavens, the
	 * kingdoms' palaces under their flags, forts on a line, a sea road between ports, woods by a river,
	 * the ranges with snow on them.
	 */
	export type LayerId = 'natural' | 'elevation' | 'political' | 'population' | 'military' | 'economic' | 'myth';
	let { id }: { id: LayerId } = $props();

	/* Goguryeo, Baekje, Silla, Gaya, Yamato: each a palace, its flag in the realm's colour */
	const PALACES = [
		{ x: 150, c: '#e5484d' },
		{ x: 192, c: '#f2d33a' },
		{ x: 234, c: '#5b9cf0' },
		{ x: 270, c: '#9b6bd8' },
		{ x: 302, c: '#f25ab4' }
	];
</script>

<svg viewBox="0 0 320 24" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
	{#if id === 'myth'}
		<rect width="320" height="24" fill="#231d4e" />
		<path d="M262 4 a8 8 0 1 0 7 12 a6.2 6.2 0 1 1 -7 -12 z" fill="#f0d27a" />
		{#each [[170, 8], [205, 16], [232, 6], [292, 15]] as [x, y] (x)}
			<path d="M{x} {y - 3} l1 2 l2 1 l-2 1 l-1 2 l-1 -2 l-2 -1 l2 -1 z" fill="#f7ecc9" />
		{/each}
	{:else if id === 'political'}
		<rect width="320" height="24" fill="#3b4652" />
		<rect y="19" width="320" height="5" fill="#2c353f" />
		{#each PALACES as p (p.x)}
			<!-- a hall on its terrace, a hipped roof, a flag on a pole beside it -->
			<rect x={p.x - 9} y="16" width="18" height="3" fill="#d9cfbd" />
			<rect x={p.x - 6} y="12" width="12" height="4" fill="#efe7d6" />
			<path d="M{p.x - 10} 12.5 L{p.x - 6} 8.5 H{p.x + 6} L{p.x + 10} 12.5 Z" fill="#2a2f36" />
			<rect x={p.x + 12} y="3" width="0.9" height="16" fill="#efe7d6" />
			<path d="M{p.x + 12.9} 3.2 h7 l-1.6 2.4 l1.6 2.4 h-7 z" fill={p.c} />
		{/each}
	{:else if id === 'population'}
		<!-- toy figures, many under one colour and few under another: the realms side by side -->
		<rect width="320" height="24" fill="#4a3f5c" />
		{#each [[160, '#f2d33a', 6], [214, '#e5484d', 5], [262, '#5b9cf0', 2], [292, '#f25ab4', 3]] as [x, c, n] (x)}
			{#each Array.from({ length: Number(n) }, (_, k) => k) as k (k)}
				<g fill={String(c)}>
					<rect x={Number(x) + k * 6 - 1.6} y="12" width="3.2" height="5" rx="0.6" />
					<rect x={Number(x) + k * 6 - 1.3} y="17" width="2.6" height="3.5" />
				</g>
				<circle cx={Number(x) + k * 6} cy="9.6" r="1.9" fill="#f1c27d" />
			{/each}
		{/each}
		<path d="M190 3 v4 M196 2 v3 M232 4 v4" stroke="#f1c27d" stroke-width="0.8" opacity="0.6" />
	{:else if id === 'military'}
		<rect width="320" height="24" fill="#3a3934" />
		<path d="M150 18 H320" stroke="#c8443c" stroke-width="1.4" stroke-dasharray="5 3" />
		{#each [180, 236, 292] as x (x)}
			<path d="M{x - 7} 18 v-8 h2.3 v-2 h2.3 v2 h2.3 v-2 h2.3 v2 h2.3 v-2 h2.3 v2 h0 v8 z" fill="#d9cba8" />
			<rect x={x - 1.6} y="13" width="3.2" height="5" fill="#3a3934" />
		{/each}
	{:else if id === 'economic'}
		<rect width="320" height="24" fill="#1f5a7a" />
		<path d="M160 16 C200 6 250 6 300 16" fill="none" stroke="#f1a33c" stroke-width="1.4" stroke-dasharray="4 3" />
		{#each [160, 300] as x (x)}
			<circle cx={x} cy="16" r="2.6" fill="#fff3d6" />
		{/each}
		<path d="M224 9 h12 l-2.4 3 h-7.2 z M230 9 v-5.5 l4 3.2 z" fill="#f4e7c3" />
	{:else if id === 'natural'}
		<rect width="320" height="24" fill="#3f6b3a" />
		<path d="M140 20 C180 13 220 22 260 15 S300 12 320 14" fill="none" stroke="#86bde6" stroke-width="2" />
		{#each [168, 196, 226, 254, 284, 308] as x, i (x)}
			<path d="M{x} {i % 2 ? 7 : 5} l4.5 8 h-9 z" fill="#1f3d24" />
		{/each}
	{:else}
		<rect width="320" height="24" fill="#5f7a4a" />
		<path d="M130 24 L170 10 L196 17 L232 4 L262 15 L290 8 L320 14 V24 Z" fill="#8a7550" />
		<path d="M224 7 L232 4 L240 7.5 L236 8.5 L232 7 L228 8.5 Z" fill="#f4f6f8" />
		<path d="M284 10 L290 8 L296 10.5 L290 10 Z" fill="#f4f6f8" />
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
