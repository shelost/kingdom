/**
 * Wolseong's ground and plan as the stage builds them, for `scripts/blender/wolseong-ground.py`.
 *   node scripts/blender/dump-wolseong.mjs <outdir>
 * Writes <outdir>/wolseong-plan.json (outlines, levels, gates, courts, lanes) and
 * <outdir>/wolseong-grid.bin (Float32: height, r, g, b, grow, kind per post, row by row from minZ, x fastest).
 * `src/lib/stage/build/moonGround.ts` is the source, so the Blender ground stands exactly where the
 * stage and the walk put their feet; this only bundles it with esbuild so Node can read the TypeScript.
 */
import { writeFileSync, mkdtempSync, rmSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('../..', import.meta.url).pathname);
let esbuild;
try {
	esbuild = await import('esbuild');
} catch {
	// esbuild is only a dependency of vite here; find pnpm's copy
	const store = join(root, 'node_modules/.pnpm');
	const dir = readdirSync(store).find((d) => /^esbuild@/.test(d));
	esbuild = await import(pathToFileURL(join(store, dir, 'node_modules/esbuild/lib/main.js')).href);
}
const outDir = resolve(process.argv[2] ?? '/tmp/scenes');
mkdirSync(outDir, { recursive: true });
const dir = mkdtempSync(join(root, 'node_modules', '.wolseong-'));
const out = join(dir, 'dump.mjs');
await esbuild.build({
	stdin: {
		contents: `export * from '$lib/stage/build/moonGround';
export { COURTS, KITCHEN, POND, NAMED_OFFICES, HALLS, GUARDHOUSE, officeHalls } from '$lib/walk/layout';
export { hallGlbId } from '$lib/walk/hallGlb';
export { WOLSEONG_PLAN } from '$lib/stage/data/wolseong-plan';`,
		resolveDir: root,
		loader: 'ts'
	},
	bundle: true,
	format: 'esm',
	platform: 'node',
	alias: { $lib: join(root, 'src/lib') },
	define: { 'import.meta.env': '{}' },
	external: ['three', 'three/*'],
	outfile: out,
	logLevel: 'error'
});
const m = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

const g = m.makeMoonGround();
const grounds = m.palaceGrounds();
const CORE = m.CORE;
const CELL = 2.5;
const nx = Math.round((CORE.maxX - CORE.minX) / CELL) + 1;
const nz = Math.round((CORE.maxZ - CORE.minZ) / CELL) + 1;

const inFlat = (f, x, z) => {
	const c = Math.cos(f.yaw ?? 0);
	const s = Math.sin(f.yaw ?? 0);
	const dx = x - f.x;
	const dz = z - f.z;
	return Math.max(Math.abs(dx * c - dz * s) - f.w / 2, Math.abs(dx * s + dz * c) - f.d / 2);
};
const distPath = (pts, x, z) => {
	let best = Infinity;
	for (let i = 0; i + 1 < pts.length; i++) {
		const [ax, az] = pts[i];
		const [bx, bz] = pts[i + 1];
		const vx = bx - ax;
		const vz = bz - az;
		const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1)));
		best = Math.min(best, Math.hypot(x - ax - vx * t, z - az - vz * t));
	}
	return best;
};

/** What the ground is made of at a post: 0 turf, 1 trodden earth, 2 river gravel, 3 pond and moat mud, 4 grove floor, 5 rampart turf. */
function kind(x, z, y) {
	const dr = m.riverDistance(x, z);
	if (dr < 34 && y < m.RIVER_WATER + 0.9) return 2;
	if (m.wolji.near(x, z, 1) && m.wolji.contains(x, z)) return 3;
	if (m.stoneMoat.near(x, z, 1) && m.stoneMoat.contains(x, z)) return 3;
	if (m.moats.some((r) => r.near(x, z, 1) && r.contains(x, z)) && y < m.MOAT_WATER + 0.3) return 3;
	if (m.crest.near(x, z, 30)) {
		const sd = m.crest.signed(x, z);
		if (sd > -6) {
			for (const f of grounds.flats) if (!f.bare && inFlat(f, x, z) < 1) return 1;
			for (const l of grounds.lanes) if (distPath(l.pts, x, z) < l.w / 2) return 1;
		}
		if (sd > -38 && sd < 16) return 5;
	}
	if (m.gyerim.near(x, z, 2) && m.gyerim.contains(x, z)) return 4;
	if (m.cityAt(x, z) && !m.reserved(x, z, 0) && m.roadAt(x, z)) return 1;
	return 0;
}

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const buf = new Float32Array(nx * nz * 6);
const H = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) {
	const z = CORE.minZ + j * CELL;
	for (let i = 0; i < nx; i++) H[j * nx + i] = g.height(CORE.minX + i * CELL, z);
}
for (let j = 0; j < nz; j++) {
	const z = CORE.minZ + j * CELL;
	for (let i = 0; i < nx; i++) {
		const x = CORE.minX + i * CELL;
		const k = j * nx + i;
		const y = H[k];
		const hx = H[j * nx + Math.min(nx - 1, i + 1)] - H[j * nx + Math.max(0, i - 1)];
		const hz = H[Math.min(nz - 1, j + 1) * nx + i] - H[Math.max(0, j - 1) * nx + i];
		const slope = Math.hypot(hx, hz) / (2 * CELL);
		const [r, gg, b] = hex(g.color(x, z, y, slope));
		buf.set([y, r, gg, b, g.grow(x, z, y, slope), kind(x, z, y)], k * 6);
	}
}
writeFileSync(join(outDir, 'wolseong-grid.bin'), Buffer.from(buf.buffer));

// what the ground is made of again, every half metre, for crisp edges in the baked colour (the
// heights between posts are bilinear on the 2.5 m grid, as the stage's own tile interpolates them)
const FINE = 0.5;
const fx = Math.round((CORE.maxX - CORE.minX) / FINE) + 1;
const fz = Math.round((CORE.maxZ - CORE.minZ) / FINE) + 1;
const hAt = (x, z) => {
	const u = Math.min(nx - 1.001, Math.max(0, (x - CORE.minX) / CELL));
	const v = Math.min(nz - 1.001, Math.max(0, (z - CORE.minZ) / CELL));
	const i = Math.floor(u);
	const j = Math.floor(v);
	const a = u - i;
	const b = v - j;
	return (H[j * nx + i] * (1 - a) + H[j * nx + i + 1] * a) * (1 - b) + (H[(j + 1) * nx + i] * (1 - a) + H[(j + 1) * nx + i + 1] * a) * b;
};
const fine = new Uint8Array(fx * fz);
for (let j = 0; j < fz; j++) {
	const z = CORE.minZ + j * FINE;
	for (let i = 0; i < fx; i++) {
		const x = CORE.minX + i * FINE;
		fine[j * fx + i] = kind(x, z, hAt(x, z));
	}
}
writeFileSync(join(outDir, 'wolseong-kind.bin'), Buffer.from(fine.buffer));

// the meadow that lies over the pond's hollow until it is dug (lidAt before POND_YEAR), on the same posts
const wb = m.wolji.box;
const pad = m.MEADOW_REACH + CELL;
const mi0 = Math.floor((wb.minX - pad - CORE.minX) / CELL);
const mi1 = Math.ceil((wb.maxX + pad - CORE.minX) / CELL);
const mj0 = Math.floor((wb.minZ - pad - CORE.minZ) / CELL);
const mj1 = Math.ceil((wb.maxZ + pad - CORE.minZ) / CELL);
const meadow = [];
for (let j = mj0; j <= mj1; j++) {
	const row = [];
	for (let i = mi0; i <= mi1; i++) {
		const v = m.lidAt(CORE.minX + i * CELL, CORE.minZ + j * CELL, m.POND_YEAR - 1);
		row.push(Number.isFinite(v) ? Math.round(v * 1000) / 1000 : null);
	}
	meadow.push(row);
}

// every palace hall the walk raises, with the glb each one takes; halls that share a glb must share a spec
const halls = [...m.HALLS, ...grounds.offices.flatMap((c, i) => m.officeHalls(c, i)), { name: 'guardhouse', x: null, z: null, yaw: null, spec: m.GUARDHOUSE }].map((h) => ({ ...h, glb: m.hallGlbId(h.name, h.spec) }));
const hallVariants = {};
for (const h of halls) {
	if (!h.glb) continue;
	const prev = hallVariants[h.glb];
	if (prev && JSON.stringify(prev) !== JSON.stringify(h.spec)) throw new Error(`hall glb ${h.glb}: ${h.name} differs from an earlier hall's spec`);
	hallVariants[h.glb] = h.spec;
}

const plan = {
	halls,
	hallVariants,
	meadow: { i0: mi0, j0: mj0, rows: meadow, reach: m.MEADOW_REACH },
	core: CORE,
	cell: CELL,
	nx,
	nz,
	fine: { cell: FINE, nx: fx, nz: fz },
	levels: {
		INNER: m.INNER,
		CREST: m.CREST,
		COURT_Y: m.COURT_Y,
		RIVER_BED: m.RIVER_BED,
		RIVER_WATER: m.RIVER_WATER,
		RIVER_HALF: m.RIVER_HALF,
		MOAT_WATER: m.MOAT_WATER,
		STONE_MOAT_WATER: m.STONE_MOAT_WATER,
		POND_BED: m.POND_BED,
		POND_WATER: m.POND_WATER,
		POND_YEAR: m.POND_YEAR,
		DECK: m.DECK
	},
	crest: m.plan.crest,
	interior: m.plan.interior,
	moats: m.plan.moats,
	stoneMoat: m.plan.stoneMoat,
	wolji: m.plan.wolji.outer,
	islands: m.islands.map((r) => r.pts),
	river: m.river,
	gyerim: m.plan.gyerim,
	donggung: m.plan.donggung,
	cheomseongdae: m.plan.cheomseongdae,
	bridge: m.bridge,
	gates: m.GATES,
	spine: m.spine(),
	flats: grounds.flats,
	lanes: grounds.lanes,
	courts: m.COURTS,
	offices: grounds.offices,
	named: m.NAMED_OFFICES,
	kitchen: m.KITCHEN,
	pond: m.POND,
	yard: grounds.yard,
	yard_drill: m.YARD,
	slots: m.WOLSEONG_PLAN,
	tombs: m.tombs.map((t) => ({ name: t.name, at: t.at, rx: t.rx, rz: t.rz, angle: t.angle, h: t.h }))
};
writeFileSync(join(outDir, 'wolseong-plan.json'), JSON.stringify(plan));
console.log(`wrote ${nx}×${nz} posts and the plan to ${outDir}`);
