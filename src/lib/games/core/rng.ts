/**
 * A deterministic random stream, so a level laid out from a seed is the same every time.
 * It lives here, free of three.js, so a game's rules file (which a test runs with no renderer) can use it.
 */
export function rng(seed: number): () => number {
	let a = seed >>> 0 || 1;
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
