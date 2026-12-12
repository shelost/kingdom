/**
 * Sabi's ground and plan as the stage builds them, for `scripts/blender/sabi-ground.py`.
 *   node scripts/blender/dump-sabi.mjs <outdir>
 * Writes <outdir>/sabi-plan.json and <outdir>/sabi-grid.bin (Float32: height, r, g, b, kind per post,
 * row by row from minZ, x fastest) and <outdir>/sabi-kind.bin (Uint8 kind on a finer grid).
 * `src/lib/stage/build/sabi.ts` keeps its ground to itself, so the bundle adds an export line to it as it
 * loads (nothing under src/ is changed).
 */
import { writeFileSync, mkdtempSync, rmSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = resolve(new URL('../..', import.meta.url).pathname);
let esbuild;
try {
	esbuild = await import('esbuild');
} catch {
	const store = join(root, 'node_modules/.pnpm');
	const dir = readdirSync(store).find((d) => /^esbuild@/.test(d));
	esbuild = await import(pathToFileURL(join(store, dir, 'node_modules/esbuild/lib/main.js')).href);
}
const outDir = resolve(process.argv[2] ?? '/tmp/scenes');
mkdirSync(outDir, { recursive: true });
const dir = mkdtempSync(join(root, 'node_modules', '.sabi-'));
const out = join(dir, 'dump.mjs');
const SABI = join(root, 'src/lib/stage/build/sabi.ts');
const EXPOSE =
	'\nexport { makeGround as __makeGround, NEAR as __NEAR, RIVER as __RIVER, RIVER_HALF as __RIVER_HALF, NASEONG as __NASEONG, PALACE as __PALACE, FRONT as __FRONT, FORECOURT as __FORECOURT, JEONGNIM as __JEONGNIM, GUNGNAM as __GUNGNAM, gungnamOutline as __gungnamOutline, gungnamIsland as __gungnamIsland, PLAIN as __PLAIN, WATER as __WATER, BED as __BED, cityAt as __cityAt, reserved as __reserved, riverDistance as __riverDistance, terrace as __terrace, buso as __buso, naseongHills as __naseongHills, mountains as __mountains };\n';
await esbuild.build({
	stdin: { contents: `export * from '$lib/stage/build/sabi';`, resolveDir: root, loader: 'ts' },
	bundle: true,
	format: 'esm',
	platform: 'node',
	alias: { $lib: join(root, 'src/lib') },
	external: ['three', 'three/*'],
	outfile: out,
	logLevel: 'error',
	plugins: [
		{
			name: 'expose-sabi',
			setup(b) {
				b.onLoad({ filter: /stage[\\/]build[\\/]sabi\.ts$/ }, () => ({ contents: readFileSync(SABI, 'utf8') + EXPOSE, loader: 'ts' }));
			}
		}
	]
});
const m = await import(pathToFileURL(out).href);
rmSync(dir, { recursive: true, force: true });

const g = m.__makeGround();
const NEAR = m.__NEAR;
const CELL = 3.5;
const nx = Math.round((NEAR.maxX - NEAR.minX) / CELL) + 1;
const nz = Math.round((NEAR.maxZ - NEAR.minZ) / CELL) + 1;
const P = m.__PALACE;
const FC = m.__FORECOURT;
const PLAIN = m.__PLAIN;
const RIVER_HALF = m.__RIVER_HALF;
const hillAt = (x, z) => m.__mountains(x, z) + m.__buso(x, z) + m.__naseongHills(x, z);
const inside = (pts, x, z) => {
	let c = false;
	for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
		const [xi, zi] = pts[i];
		const [xj, zj] = pts[j];
		if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
	}
	return c;
};

/**
 * What the ground is made of at a post: 0 turf, 1 trodden earth (roads, yards), 2 river sand and gravel,
 * 3 pond mud, 4 wooded hill floor, 5 rock, 6 palace terrace (beaten earth and sand), 7 fields.
 */
function kind(x, z, y, slope) {
	const dr = m.__riverDistance(x, z);
	if (dr < RIVER_HALF + 20 && y < PLAIN - 1) return 2;
	if (inside(m.__gungnamOutline, x, z) && !inside(m.__gungnamIsland, x, z)) return 3;
	const hill = hillAt(x, z);
	if (hill > 6) return slope > 0.55 ? 5 : 4;
	if (Math.abs(x - P.x) < P.w / 2 + 10 && Math.abs(z - P.z) < P.d / 2 + 10) return 6;
	if (Math.abs(x) < 7 && z > m.__FRONT && z < 1300) return 1;
	if (x > FC.minX && x < FC.maxX && z > FC.minZ && z < FC.maxZ) return 0;
	if (m.__cityAt(x, z)) return 0;
	if (slope < 0.06) return 7;
	return 0;
}

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16) / 255);
const H = new Float32Array(nx * nz);
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = g.height(NEAR.minX + i * CELL, NEAR.minZ + j * CELL);
const slopeAt = (i, j) => {
	const hx = H[j * nx + Math.min(nx - 1, i + 1)] - H[j * nx + Math.max(0, i - 1)];
	const hz = H[Math.min(nz - 1, j + 1) * nx + i] - H[Math.max(0, j - 1) * nx + i];
	return Math.hypot(hx, hz) / (2 * CELL);
};
const buf = new Float32Array(nx * nz * 5);
for (let j = 0; j < nz; j++) {
	for (let i = 0; i < nx; i++) {
		const x = NEAR.minX + i * CELL;
		const z = NEAR.minZ + j * CELL;
		const k = j * nx + i;
		const s = slopeAt(i, j);
		const [r, gg, b] = hex(g.color(x, z, H[k], s));
		buf.set([H[k], r, gg, b, kind(x, z, H[k], s)], k * 5);
	}
}
writeFileSync(join(outDir, 'sabi-grid.bin'), Buffer.from(buf.buffer));

// kinds every metre for crisp edges in the baked picture
const FINE = 1.0;
const fx = Math.round((NEAR.maxX - NEAR.minX) / FINE) + 1;
const fz = Math.round((NEAR.maxZ - NEAR.minZ) / FINE) + 1;
const fine = new Uint8Array(fx * fz);
for (let j = 0; j < fz; j++) {
	const z = NEAR.minZ + j * FINE;
	const v = Math.min(nz - 1.001, (z - NEAR.minZ) / CELL);
	const jj = Math.floor(v);
	for (let i = 0; i < fx; i++) {
		const x = NEAR.minX + i * FINE;
		const u = Math.min(nx - 1.001, (x - NEAR.minX) / CELL);
		const ii = Math.floor(u);
		const a = u - ii;
		const b = v - jj;
		const y = (H[jj * nx + ii] * (1 - a) + H[jj * nx + ii + 1] * a) * (1 - b) + (H[(jj + 1) * nx + ii] * (1 - a) + H[(jj + 1) * nx + ii + 1] * a) * b;
		fine[j * fx + i] = kind(x, z, y, slopeAt(ii, jj));
	}
}
writeFileSync(join(outDir, 'sabi-kind.bin'), Buffer.from(fine.buffer));

writeFileSync(
	join(outDir, 'sabi-plan.json'),
	JSON.stringify({
		near: NEAR,
		cell: CELL,
		nx,
		nz,
		fine: { cell: FINE, nx: fx, nz: fz },
		levels: { PLAIN, WATER: m.__WATER, BED: m.__BED, RIVER_HALF },
		river: m.__RIVER,
		naseong: m.__NASEONG,
		palace: P,
		front: m.__FRONT,
		forecourt: FC,
		jeongnim: m.__JEONGNIM,
		gungnam: m.__GUNGNAM,
		gungnamOutline: m.__gungnamOutline,
		gungnamIsland: m.__gungnamIsland,
		terraces: [-60, -110].map((z) => ({ z, top: m.__terrace(z - 1) })),
		terraceFront: m.__terrace(m.__FRONT)
	})
);
console.log(`wrote ${nx}×${nz} posts, ${fx}×${fz} kinds and the plan to ${outDir}`);
