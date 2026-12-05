/**
 * Timing marks for the things that should feel instant: a hop between pages, a 3D site
 * standing up. Each span lands in the browser's own timeline (DevTools → Performance →
 * Timings) and in `window.__perf`, so a number can be read back after any session:
 *
 *   __perf.table()    every span so far
 *   __perf.spans      the raw list
 *
 * Cheap enough to leave on everywhere.
 */
import { browser } from '$app/environment';

export type PerfSpan = { name: string; ms: number; at: number; detail?: Record<string, unknown> };

const KEEP = 200;
const spans: PerfSpan[] = [];
const open = new Map<string, number>();

function record(span: PerfSpan) {
	spans.push(span);
	if (spans.length > KEEP) spans.shift();
	try {
		performance.measure(`kfa ${span.name}`, { start: span.at, duration: span.ms });
	} catch {
		// an old Safari takes only mark names here; the list above still has the span
	}
}

/** Start a span. Starting one that is already open restarts it. */
export function perfStart(name: string): void {
	if (!browser) return;
	open.set(name, performance.now());
}

/** Close a span opened with `perfStart`. Returns its length in ms, or null if it was never opened. */
export function perfEnd(name: string, detail?: Record<string, unknown>): number | null {
	if (!browser) return null;
	const at = open.get(name);
	if (at == null) return null;
	open.delete(name);
	const ms = performance.now() - at;
	record({ name, ms: Math.round(ms * 10) / 10, at, detail });
	return ms;
}

/** Forget a span that will never close (a cancelled navigation). */
export function perfDrop(name: string): void {
	open.delete(name);
}

/** Time one synchronous step. */
export function perfTime<T>(name: string, run: () => T, detail?: Record<string, unknown>): T {
	if (!browser) return run();
	const at = performance.now();
	try {
		return run();
	} finally {
		record({ name, ms: Math.round((performance.now() - at) * 10) / 10, at, detail });
	}
}

/** Resolve once the next frame has been painted. */
export function afterPaint(): Promise<void> {
	return new Promise((resolve) => {
		let done = false;
		const finish = () => {
			if (done) return;
			done = true;
			resolve();
		};
		requestAnimationFrame(() => requestAnimationFrame(finish));
		// a hidden tab gets no frames
		setTimeout(finish, 250);
	});
}

if (browser) {
	(window as unknown as { __perf: unknown }).__perf = {
		spans,
		table: () => console.table(spans.map(({ name, ms, detail }) => ({ name, ms, ...detail })))
	};
}
