/**
 * Bakes the frontiers between neighbouring border sites to the ground (→ src/lib/data/border-curves.json).
 *
 * The straight Voronoi side between two fortresses is the line equally far from both as the crow
 * flies. Real frontiers ran where the way from each was equally hard: along watersheds, over the
 * high ground, down the great rivers. So each site gets a travel-cost field over the elevation bake
 * (static/map-terrain.bin): climbing, height and open sea cost more, and crossing one of the five
 * great rivers costs a day's work. Each side then bends to where the two fields meet, within a third
 * of the way to either site, smoothed and pinned at its corners so the cells still meet.
 *
 * Run: copy to src/lib/zz_bake.test.ts with '../src/lib/' → './', then pnpm exec vitest run src/lib/zz_bake.test.ts.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { test } from 'vitest';
import { borderGeometry, project } from '../src/lib/borders';
import { MAP_TERRAIN } from '../src/lib/mapTerrain';
import rivers from '../src/lib/data/rivers-ne.json' with { type: 'json' };

type Pt = [number, number];

test('bake border curves', () => {
	const { x: X0, y: Y0, nx, ny } = MAP_TERRAIN;
	const cell = MAP_TERRAIN.w / (nx - 1);
	const buf = readFileSync('static/map-terrain.bin');
	const dem = new Int16Array(buf.buffer, buf.byteOffset, nx * ny);

	/* the five great rivers, drawn into the grid two cells wide */
	const river = new Uint8Array(nx * ny);
	for (const line of Object.values((rivers as { book: Record<string, [number, number][]> }).book)) {
		for (let k = 0; k < line.length - 1; k++) {
			const a = project(line[k][0], line[k][1]);
			const b = project(line[k + 1][0], line[k + 1][1]);
			const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (cell / 2)) + 1;
			for (let t = 0; t <= n; t++) {
				const gx = Math.round((a[0] + ((b[0] - a[0]) * t) / n - X0) / cell);
				const gy = Math.round((a[1] + ((b[1] - a[1]) * t) / n - Y0) / cell);
				for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]])
					if (gx + dx >= 0 && gx + dx < nx && gy + dy >= 0 && gy + dy < ny) river[(gy + dy) * nx + gx + dx] = 1;
			}
		}
	}

	/* cost to walk one sheet unit through each cell */
	const cost = new Float32Array(nx * ny);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const k = j * nx + i;
			const e = dem[k];
			if (e <= 0) {
				cost[k] = 4;
				continue;
			}
			const ex = (dem[j * nx + Math.min(nx - 1, i + 1)] - dem[j * nx + Math.max(0, i - 1)]) / 2;
			const ey = (dem[Math.min(ny - 1, j + 1) * nx + i] - dem[Math.max(0, j - 1) * nx + i]) / 2;
			const slope = Math.hypot(ex, ey) / (cell * 2.2); // metres per km, a unit being ~2.2 km
			cost[k] = 1 + e / 400 + slope / 60 + (river[k] ? 6 : 0);
		}

	const { ids, pts, reach, sides } = borderGeometry();
	const inBox = (p: Pt) => p[0] > X0 + 4 && p[0] < X0 + MAP_TERRAIN.w - 4 && p[1] > Y0 + 4 && p[1] < Y0 + MAP_TERRAIN.h - 4;

	/* bounded Dijkstra from each site that has a baked side */
	const fields = new Map<number, Float32Array>();
	const field = (s: number) => {
		let f = fields.get(s);
		if (f) return f;
		f = new Float32Array(nx * ny).fill(Infinity);
		const R = Math.min(200, reach[s] * 3 + 60) / cell;
		const ci = Math.round((pts[s][0] - X0) / cell);
		const cj = Math.round((pts[s][1] - Y0) / cell);
		const heap: [number, number][] = [];
		const push = (d: number, k: number) => {
			heap.push([d, k]);
			let n = heap.length - 1;
			while (n > 0) {
				const p = (n - 1) >> 1;
				if (heap[p][0] <= heap[n][0]) break;
				[heap[p], heap[n]] = [heap[n], heap[p]];
				n = p;
			}
		};
		const pop = () => {
			const top = heap[0];
			const last = heap.pop()!;
			if (heap.length) {
				heap[0] = last;
				let n = 0;
				for (;;) {
					const l = 2 * n + 1;
					const r = l + 1;
					let m = n;
					if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
					if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
					if (m === n) break;
					[heap[m], heap[n]] = [heap[n], heap[m]];
					n = m;
				}
			}
			return top;
		};
		const k0 = cj * nx + ci;
		f[k0] = 0;
		push(0, k0);
		const steps = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
		while (heap.length) {
			const [d, k] = pop();
			if (d > f[k]) continue;
			const i = k % nx;
			const j = (k - i) / nx;
			for (const [dx, dy, len] of steps) {
				const a = i + dx;
				const b = j + dy;
				if (a < 0 || a >= nx || b < 0 || b >= ny || Math.hypot(a - ci, b - cj) > R) continue;
				const kk = b * nx + a;
				const nd = d + ((cost[k] + cost[kk]) / 2) * len * cell;
				if (nd < f[kk]) {
					f[kk] = nd;
					push(nd, kk);
				}
			}
		}
		fields.set(s, f);
		return f;
	};
	const sample = (f: Float32Array, p: Pt) => {
		const gx = Math.max(0, Math.min(nx - 1.001, (p[0] - X0) / cell));
		const gy = Math.max(0, Math.min(ny - 1.001, (p[1] - Y0) / cell));
		const i = Math.floor(gx);
		const j = Math.floor(gy);
		const u = gx - i;
		const v = gy - j;
		const k = j * nx + i;
		return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + nx] * (1 - u) + f[k + nx + 1] * u) * v;
	};

	const out: Record<string, { a: Pt; b: Pt; p: Pt[] }> = {};
	const r1 = (n: number) => Math.round(n * 10) / 10;
	for (const { i, j, a, b } of sides) {
		if (!inBox(pts[i]) || !inBox(pts[j]) || !inBox(a) || !inBox(b)) continue;
		const sideLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
		const gap = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]);
		if (sideLen < 6) continue;
		const u: Pt = [(pts[j][0] - pts[i][0]) / gap, (pts[j][1] - pts[i][1]) / gap];
		const L = Math.min(gap * 0.5 * 0.35, sideLen * 0.3);
		const fi = field(i);
		const fj = field(j);
		const n = Math.max(3, Math.round(sideLen / 2));
		const off: number[] = [];
		for (let s = 1; s < n; s++) {
			const m: Pt = [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n];
			const g = (t: number) => sample(fi, [m[0] + u[0] * t, m[1] + u[1] * t]) - sample(fj, [m[0] + u[0] * t, m[1] + u[1] * t]);
			let best = 0;
			const g0 = g(0);
			if (!Number.isFinite(g0)) {
				off.push(0);
				continue;
			}
			/* nearest sign change to the straight line, either way */
			let found = false;
			for (let t = 0.5; t <= L && !found; t += 0.5)
				for (const sgn of [1, -1]) {
					const t0 = sgn * (t - 0.5);
					const t1 = sgn * t;
					const v0 = g(t0);
					const v1 = g(t1);
					if (Number.isFinite(v0) && Number.isFinite(v1) && Math.sign(v0) !== Math.sign(v1)) {
						best = t0 + ((t1 - t0) * v0) / (v0 - v1);
						found = true;
						break;
					}
				}
			if (!found) best = g0 > 0 ? -L : L; // i's side is costlier all the way: the line goes to the edge of the band
			off.push(best);
		}
		/* smooth, then pin the corners */
		const sm = off.map((_, k) => {
			let sum = 0;
			let w = 0;
			for (let d = -2; d <= 2; d++) {
				const v = off[k + d];
				if (v === undefined) continue;
				sum += v * (3 - Math.abs(d));
				w += 3 - Math.abs(d);
			}
			return sum / w;
		});
		const taper = Math.min(6, sideLen / 4);
		const p: Pt[] = sm.map((o, k) => {
			const s = k + 1;
			const along = (sideLen * s) / n;
			const pin = Math.min(1, Math.min(along, sideLen - along) / taper);
			const w = pin * pin * (3 - 2 * pin);
			const m: Pt = [a[0] + ((b[0] - a[0]) * s) / n, a[1] + ((b[1] - a[1]) * s) / n];
			return [r1(m[0] + u[0] * o * w), r1(m[1] + u[1] * o * w)];
		});
		if (sm.every((o) => Math.abs(o) < 0.3)) continue;
		const key = ids[i] < ids[j] ? `${ids[i]}|${ids[j]}` : `${ids[j]}|${ids[i]}`;
		const flip = ids[i] > ids[j];
		out[key] = flip ? { a: [r1(b[0]), r1(b[1])], b: [r1(a[0]), r1(a[1])], p: p.reverse() } : { a: [r1(a[0]), r1(a[1])], b: [r1(b[0]), r1(b[1])], p };
	}
	writeFileSync('src/lib/data/border-curves.json', JSON.stringify(out));
	console.log('sides baked', Object.keys(out).length, 'of', sides.length);
}, 600000);
