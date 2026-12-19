/**
 * The map's ground as three.js geometry, built from one relief field (worldRelief.ts):
 * the raised sheet, its side wall down to the table, and a drape that follows it.
 * Samhan and Sphere are square sheets with a square wall; World is 이승's round
 * cylinder (one living disc); the Cosmos keeps both discs, walled round. World
 * units, absolute (toMapWorld).
 */
import { BufferGeometry, DataTexture, DataUtils, Float32BufferAttribute, HalfFloatType, LinearFilter, RedFormat, UnsignedByteType, type Texture } from 'three';
import { LIVING_DISC, cosmosSplitOf, discsAt, originDisc, viewDiscs, type CosmosLayout, type Disc, type SheetBox } from '$lib/cosmos';
import { toMapWorld } from '$lib/mapTerrain';
import { heightAt, type ReliefField } from '$lib/worldRelief';

/** Sample indices along one axis, every `stride`th and always the last. */
function steps(n: number, stride: number): number[] {
	const out: number[] = [];
	for (let i = 0; i < n - 1; i += stride) out.push(i);
	out.push(n - 1);
	return out;
}

const inDisc = (x: number, y: number, d: Disc, slack = 1) => (x - d.x) ** 2 + (y - d.y) ** 2 <= d.r * d.r * slack;

/** Discs that clip the mesh: world is 이승 alone; cosmos follows the live split. */
function rimDiscs(f: ReliefField, layout: CosmosLayout): Disc[] {
	if (f.scope === 'world') return [LIVING_DISC];
	return viewDiscs(layout, cosmosSplitOf());
}

/** Sheet units of the cosmos disc's rounded lip. 50 sheet units = 1 world unit. */
const LIP = 88;
const LIP_W = LIP / 50;
const LIP_STEPS = 6;

/** How far a cosmos-disc sample sinks onto the quarter-round lip, in world units. */
function lipSink(x: number, y: number, discs: Disc[]): number {
	let sink = 0;
	for (const d of discs) {
		const dist = Math.hypot(x - d.x, y - d.y);
		if (dist < d.r - LIP || dist > d.r * 1.06) continue;
		if (discs.some((o) => o !== d && inDisc(x, y, o))) continue;
		const t = Math.min(1, (dist - (d.r - LIP)) / LIP);
		sink = Math.max(sink, LIP_W * (1 - Math.cos(t * Math.PI / 2)));
	}
	return sink;
}

/**
 * 1 where a sample is living land, 0 on the sea and in 저승's chasms. The ground shaders sink every
 * 0 vertex (and the water with it) by the land shelf, so the land stands as a thin slab over the sea.
 */
const landShelf = (f: ReliefField, p: number) => (f.m[p] > 0 && !f.abyss?.[p] ? 1 : 0);

/** The field as a height mesh, every `stride`th sample; disc scopes drop quads wholly outside their rim. */
export function fieldGeometry(f: ReliefField, layout: CosmosLayout, stride = 2): BufferGeometry {
	const is = steps(f.nx, stride);
	const js = steps(f.ny, stride);
	const discs = f.inside ? rimDiscs(f, layout) : null;
	const pos: number[] = [];
	const uv: number[] = [];
	const shelf: number[] = [];
	const keep: boolean[] = [];
	for (const j of js) {
		for (const i of is) {
			const x = f.box.x + (i / (f.nx - 1)) * f.box.w;
			const y = f.box.y + (j / (f.ny - 1)) * f.box.h;
			const [wx, wz] = toMapWorld(x, y);
			pos.push(wx, f.h[j * f.nx + i] - (discs ? lipSink(x, y, discs) : 0), wz);
			uv.push(i / (f.nx - 1), 1 - j / (f.ny - 1));
			shelf.push(landShelf(f, j * f.nx + i));
			keep.push(!discs || discs.some((d) => inDisc(x, y, d, 1.04)));
		}
	}
	const cols = is.length;
	const idx: number[] = [];
	for (let r = 0; r < js.length - 1; r++) {
		for (let c = 0; c < cols - 1; c++) {
			const a = r * cols + c;
			if (!keep[a] && !keep[a + 1] && !keep[a + cols] && !keep[a + cols + 1]) continue;
			idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
		}
	}
	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
	geo.setAttribute('shelf', new Float32BufferAttribute(shelf, 1));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	return geo;
}

/** One wall quad from (p → q) along the ground down to `base`, facing `n`. Optional matching rim colours. */
function wall(
	pos: number[],
	nrm: number[],
	col: number[] | null,
	p: [number, number, number],
	q: [number, number, number],
	base: number,
	n: [number, number],
	cp?: [number, number, number],
	cq?: [number, number, number]
) {
	pos.push(p[0], p[1], p[2], p[0], base, p[2], q[0], q[1], q[2]);
	pos.push(q[0], q[1], q[2], p[0], base, p[2], q[0], base, q[2]);
	for (let k = 0; k < 6; k++) nrm.push(n[0], 0, n[1]);
	if (col && cp && cq) {
		const push = (c: [number, number, number]) => col.push(c[0], c[1], c[2]);
		push(cp);
		push(cp);
		push(cq);
		push(cq);
		push(cp);
		push(cq);
	}
}

const RIM_SEGS = 256;

/** World height of the sea's surface over sea level. */
export const WATER_Y = 0.012;

/**
 * The side wall from the sheet's edge down to `base`, so the ground reads as a thick
 * table: a square wall round a square sheet (Samhan / Sphere), a round one under
 * 이승 (World) or under each cosmos disc (none where the discs overlap). When
 * `rimColor` is set, each rim sample carries the paint colour of the surface it
 * meets (sea blue, tundra white, …).
 */
export function wallGeometry(
	f: ReliefField,
	layout: CosmosLayout,
	base: number,
	rimColor?: (x: number, y: number) => [number, number, number]
): BufferGeometry {
	const pos: number[] = [];
	const nrm: number[] = [];
	const col = rimColor ? ([] as number[]) : null;
	const tint = (x: number, y: number): [number, number, number] => rimColor?.(x, y) ?? [0.45, 0.4, 0.34];
	if (f.inside) {
		const discs = rimDiscs(f, layout);
		for (const d of discs) {
			const others = discs.filter((o) => o !== d);
			const lipAt = (a: number, phi: number): [number, number, number] => {
				const rad = d.r - LIP + LIP * Math.sin(phi);
				const [wx, wz] = toMapWorld(d.x + Math.cos(a) * rad, d.y + Math.sin(a) * rad);
				const y = heightAt(f, d.x + Math.cos(a) * (d.r - LIP), d.y + Math.sin(a) * (d.r - LIP));
				return [wx, y - LIP_W * (1 - Math.cos(phi)) + 0.01, wz];
			};
			const lipN = (a: number, phi: number): [number, number, number] => [
				Math.cos(a) * Math.sin(phi),
				Math.cos(phi),
				Math.sin(a) * Math.sin(phi)
			];
			const rimXY = (a: number): [number, number] => [d.x + Math.cos(a) * (d.r - LIP * 0.35), d.y + Math.sin(a) * (d.r - LIP * 0.35)];
			for (let s = 0; s < RIM_SEGS; s++) {
				const a0 = (s / RIM_SEGS) * Math.PI * 2;
				const a1 = ((s + 1) / RIM_SEGS) * Math.PI * 2;
				const am = (a0 + a1) / 2;
				if (others.some((o) => inDisc(d.x + Math.cos(am) * d.r, d.y + Math.sin(am) * d.r, o))) continue;
				const [x0, y0] = rimXY(a0);
				const [x1, y1] = rimXY(a1);
				const c0 = tint(x0, y0);
				const c1 = tint(x1, y1);
				for (let k = 0; k < LIP_STEPS; k++) {
					const p0 = (k / LIP_STEPS) * (Math.PI / 2);
					const p1 = ((k + 1) / LIP_STEPS) * (Math.PI / 2);
					const A = lipAt(a0, p0);
					const B = lipAt(a0, p1);
					const C = lipAt(a1, p0);
					const D = lipAt(a1, p1);
					const nA = lipN(a0, p0);
					const nB = lipN(a0, p1);
					const nC = lipN(a1, p0);
					const nD = lipN(a1, p1);
					pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
					pos.push(C[0], C[1], C[2], B[0], B[1], B[2], D[0], D[1], D[2]);
					nrm.push(nA[0], nA[1], nA[2], nB[0], nB[1], nB[2], nC[0], nC[1], nC[2]);
					nrm.push(nC[0], nC[1], nC[2], nB[0], nB[1], nB[2], nD[0], nD[1], nD[2]);
					if (col) {
						const push = (c: [number, number, number]) => col.push(c[0], c[1], c[2]);
						push(c0);
						push(c0);
						push(c1);
						push(c1);
						push(c0);
						push(c1);
					}
				}
				wall(pos, nrm, col, lipAt(a0, Math.PI / 2), lipAt(a1, Math.PI / 2), base, [Math.cos(am), Math.sin(am)], c0, c1);
			}
		}
	} else {
		/* Near sheets are a window, not a table. A square wall was the old frame showing through. */
		return new BufferGeometry();
	}
	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
	if (col) geo.setAttribute('color', new Float32BufferAttribute(col, 3));
	return geo;
}

/**
 * Falls off the edge of the world. Where the sea meets a disc's rim on its southern
 * half, the water slides over the rounded lip and pours down the wall to the table,
 * spreading in a foam pool at the foot. The north is tundra and ice, so it stays dry.
 * 저승 is 이승 turned over: its falls stand where the living disc's do, mirrored,
 * and run black. One strip per rim segment, rows top to bottom:
 * `flow` = (metres along the rim, metres down the fall), `zone` = 0 at the sea's edge,
 * 1 at the lip's foot, 2 at the table, 3 at the pool's rim; `run` fades a fall's ends;
 * `dead` marks 저승. `surface` is the sea sheet's height as drawn.
 */
export function waterfallGeometry(f: ReliefField, layout: CosmosLayout, base: number, surface = WATER_Y): BufferGeometry | null {
	if (!f.inside) return null;
	const discs = rimDiscs(f, layout);
	if (!discs.length) return null;
	const living = discs[0];
	const mAt = (x: number, y: number) => {
		const i = Math.round(((x - f.box.x) / f.box.w) * (f.nx - 1));
		const j = Math.round(((y - f.box.y) / f.box.h) * (f.ny - 1));
		if (i < 0 || j < 0 || i >= f.nx || j >= f.ny) return 1;
		return f.m[j * f.nx + i];
	};
	/** Sea at this rim angle of 이승: three samples just inside the water's cut, all under the surface. */
	const seaAt = (a: number) =>
		[0.62, 0.75, 0.9].every((k) => mAt(living.x + Math.cos(a) * (living.r - LIP * k), living.y + Math.sin(a) * (living.r - LIP * k)) < -40);
	/** Out from the wall (world units): the sheet of water stands off the stone, more as it falls. */
	const OFF = 0.035;
	const SPREAD = 0.22;
	const POOL = 1.6;
	const LIP_ROWS = 6;
	const FALL_ROWS = 8;
	const pos: number[] = [];
	const nrm: number[] = [];
	const flow: number[] = [];
	const zone: number[] = [];
	const run: number[] = [];
	const dead: number[] = [];
	const idx: number[] = [];
	const top = surface;
	const drop = top - LIP_W - base;
	discs.forEach((d, di) => {
		const isDead = di === 1;
		const others = discs.filter((o) => o !== d);
		/* 저승 mirrors 이승 across the meridian: angle a there is π − a here. */
		const wet = (a: number) => {
			if (Math.sin(a) < 0.06) return false;
			if (others.some((o) => inDisc(d.x + Math.cos(a) * d.r * 1.01, d.y + Math.sin(a) * d.r * 1.01, o, 1.02))) return false;
			return seaAt(isDead ? Math.PI - a : a);
		};
		const N = RIM_SEGS;
		const on = Array.from({ length: N + 1 }, (_, s) => wet((s / N) * Math.PI * 2));
		/* How many segments to the nearest dry one, for tapered ends. */
		const reach = on.map((w, s) => {
			if (!w) return 0;
			let k = 1;
			while (k < 14 && on[(s - k + N) % N] && on[(s + k) % N]) k++;
			return k;
		});
		const rows: { r: number; y: number; z: number }[] = [];
		const phi0 = Math.asin(Math.min(1, (LIP * 0.4) / (LIP + OFF * 50)));
		for (let k = 0; k <= LIP_ROWS; k++) {
			const phi = phi0 + ((Math.PI / 2 - phi0) * k) / LIP_ROWS;
			rows.push({ r: d.r - LIP + (LIP + OFF * 50) * Math.sin(phi), y: top - LIP_W * (1 - Math.cos(phi)), z: k / LIP_ROWS });
		}
		for (let k = 1; k <= FALL_ROWS; k++) {
			const t = k / FALL_ROWS;
			/* Free fall: it leaves the stone slowly at first, then more (out ∝ √drop). */
			rows.push({ r: d.r + (OFF + SPREAD * Math.sqrt(t)) * 50, y: top - LIP_W - drop * t, z: 1 + t });
		}
		rows.push({ r: d.r + (OFF + SPREAD + POOL) * 50, y: base + 0.004, z: 3 });
		/* Metres down the profile from the sea's edge, for the streaks. */
		const along = [0];
		for (let k = 1; k < rows.length; k++)
			along.push(along[k - 1] + Math.hypot((rows[k].r - rows[k - 1].r) / 50, rows[k].y - rows[k - 1].y));
		const vert = (a: number, k: number, fade: number) => {
			const row = rows[k];
			const [wx, wz] = toMapWorld(d.x + Math.cos(a) * row.r, d.y + Math.sin(a) * row.r);
			pos.push(wx, row.y, wz);
			const out = row.z < 1 ? Math.sin(phi0 + (Math.PI / 2 - phi0) * row.z) : row.z < 2 ? 1 : 0.1;
			const up = row.z < 1 ? Math.cos(phi0 + (Math.PI / 2 - phi0) * row.z) : row.z < 2 ? 0.05 : 1;
			const l = Math.hypot(out, up);
			nrm.push((Math.cos(a) * out) / l, up / l, (Math.sin(a) * out) / l);
			flow.push((a * d.r) / 50, along[k]);
			zone.push(row.z);
			run.push(fade);
			dead.push(isDead ? 1 : 0);
			return pos.length / 3 - 1;
		};
		for (let s = 0; s < N; s++) {
			if (!on[s] || !on[s + 1]) continue;
			const a0 = (s / N) * Math.PI * 2;
			const a1 = ((s + 1) / N) * Math.PI * 2;
			const f0 = Math.min(1, (reach[s] - 1) / 12);
			const f1 = Math.min(1, (reach[(s + 1) % N] - 1) / 12);
			const col0 = rows.map((_, k) => vert(a0, k, f0));
			const col1 = rows.map((_, k) => vert(a1, k, f1));
			for (let k = 0; k < rows.length - 1; k++) idx.push(col0[k], col0[k + 1], col1[k], col1[k], col0[k + 1], col1[k + 1]);
		}
	});
	if (!idx.length) return null;
	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
	geo.setAttribute('flow', new Float32BufferAttribute(flow, 2));
	geo.setAttribute('zone', new Float32BufferAttribute(zone, 1));
	geo.setAttribute('run', new Float32BufferAttribute(run, 1));
	geo.setAttribute('dead', new Float32BufferAttribute(dead, 1));
	geo.setIndex(idx);
	return geo;
}

/**
 * The sea's surface: a sheet at sea level over the cells whose floor sits below it,
 * so land stands out of the water. 저승's chasms stay dry.
 */
/** A land mask for the water's shore: one byte per pixel over the field's box (cosmosLayer's shoreMask). */
export type ShoreMask = { data: Uint8Array; w: number; h: number; near: { data: Uint8Array; w: number; h: number } };

export function waterGeometry(f: ReliefField, _layout: CosmosLayout, mask: ShoreMask | null = null): BufferGeometry | null {
	const stride = Math.max(1, Math.round(Math.max(f.nx, f.ny) / 260));
	const cols = steps(f.nx, stride);
	const rows = steps(f.ny, stride);
	/** Metres of water over the floor; negative on land and in 저승's dry chasms. */
	const DRY = -1e4;
	const discs = f.inside ? rimDiscs(f, _layout) : null;
	const depthAt = (i: number, j: number) => {
		const p = j * f.nx + i;
		if (discs && !discs.some((d) => inDisc(sheetX(i), sheetY(j), d, 1.1))) return DRY;
		if (f.abyss && f.abyss[p]) return DRY;
		return -f.m[p];
	};
	const sheetX = (i: number) => f.box.x + (i / (f.nx - 1)) * f.box.w;
	const sheetY = (j: number) => f.box.y + (j / (f.ny - 1)) * f.box.h;
	/** Sheet units inside the nearest rim (negative past it), so the shader cuts a true circle, not the grid's steps. */
	const rimAt = (x: number, y: number) => (discs ? Math.max(...discs.map((d) => d.r - LIP * 0.6 - Math.hypot(x - d.x, y - d.y))) : 1e4);
	const nc = cols.length;
	const depth = new Float32Array(nc * rows.length);
	for (let r = 0; r < rows.length; r++) for (let c = 0; c < nc; c++) depth[r * nc + c] = depthAt(cols[c], rows[r]);
	/* Cells touching the sea, and one more ring, so the shader can draw the shore line inside them. */
	const near = new Uint8Array(nc * rows.length);
	for (let r = 0; r < rows.length; r++)
		for (let c = 0; c < nc; c++) {
			if (depth[r * nc + c] <= 0) continue;
			for (let dr = -2; dr <= 2; dr++)
				for (let dc = -2; dc <= 2; dc++) {
					const rr = r + dr;
					const cc = c + dc;
					if (rr >= 0 && cc >= 0 && rr < rows.length && cc < nc) near[rr * nc + cc] = 1;
				}
		}
	const pos: number[] = [];
	const dep: number[] = [];
	const rim: number[] = [];
	const uv: number[] = [];
	const shore: number[] = [];
	const index = new Int32Array(nc * rows.length).fill(-1);
	const vert = (r: number, c: number) => {
		const k = r * nc + c;
		if (index[k] >= 0) return index[k];
		const x = f.box.x + (cols[c] / (f.nx - 1)) * f.box.w;
		const y = f.box.y + (rows[r] / (f.ny - 1)) * f.box.h;
		const [wx, wz] = toMapWorld(x, y);
		pos.push(wx, WATER_Y, wz);
		dep.push(depth[k]);
		rim.push(rimAt(x, y));
		uv.push((cols[c] + 0.5) / f.nx, (rows[r] + 0.5) / f.ny);
		shore.push((x - f.box.x) / f.box.w, (y - f.box.y) / f.box.h);
		index[k] = pos.length / 3 - 1;
		return index[k];
	};
	const idx: number[] = [];
	for (let r = 0; r < rows.length - 1; r++) {
		for (let c = 0; c < nc - 1; c++) {
			const ks = [r * nc + c, r * nc + c + 1, (r + 1) * nc + c, (r + 1) * nc + c + 1];
			if (!ks.some((k) => near[k])) continue;
			if (ks.every((k) => depth[k] === DRY)) continue;
			const a = vert(r, c);
			const b = vert(r, c + 1);
			const cc = vert(r + 1, c);
			const d = vert(r + 1, c + 1);
			idx.push(a, cc, b, b, cc, d);
		}
	}
	if (idx.length < 3) return null;
	const nrm = pos.map((_, i) => (i % 3 === 1 ? 1 : 0));
	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('normal', new Float32BufferAttribute(nrm, 3));
	geo.setAttribute('depth', new Float32BufferAttribute(dep, 1));
	geo.setAttribute('rim', new Float32BufferAttribute(rim, 1));
	geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
	geo.setAttribute('shore', new Float32BufferAttribute(shore, 2));
	geo.setIndex(idx);
	geo.userData.depth = depthTexture(f, depthAt);
	if (mask) {
		geo.userData.mask = byteTexture(mask);
		geo.userData.near = byteTexture(mask.near);
	}
	return geo;
}

/**
 * The sea floor at the field's full resolution, for the water shader. The mesh is
 * coarse (a vertex every few samples); read per vertex, the shore would be drawn
 * straight across each triangle and show the mesh's facets. Sampled per pixel from
 * this texture, it follows the land. Land is clamped shallow, so the filter finds
 * the shore where the floor really crosses the surface.
 */
function depthTexture(f: ReliefField, depthAt: (i: number, j: number) => number): Texture {
	const data = new Uint16Array(f.nx * f.ny);
	for (let j = 0; j < f.ny; j++)
		for (let i = 0; i < f.nx; i++) {
			const v = depthAt(i, j);
			/* Dry ground (저승, past the rims) stays far below, so the shader can tell it from a coast. */
			data[j * f.nx + i] = DataUtils.toHalfFloat(v <= -1e4 ? -12000 : Math.max(-600, Math.min(12000, v)));
		}
	const t = new DataTexture(data, f.nx, f.ny, RedFormat, HalfFloatType);
	t.magFilter = LinearFilter;
	t.minFilter = LinearFilter;
	t.generateMipmaps = false;
	t.needsUpdate = true;
	return t;
}

function byteTexture(m: { data: Uint8Array; w: number; h: number }): Texture {
	const t = new DataTexture(m.data, m.w, m.h, RedFormat, UnsignedByteType);
	t.magFilter = LinearFilter;
	t.minFilter = LinearFilter;
	t.generateMipmaps = false;
	t.unpackAlignment = 1;
	t.needsUpdate = true;
	return t;
}

/** The depth texture a water geometry carries, if any. */
export const waterDepth = (geo: BufferGeometry | null | undefined): Texture | null => (geo?.userData.depth as Texture | undefined) ?? null;
/** The shore mask a water geometry carries, if any. */
export const waterShore = (geo: BufferGeometry | null | undefined): Texture | null => (geo?.userData.mask as Texture | undefined) ?? null;
/** Its blurred twin: land nearby, for the surf. */
export const waterNear = (geo: BufferGeometry | null | undefined): Texture | null => (geo?.userData.near as Texture | undefined) ?? null;

/** A patch of the same ground over `box`, `up` above it, for an overlay texture (the gold Samhan line). */
export function drapeGeometry(f: ReliefField, box: SheetBox, up: number): BufferGeometry {
	const nx = 64;
	const ny = Math.max(2, Math.round(((nx - 1) * box.h) / box.w) + 1);
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	for (let j = 0; j < ny; j++) {
		for (let i = 0; i < nx; i++) {
			const x = box.x + (i / (nx - 1)) * box.w;
			const y = box.y + (j / (ny - 1)) * box.h;
			const [wx, wz] = toMapWorld(x, y);
			pos.push(wx, heightAt(f, x, y) + up, wz);
			uv.push(i / (nx - 1), 1 - j / (ny - 1));
		}
	}
	for (let j = 0; j < ny - 1; j++) {
		for (let i = 0; i < nx - 1; i++) {
			const a = j * nx + i;
			idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
		}
	}
	const geo = new BufferGeometry();
	geo.setAttribute('position', new Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	return geo;
}

/**
 * Where a present sheet point sits once the two worlds have gathered into the one circle.
 * Each disc translates onto the origin. The narrow lens between them eases from one
 * shift to the other, so the mesh stays one surface while the land masses move.
 */
function gatheredSheet(x: number, y: number): [number, number] {
	const { living, dead } = discsAt(1);
	const origin = originDisc(0);
	const liveShift = origin.x - living.x;
	const deadShift = origin.x - dead.x;
	const westEdge = Math.min(living.x - living.r, dead.x + dead.r);
	const eastEdge = Math.max(living.x - living.r, dead.x + dead.r);
	let shift = liveShift;
	if (x <= westEdge) shift = deadShift;
	else if (x < eastEdge) {
		const t = (x - westEdge) / Math.max(eastEdge - westEdge, 1);
		const smooth = t * t * (3 - 2 * t);
		shift = deadShift + (liveShift - deadShift) * smooth;
	}
	return [x + shift, y + (origin.y - living.y)];
}

/**
 * One grid for the present cosmos and for Pangaea. `position` is the split world;
 * `morphPosition` is that same land slid onto the one circle. The shader mixes them —
 * nothing is rebuilt while Beginning opens or closes.
 */
export function morphGeometry(present: ReliefField, pangaea: ReliefField, stride = 2): BufferGeometry {
	const is = steps(present.nx, stride);
	const js = steps(present.ny, stride);
	const { living, dead } = discsAt(1);
	const origin = originDisc(0);
	const cover = [living, dead, origin];
	const pos: number[] = [];
	const morph: number[] = [];
	const uv: number[] = [];
	const morphUv: number[] = [];
	const sheet: number[] = [];
	const morphSheet: number[] = [];
	const shelf: number[] = [];
	const keep: boolean[] = [];
	for (const j of js) {
		for (const i of is) {
			const x = present.box.x + (i / (present.nx - 1)) * present.box.w;
			const y = present.box.y + (j / (present.ny - 1)) * present.box.h;
			const [gx, gy] = gatheredSheet(x, y);
			const [wx, wz] = toMapWorld(x, y);
			const [mx, mz] = toMapWorld(gx, gy);
			pos.push(wx, heightAt(present, x, y), wz);
			morph.push(mx, heightAt(pangaea, gx, gy), mz);
			uv.push(i / (present.nx - 1), 1 - j / (present.ny - 1));
			morphUv.push((gx - present.box.x) / present.box.w, 1 - (gy - present.box.y) / present.box.h);
			sheet.push(x, y);
			morphSheet.push(gx, gy);
			shelf.push(landShelf(present, j * present.nx + i));
			keep.push(cover.some((d) => inDisc(x, y, d, 1.08)));
		}
	}
	const cols = is.length;
	const idx: number[] = [];
	for (let r = 0; r < js.length - 1; r++) {
		for (let c = 0; c < cols - 1; c++) {
			const a = r * cols + c;
			if (!keep[a] && !keep[a + 1] && !keep[a + cols] && !keep[a + cols + 1]) continue;
			idx.push(a, a + cols, a + 1, a + 1, a + cols, a + cols + 1);
		}
	}
	const geo = new BufferGeometry();
	const position = new Float32BufferAttribute(pos, 3);
	const morphPosition = new Float32BufferAttribute(morph, 3);
	geo.setAttribute('position', position);
	geo.setAttribute('morphPosition', morphPosition);
	geo.setAttribute('uv', new Float32BufferAttribute(uv, 2));
	geo.setAttribute('morphUv', new Float32BufferAttribute(morphUv, 2));
	geo.setAttribute('sheet', new Float32BufferAttribute(sheet, 2));
	geo.setAttribute('morphSheet', new Float32BufferAttribute(morphSheet, 2));
	geo.setAttribute('shelf', new Float32BufferAttribute(shelf, 1));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	const presentNormal = geo.getAttribute('normal').clone();
	geo.setAttribute('position', morphPosition);
	geo.computeVertexNormals();
	geo.setAttribute('morphNormal', geo.getAttribute('normal').clone());
	geo.setAttribute('normal', presentNormal);
	geo.setAttribute('position', position);
	geo.computeBoundingSphere();
	if (geo.boundingSphere) geo.boundingSphere.radius *= 1.08;
	return geo;
}
