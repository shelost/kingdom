/**
 * A per-key fixed window (usually the client address). In-memory, so each
 * serverless instance keeps its own count: a floor under the bill, not a wall.
 * Returns true when this call is over the limit.
 */
export function rateLimiter(perWindow: number, windowMs = 60_000): (who: string) => boolean {
	const seen = new Map<string, { n: number; until: number }>();
	return (who) => {
		const now = Date.now();
		const hit = seen.get(who);
		if (!hit || now > hit.until) {
			seen.set(who, { n: 1, until: now + windowMs });
			if (seen.size > 5000) for (const [k, v] of seen) if (now > v.until) seen.delete(k);
			return false;
		}
		hit.n += 1;
		return hit.n > perWindow;
	};
}
