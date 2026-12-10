#!/usr/bin/env node
/**
 * Traces every river on the Samhan map down the real ground: src/lib/data/rivers-traced.json holds,
 * for each river in RIVERS (src/lib/places.ts), its course in sheet units, source → mouth, as the
 * cheapest path through the close relief bake (static/map-terrain-fine.bin, ~700 m a sample).
 * Low ground is cheap and climbing is dear, so the line keeps to the valley floor; it may not stray
 * far from the guide (the Natural Earth centreline where we have it, the drawn course otherwise),
 * and it ends where it meets the sea (or, for a branch, its parent river).
 *
 *   node scripts/trace-rivers.mjs [--far]
 */
import fs from 'node:fs';
import path from 'node:path';
import { MAP_TERRAIN_FINE as F } from '../src/lib/mapTerrain.ts';

/** The border map's lon/lat → sheet fit (`project` in src/lib/borders.ts), copied: that module needs the bundler. */
const PX = [308.0639, 41.7308, 0.6657, -0.1233, -0.1548, 0.1738];
const PY = [507.4412, -0.6506, -51.5349, -0.1756, -0.0447, 0.1223];
function project(lon, lat) {
	const u = lon - 127;
	const v = lat - 38;
	const f = [1, u, v, u * u, u * v, v * v];
	return [f.reduce((s, t, i) => s + t * PX[i], 0), f.reduce((s, t, i) => s + t * PY[i], 0)];
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const dem = new Int16Array(fs.readFileSync(path.join(ROOT, 'static/map-terrain-fine.bin')).buffer.slice(0));
const ne = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lib/data/rivers-ne.json'), 'utf8')).book;
const src = fs.readFileSync(path.join(ROOT, 'src/lib/places.ts'), 'utf8');
const cell = F.w / (F.nx - 1);

/* the drawn courses, from places.ts */
const drawn = {};
for (const m of src.matchAll(/river\('(\w+)', '[^']*', '[^']*', '\w+', \[([\s\S]*?)\], \[[^\]]*\]\)/g)) {
	drawn[m[1]] = [...m[2].matchAll(/\[(-?[\d.]+), (-?[\d.]+)\]/g)].map((p) => [+p[1], +p[2]]);
}

const H = (i, j) => dem[j * F.nx + i];
const toCell = ([x, y]) => [Math.round((x - F.x) / cell), Math.round((y - F.y) / cell)];
const toSheet = (i, j) => [F.x + i * cell, F.y + j * cell];
const inGrid = (i, j) => i >= 0 && j >= 0 && i < F.nx && j < F.ny;

function segDist(px, py, ax, ay, bx, by) {
	const dx = bx - ax;
	const dy = by - ay;
	const l = dx * dx + dy * dy;
	const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / l)) : 0;
	return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/** A min-heap of [cost, index]. */
class Heap {
	a = [];
	push(c, v) {
		const a = this.a;
		a.push([c, v]);
		let i = a.length - 1;
		while (i) {
			const p = (i - 1) >> 1;
			if (a[p][0] <= a[i][0]) break;
			[a[p], a[i]] = [a[i], a[p]];
			i = p;
		}
	}
	pop() {
		const a = this.a;
		const top = a[0];
		const last = a.pop();
		if (a.length) {
			a[0] = last;
			let i = 0;
			for (;;) {
				const l = 2 * i + 1;
				const r = l + 1;
				let m = i;
				if (l < a.length && a[l][0] < a[m][0]) m = l;
				if (r < a.length && a[r][0] < a[m][0]) m = r;
				if (m === i) break;
				[a[m], a[i]] = [a[i], a[m]];
				i = m;
			}
		}
		return top;
	}
	get size() {
		return this.a.length;
	}
}

function trace(id, guide, band, parents) {
	const pts = guide.map(([lon, lat]) => project(lon, lat));
	let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
	for (const [x, y] of pts) {
		x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
	}
	const pad = band * 3 + 4;
	const [i0, j0] = toCell([x0 - pad, y0 - pad]);
	const [i1, j1] = toCell([x1 + pad, y1 + pad]);
	const ci0 = Math.max(0, i0), cj0 = Math.max(0, j0), ci1 = Math.min(F.nx - 1, i1), cj1 = Math.min(F.ny - 1, j1);
	const W = ci1 - ci0 + 1;
	const Hh = cj1 - cj0 + 1;
	const near = new Float32Array(W * Hh).fill(Infinity);
	for (let j = 0; j < Hh; j++)
		for (let i = 0; i < W; i++) {
			const [sx, sy] = toSheet(ci0 + i, cj0 + j);
			let d = Infinity;
			for (let k = 0; k < pts.length - 1; k++) d = Math.min(d, segDist(sx, sy, ...pts[k], ...pts[k + 1]));
			near[j * W + i] = d;
		}
	const loc = (gi, gj) => (gj - cj0) * W + (gi - ci0);
	/* the source: the guide's first point; the goal: sea near the mouth, or the parent river's own cells */
	const [si, sj] = toCell(pts[0]);
	const mouth = pts[pts.length - 1];
	const goal = new Uint8Array(W * Hh);
	let goals = 0;
	for (let j = 0; j < Hh; j++)
		for (let i = 0; i < W; i++) {
			const [sx, sy] = toSheet(ci0 + i, cj0 + j);
			const dm = Math.hypot(sx - mouth[0], sy - mouth[1]);
			if (H(ci0 + i, cj0 + j) <= 0 && dm < 8) (goal[j * W + i] = 1), goals++;
			else if (parents && dm < 3 && parents.some((p) => p.some(([px, py]) => Math.hypot(px - sx, py - sy) < cell * 1.2))) (goal[j * W + i] = 1), goals++;
		}
	if (!goals) {
		const [mi, mj] = toCell(mouth);
		goal[loc(mi, mj)] = 1;
	}
	const cost = new Float64Array(W * Hh).fill(Infinity);
	const from = new Int32Array(W * Hh).fill(-1);
	const heap = new Heap();
	const s = loc(si, sj);
	cost[s] = 0;
	heap.push(0, s);
	let end = -1;
	const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
	while (heap.size) {
		const [c, v] = heap.pop();
		if (c > cost[v]) continue;
		if (goal[v]) {
			end = v;
			break;
		}
		const vi = v % W;
		const vj = (v - vi) / W;
		const hv = Math.max(0, H(ci0 + vi, cj0 + vj));
		for (const [di, dj] of steps) {
			const ni = vi + di;
			const nj = vj + dj;
			if (ni < 0 || nj < 0 || ni >= W || nj >= Hh) continue;
			const n = nj * W + ni;
			const d = near[n];
			if (d > band * 3) continue;
			const hn = Math.max(0, H(ci0 + ni, cj0 + nj));
			const step = Math.hypot(di, dj);
			/* low ground cheap, climbing dear, straying from the guide dearer the farther it goes */
			const w = 0.15 + hn / 180 + Math.max(0, hn - hv) / 12 + (d / band) ** 2 * 0.6;
			const nc = c + step * w;
			if (nc < cost[n]) {
				cost[n] = nc;
				from[n] = v;
				heap.push(nc, n);
			}
		}
	}
	if (end < 0) throw new Error(`${id}: no path`);
	const path = [];
	for (let v = end; v >= 0; v = from[v]) {
		const vi = v % W;
		path.push(toSheet(ci0 + vi, cj0 + (v - vi) / W));
	}
	path.reverse();
	/* smooth the staircase of cells, then keep a point every sheet unit */
	const sm = path.map((_, k) => {
		let sx = 0, sy = 0, n = 0;
		for (let q = Math.max(0, k - 3); q <= Math.min(path.length - 1, k + 3); q++) (sx += path[q][0]), (sy += path[q][1]), n++;
		return [sx / n, sy / n];
	});
	sm[0] = path[0];
	sm[sm.length - 1] = path[path.length - 1];
	const out = [sm[0]];
	for (const p of sm) if (Math.hypot(p[0] - out.at(-1)[0], p[1] - out.at(-1)[1]) >= 1) out.push(p);
	if (out.at(-1) !== sm.at(-1)) out.push(sm.at(-1));
	return out.map(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]);
}

/** Branches end on their parent river, so trace the parents first. */
const PARENT = { namgang: 'nakdong', geumho: 'nakdong', bukhan: 'han' };
const order = Object.keys(drawn).sort((a, b) => (PARENT[a] ? 1 : 0) - (PARENT[b] ? 1 : 0));
/** `--far`: leave the traced valleys as they are and only (re)write the far rivers. */
const FAR_ONLY = process.argv.includes('--far');
const out = FAR_ONLY ? JSON.parse(fs.readFileSync(path.join(ROOT, 'src/lib/data/rivers-traced.json'), 'utf8')) : {};
for (const id of FAR_ONLY ? [] : order) {
	const guide = ne[id]?.length ? orient(ne[id], drawn[id]) : drawn[id];
	const band = ne[id]?.length ? 2.5 : 6;
	const ends = [guide[0], guide[guide.length - 1]].map(([lon, lat]) => toCell(project(lon, lat)));
	if (ends.some(([i, j]) => !inGrid(i, j))) {
		console.log(`${id}: outside the close bake, keeps its line`);
		continue;
	}
	const parents = PARENT[id] && out[PARENT[id]] ? [out[PARENT[id]]] : null;
	const t0 = Date.now();
	/* a path much shorter than its guide has cut across a bend: tighten the corridor and go again */
	const len = (l) => l.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - l[k - 1][0], p[1] - l[k - 1][1]) : 0), 0);
	const want = len(guide.map(([lon, lat]) => project(lon, lat)));
	let b = band;
	out[id] = trace(id, guide, b, parents);
	while (len(out[id]) < want * 0.75 && b > 1.2) {
		b *= 0.6;
		try {
			out[id] = trace(id, guide, b, parents);
		} catch {
			break;
		}
	}
	console.log(`  ${id}: ${len(out[id]).toFixed(0)} of ${want.toFixed(0)} units, band ${b.toFixed(1)}`);
	console.log(`${id}: ${out[id].length} points (${ne[id]?.length ? 'Natural Earth' : 'drawn'} guide) ${Date.now() - t0} ms`);
}
/**
 * Rivers beyond the close bake (the Amur, in the far north) have no valley to trace in a ~700 m grid:
 * the world's own grid there is ~18 km a sample. They keep their drawn course, smoothed (a Catmull-Rom
 * spline through the waypoints, a point every sheet unit) with a slight wander so a great river is not a ruled
 * line, and the relief (src/lib/worldRelief.ts) cuts its channel into the land like the others.
 */
const FAR = ['amur'];
function spline(pts) {
	const P = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
	const dense = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const [p0, p1, p2, p3] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
		const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1])));
		for (let k = 0; k < n; k++) {
			const t = k / n;
			const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t);
			dense.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
		}
	}
	dense.push(pts[pts.length - 1]);
	let run = 0;
	return dense.map(([x, y], i) => {
		if (i) run += Math.hypot(x - dense[i - 1][0], y - dense[i - 1][1]);
		const a = dense[Math.min(dense.length - 1, i + 1)];
		const b = dense[Math.max(0, i - 1)];
		const len = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
		const edge = Math.min(1, run / 12, (dense.length - 1 - i) / 12);
		const w = (0.55 * Math.sin(run / 7.3) + 0.35 * Math.sin(run / 3.1 + 1.7)) * edge;
		return [+(x - ((a[1] - b[1]) / len) * w).toFixed(2), +(y + ((a[0] - b[0]) / len) * w).toFixed(2)];
	});
}
/**
 * Out there the sheet's quadratic fit (`project`) has drifted from the ground the world bake was laid on
 * (`cosmosBase`, src/lib/cosmos.ts, which blends the fit into an even grid with distance), by up to ~14 units
 * at the Amur's mouth. The river is cut into that ground, so it is projected the way the ground is. cosmos.ts
 * wants the bundler, so it is loaded through a Vite server for the one call.
 */
let farProject = project;
if (FAR.length) {
	const { createServer } = await import('vite');
	const vite = await createServer({ root: ROOT, configFile: false, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
	farProject = (await vite.ssrLoadModule('/src/lib/cosmos.ts')).cosmosBase;
	await vite.close();
}
for (const id of FAR) {
	out[id] = spline(drawn[id].map(([lon, lat]) => farProject(lon, lat)));
	console.log(`${id}: ${out[id].length} points (drawn course, far north)`);
}
function orient(line, drawnLine) {
	const m = drawnLine[drawnLine.length - 1];
	const gap = (p) => Math.hypot(p[0] - m[0], p[1] - m[1]);
	return gap(line[0]) < gap(line[line.length - 1]) ? [...line].reverse() : line;
}
fs.writeFileSync(path.join(ROOT, 'src/lib/data/rivers-traced.json'), JSON.stringify(out));
console.log('wrote src/lib/data/rivers-traced.json');
