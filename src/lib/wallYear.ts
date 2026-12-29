/**
 * The year beside the concept wall in story order (`YearFlow.svelte` on `/images`): which year each
 * picture stands for, which picture the reader has reached, and how the year is written.
 */

/**
 * The year to show at each picture, in story order. An undated picture keeps the last year of its own
 * age, or the age's first year when none came before it. An age with no years (the myths, the folk
 * tales) and an undated picture not yet placed in an age have none.
 */
export function wallYears(pictures: { age: string; year?: number }[]): (number | null)[] {
	const first = new Map<string, number>();
	for (const p of pictures) if (p.year != null && !first.has(p.age)) first.set(p.age, p.year);
	let age: string | undefined;
	let held: number | null = null;
	return pictures.map((p) => {
		if (p.age === 'unplaced') return p.year ?? null;
		if (p.age !== age) {
			age = p.age;
			held = first.get(p.age) ?? null;
		}
		return (held = p.year ?? held);
	});
}

/** The last picture that starts at or above `line`, from the masonry's tops (which never go back up). */
export function reached(tops: number[], line: number): number {
	let lo = 0;
	let hi = tops.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (tops[mid] <= line) lo = mid + 1;
		else hi = mid;
	}
	return Math.max(0, lo - 1);
}

/** A year as a plain number and the words around it. The first century says AD, since a bare "32" does not read as a year. */
export function yearParts(year: number, ko: boolean): { value: number; prefix?: string; suffix?: string } {
	const value = Math.abs(year);
	if (ko) return { value, prefix: year < 0 ? '기원전 ' : undefined, suffix: '년' };
	if (year < 0) return { value, suffix: ' BC' };
	return { value, prefix: year < 100 ? 'AD ' : undefined };
}
