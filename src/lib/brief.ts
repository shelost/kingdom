/** Sentence ends: a stop, then space, then something that can start a sentence. */
const SENTENCE_END = /(?<=[.!?…][”’"')]?)\s+(?=[A-Z“"‘(ㄱ-힝0-9])/g;

/**
 * The opening of `text`: whole sentences up to about `limit` characters (always at least one).
 * Returns null when the text is short enough to show whole, or cutting would save little.
 */
export function briefOf(text: string, limit = 240): string | null {
	if (text.length <= limit * 1.3) return null;
	const cuts = [...text.matchAll(SENTENCE_END)].map((m) => m.index!);
	const before = cuts.filter((i) => i <= limit && i >= limit * 0.35);
	const end = before.length ? before[before.length - 1] : (cuts.find((i) => i > limit) ?? -1);
	if (end < 0 || text.length - end < 80) return null;
	return text.slice(0, end).trimEnd();
}
