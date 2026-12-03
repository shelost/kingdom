/**
 * Finding a way across the islet: a grid over the ground marked free or not, A* across it, and the
 * corners pulled straight where nothing is in the way. No three.js, no game rules: it is handed a
 * test for a free point and answers with a list of points to walk through.
 */

export type Point = { x: number; z: number };

export type Nav = {
	/** A way from a to b through free ground, a's end first; the last point is b itself. Empty if there is none. */
	path(ax: number, az: number, bx: number, bz: number): Point[];
	/** Is the cell under this point free? */
	free(x: number, z: number): boolean;
	/** Nothing in the way along the straight line from a to b. */
	clear(ax: number, az: number, bx: number, bz: number): boolean;
};

export function makeNav(ok: (x: number, z: number) => boolean, half: number, cell: number): Nav {
	const n = Math.ceil((half * 2) / cell);
	const grid = new Uint8Array(n * n);
	for (let j = 0; j < n; j++)
		for (let i = 0; i < n; i++) {
			const x = -half + (i + 0.5) * cell;
			const z = -half + (j + 0.5) * cell;
			grid[j * n + i] = ok(x, z) ? 1 : 0;
		}
	const col = (x: number) => Math.floor((x + half) / cell);
	const at = (x: number, z: number) => {
		const i = col(x);
		const j = col(z);
		return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
	};
	const free = (x: number, z: number) => {
		const k = at(x, z);
		return k >= 0 && grid[k] === 1;
	};
	const clear = (ax: number, az: number, bx: number, bz: number) => {
		const d = Math.hypot(bx - ax, bz - az);
		const steps = Math.max(1, Math.ceil(d / (cell * 0.4)));
		for (let s = 0; s <= steps; s++) if (!free(ax + ((bx - ax) * s) / steps, az + ((bz - az) * s) / steps)) return false;
		return true;
	};
	/** The free cell nearest a point, looking a few cells out. */
	const nearest = (x: number, z: number): number => {
		const k = at(x, z);
		if (k >= 0 && grid[k]) return k;
		const ci = col(x);
		const cj = col(z);
		let best = -1;
		let bd = Infinity;
		for (let r = 1; r <= 4 && best < 0; r++)
			for (let dj = -r; dj <= r; dj++)
				for (let di = -r; di <= r; di++) {
					const i = ci + di;
					const j = cj + dj;
					if (i < 0 || j < 0 || i >= n || j >= n || !grid[j * n + i]) continue;
					const d = di * di + dj * dj;
					if (d < bd) {
						bd = d;
						best = j * n + i;
					}
				}
		return best;
	};

	// A* state, kept between searches; a stamp marks what this search has touched
	const g = new Float32Array(n * n);
	const from = new Int32Array(n * n);
	const seen = new Uint32Array(n * n);
	const shut = new Uint32Array(n * n);
	let stamp = 0;
	const heap: number[] = [];
	const f = new Float32Array(n * n);
	const push = (k: number) => {
		heap.push(k);
		let i = heap.length - 1;
		while (i > 0) {
			const p = (i - 1) >> 1;
			if (f[heap[p]] <= f[heap[i]]) break;
			[heap[p], heap[i]] = [heap[i], heap[p]];
			i = p;
		}
	};
	const pop = () => {
		const top = heap[0];
		const last = heap.pop()!;
		if (heap.length) {
			heap[0] = last;
			let i = 0;
			for (;;) {
				const l = i * 2 + 1;
				const r = l + 1;
				let m = i;
				if (l < heap.length && f[heap[l]] < f[heap[m]]) m = l;
				if (r < heap.length && f[heap[r]] < f[heap[m]]) m = r;
				if (m === i) break;
				[heap[m], heap[i]] = [heap[i], heap[m]];
				i = m;
			}
		}
		return top;
	};
	const centre = (k: number): Point => ({ x: -half + ((k % n) + 0.5) * cell, z: -half + (Math.floor(k / n) + 0.5) * cell });

	return {
		free,
		clear,
		path(ax, az, bx, bz) {
			if (clear(ax, az, bx, bz)) return [{ x: bx, z: bz }];
			const s = nearest(ax, az);
			const t = nearest(bx, bz);
			if (s < 0 || t < 0) return [{ x: bx, z: bz }];
			stamp++;
			heap.length = 0;
			const ti = t % n;
			const tj = Math.floor(t / n);
			const h = (k: number) => {
				const di = Math.abs((k % n) - ti);
				const dj = Math.abs(Math.floor(k / n) - tj);
				return (Math.max(di, dj) + 0.414 * Math.min(di, dj)) * cell;
			};
			g[s] = 0;
			seen[s] = stamp;
			from[s] = -1;
			f[s] = h(s);
			push(s);
			let found = false;
			while (heap.length) {
				const k = pop();
				if (shut[k] === stamp) continue;
				shut[k] = stamp;
				if (k === t) {
					found = true;
					break;
				}
				const i = k % n;
				const j = Math.floor(k / n);
				for (let dj = -1; dj <= 1; dj++)
					for (let di = -1; di <= 1; di++) {
						if (!di && !dj) continue;
						const ii = i + di;
						const jj = j + dj;
						if (ii < 0 || jj < 0 || ii >= n || jj >= n) continue;
						const q = jj * n + ii;
						if (!grid[q] || shut[q] === stamp) continue;
						// no cutting a corner past something solid
						if (di && dj && (!grid[j * n + ii] || !grid[jj * n + i])) continue;
						const cost = g[k] + (di && dj ? 1.414 : 1) * cell;
						if (seen[q] === stamp && cost >= g[q]) continue;
						seen[q] = stamp;
						g[q] = cost;
						from[q] = k;
						f[q] = cost + h(q);
						push(q);
					}
			}
			if (!found) return [];
			const cells: Point[] = [];
			for (let k = t; k >= 0; k = from[k]) cells.push(centre(k));
			cells.reverse();
			// pull the string: from each kept point, the farthest point still in plain sight
			const out: Point[] = [];
			let cx = ax;
			let cz = az;
			let i = 0;
			while (i < cells.length) {
				let j = cells.length - 1;
				while (j > i && !clear(cx, cz, cells[j].x, cells[j].z)) j--;
				out.push(cells[j]);
				cx = cells[j].x;
				cz = cells[j].z;
				i = j + 1;
			}
			// end on the point asked for, not the middle of its cell
			if (clear(cx, cz, bx, bz) || out.length === 0) out.push({ x: bx, z: bz });
			else out[out.length - 1] = { x: bx, z: bz };
			return out;
		}
	};
}
