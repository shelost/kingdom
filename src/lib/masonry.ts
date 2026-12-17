/**
 * A masonry that fills the way the eye reads it: each next picture goes where the wall is lowest
 * (smallest y), and when several columns are level, in the leftmost of them (smallest x).
 * Tile heights come from each `<li data-ratio>` (width / height), so nothing is measured.
 * Svelte action: `use:masonry={{ min, max, onlayout }}` on the `<ul>`.
 */
export type MasonryOptions = {
	/** Narrowest a column may be, in px. */
	min?: number;
	/** Most columns. */
	max?: number;
	/** Called after each layout with every tile's top in px, in DOM order. */
	onlayout?: (tops: number[], node: HTMLElement) => void;
};

export function masonry(node: HTMLElement, opts: MasonryOptions = {}) {
	let o = opts;
	let frame = 0;

	function layout() {
		frame = 0;
		const items = [...node.children] as HTMLElement[];
		const width = node.clientWidth;
		if (!width) return;
		const cols = Math.max(1, Math.min(o.max ?? 5, Math.floor(width / (o.min ?? 272))));
		const colW = width / cols;
		const ys = new Array<number>(cols).fill(0);
		const tops: number[] = [];
		for (const el of items) {
			const r = Number(el.dataset.ratio) || 0.8;
			// lowest y first; the leftmost column breaks a tie (the strict < keeps the earlier column)
			let c = 0;
			for (let i = 1; i < cols; i++) if (Math.round(ys[i]) < Math.round(ys[c])) c = i;
			const top = Math.round(ys[c]);
			const bottom = Math.round(ys[c] + colW / r);
			const left = Math.round(c * colW);
			el.style.cssText += `;left:${left}px;top:${top}px;width:${Math.round((c + 1) * colW) - left}px;height:${bottom - top}px`;
			ys[c] += colW / r;
			tops.push(top);
		}
		node.style.height = `${Math.max(...ys.map(Math.round))}px`;
		node.classList.add('ready');
		o.onlayout?.(tops, node);
	}

	const schedule = () => {
		if (!frame) frame = requestAnimationFrame(layout);
	};
	const resize = new ResizeObserver(schedule);
	resize.observe(node);
	const mutate = new MutationObserver(schedule);
	mutate.observe(node, { childList: true });
	schedule();

	return {
		update(next: MasonryOptions = {}) {
			o = next;
			schedule();
		},
		destroy() {
			resize.disconnect();
			mutate.disconnect();
			if (frame) cancelAnimationFrame(frame);
		}
	};
}
