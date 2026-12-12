import * as THREE from 'three';
import { fbm, noise, ridged, smoothstep, distanceToPath, rect, type P2, type Bounds } from './geo';
import { at, hall, stoneWall, tents, gateOnWall, wallRuns, Builder } from './kit';
import { bump, type Ground } from './terrain';
import { mountainField, pick, startSite, assemble, scatterTrees, scatterCover, Footprints } from './common';
import { munru, wallBanners, banners, bastions, crag, cloudSea, outwardOf, redKeep, crestRing, hamlet, camp, wallStations } from './fortress';
import { glbLine, wallPieces, chiPieces, glbHouses } from '../glbWall';
import { placeGlb } from '../glbSwap';
import type { BuildOptions, SiteBuild, View } from './types';

/*
 * Ansi (안시성), in the usual identification the Yingchengzi mountain fortress at Haicheng: a
 * horseshoe of ridges round a valley that opens to the east, stone walls along the crests and a
 * gate across the valley mouth. In 645 Taizong's army heaps an earthen mound against the
 * south-east wall for sixty days; the mound slumps onto the wall and the defenders take it.
 * The summit command post, red halls above a sea of cloud, is the chronicle board's.
 *
 * Heewon, 2026-12-09: it had grown too wide and read as the Ming Great Wall. A Goguryeo mountain
 * fortress of Liaodong is a ring of a couple of kilometres: a battered stone face a few metres
 * high, a low parapet, square bastions (치) with no towers on them, and one plain gate. The hills
 * are the Qianshan foothills, cold country: the siege ends in the ninth month because "the Liaodong
 * cold came early, the grass withered and the water froze" (Zizhi Tongjian 198, RECORD), so the
 * stage shows that autumn, the oaks turned and the grass gone straw.
 */

const PLAIN = 10;
const R = 330;
const WALL_H = 5.5;
const SUMMIT = { x: -R + 10, z: -24, w: 62, d: 44 };
/** Where the Tang mound meets the wall: the bearing from the valley centre, south-east. */
const MOUND_BEARING = 0.82;

/**
 * The valley the Tang came up: from the plain far to the east-south-east, narrowing to the gate.
 * The Qianshan foothills close in on every other side.
 */
const APPROACH: P2[] = [
	[R + 60, 60],
	[1000, 420],
	[1700, 900],
	[3200, 1500],
	[6500, 2600]
];

/** 1 on the approach valley floor, 0 in the hills; the valley widens toward the plain. */
function approach(x: number, z: number): number {
	const d = distanceToPath(APPROACH, x, z);
	const w = 260 + Math.max(0, x - R) * 0.22;
	return 1 - smoothstep(w * 0.55, w, d);
}

const range = mountainField(
	[
		{ x: -1700, z: -1300, rx: 1500, rz: 1300, h: 300, seed: 1.5 },
		{ x: -1800, z: 1300, rx: 1500, rz: 1300, h: 270, seed: 2.7 },
		{ x: 300, z: -1900, rx: 1900, rz: 1100, h: 330, seed: 3.2 },
		{ x: 900, z: 1900, rx: 1500, rz: 900, h: 260, seed: 3.9 },
		{ x: 2400, z: -300, rx: 1300, rz: 1100, h: 280, seed: 4.1 },
		{ x: -4400, z: 0, rx: 2600, rz: 3400, h: 760, seed: 4.6 },
		{ x: -2600, z: -4200, rx: 2400, rz: 2000, h: 700, seed: 5.1 },
		{ x: 2600, z: 3600, rx: 2600, rz: 1300, h: 360, seed: 5.8 }
	],
	{ scale: 900, horizon: { x: 300, z: 300, r: 2600, h: 520 }, seed: 6.45 }
);

/** The hills around the horseshoe, opened along the approach valley. */
function mountains(x: number, z: number): number {
	const near = smoothstep(R + 100, R + 440, Math.hypot(x - 30, z));
	return range(x, z) * near * (1 - approach(x, z) * 0.92);
}

function ridges(x: number, z: number): number {
	const r = Math.hypot(x, z);
	const th = Math.atan2(z, x);
	const east = Math.cos(th);
	const crestH = 165 + 34 * noise(th * 2.2 + 3, 0.7) - 116 * smoothstep(0.72, 0.97, east) + 40 * Math.max(0, -east) ** 2;
	const w = r < R ? 135 : 220;
	const ridge = crestH * Math.exp(-(((r - R) / w) ** 2));
	const floor = bump(x, z, 60, 0, 400, 300) * 22;
	const summit = crag(x, z, SUMMIT.x, SUMMIT.z, 160, 140, 55, 2.2, 0.8);
	// granite breaks through on the crests: rougher than a lowland hill
	const rough = 0.84 + 0.3 * ridged(x / 130, z / 130, 4);
	return (Math.max(ridge, floor) + summit) * rough;
}

/** The summit is cut level at the lowest point of its rectangle. */
const SUMMIT_Y = (() => {
	let lo = Infinity;
	for (let i = 0; i <= 8; i++) for (let j = 0; j <= 6; j++) lo = Math.min(lo, ridges(SUMMIT.x - SUMMIT.w / 2 + (SUMMIT.w * i) / 8, SUMMIT.z - SUMMIT.d / 2 + (SUMMIT.d * j) / 6));
	return lo - 1;
})();

function outsideSummit(x: number, z: number): number {
	const dx = Math.abs(x - SUMMIT.x) - SUMMIT.w / 2;
	const dz = Math.abs(z - SUMMIT.z) - SUMMIT.d / 2;
	return Math.hypot(Math.max(dx, 0), Math.max(dz, 0));
}

function hills(x: number, z: number): number {
	const h = ridges(x, z);
	return outsideSummit(x, z) < 40 ? Math.min(h, SUMMIT_Y) : h;
}

const CREST = crestRing(hills, 30, 0, 120, R - 160, R + 120);

/** The Tang mound: a ramp of rammed earth from the plain up to the wall top. */
const MOUND = (() => {
	const dx = Math.cos(MOUND_BEARING);
	const dz = Math.sin(MOUND_BEARING);
	const wall = CREST.reduce((best, p) => (p[0] * dx + p[1] * dz > best[0] * dx + best[1] * dz ? p : best), CREST[0]);
	const top = hills(wall[0], wall[1]) + WALL_H - 1;
	return { x: wall[0] + dx * 120, z: wall[1] + dz * 120, dx, dz, top, wall };
})();

function mound(x: number, z: number): number {
	const lx = x - MOUND.x;
	const lz = z - MOUND.z;
	const along = lx * MOUND.dx + lz * MOUND.dz;
	const across = -lx * MOUND.dz + lz * MOUND.dx;
	const f = bump(along, across, 0, 0, 110, 55);
	return f > 0 ? Math.min(1, f * 1.7) * (MOUND.top - PLAIN) * (1 - smoothstep(-40, 130, along) * 0.75) : 0;
}

/** The Tang camp: on the approach valley floor, beyond bowshot of the gate. */
const CAMP = { x: 1150, z: 560, w: 380, d: 230, rot: Math.atan2(480, 700) };

function inCamp(x: number, z: number, pad = 20): boolean {
	const dx = x - CAMP.x;
	const dz = z - CAMP.z;
	const u = dx * Math.cos(CAMP.rot) + dz * Math.sin(CAMP.rot);
	const v = -dx * Math.sin(CAMP.rot) + dz * Math.cos(CAMP.rot);
	return Math.abs(u) < CAMP.w / 2 + pad && Math.abs(v) < CAMP.d / 2 + pad;
}

function makeGround(): Ground {
	const height = (x: number, z: number) => PLAIN + fbm(x / 400, z / 400) * 2 + mountains(x, z) + Math.max(hills(x, z), mound(x, z));
	const color = (x: number, z: number, y: number, slope: number): string => {
		const n = noise(x / 90, z / 90);
		/* the ninth month of 645: the grass withered, oak leaves gone rust and brown, frost on the high ground */
		if (outsideSummit(x, z) < 1) return n > 0 ? '#b5ad9a' : '#aaa391';
		if (mound(x, z) > Math.max(1, hills(x, z))) return n > 0 ? '#a88d68' : '#9c825f';
		if (slope > 0.62) return pick(['#8a8781', '#97938b', '#7c7a75'], (n + 1) / 2);
		if (slope > 0.45) return n > 0 ? '#8b7a5c' : '#7f7056';
		if (inCamp(x, z, 0)) return n > 0 ? '#a99a74' : '#9f906b';
		const rise = hills(x, z) + mountains(x, z);
		if (y > PLAIN + 420) return pick(['#c9cbcc', '#b9bcbd', '#a9a8a2'], (n + 1) / 2);
		if (rise > 160) return pick(['#7d6a4c', '#86704e', '#6f5f46'], (n + 1) / 2);
		if (rise > 20) return pick(['#8a6a3e', '#94723f', '#7c6038', '#6e6a44'], (n + 1) / 2);
		return y < PLAIN + 3 ? (n > 0 ? '#b3a678' : '#aa9d70') : n > 0 ? '#a89a68' : '#9e9060';
	};
	const cover = (x: number, z: number, y: number, slope: number): number => {
		if (outsideSummit(x, z) < 10 || slope > 0.55 || mound(x, z) > 1 || inCamp(x, z)) return 0;
		const rise = hills(x, z) + mountains(x, z);
		// the woods thin out toward the bare crests of the higher ranges
		return smoothstep(20, 80, rise) * (1 - smoothstep(PLAIN + 260, PLAIN + 420, y) * 0.7) * (1 - slope);
	};
	return { height, color, cover };
}

const NEAR: Bounds = { minX: -1200, maxX: 1900, minZ: -1100, maxZ: 1900 };

export function buildAnsi(_opts: BuildOptions): SiteBuild {
	const g = makeGround();
	const s = startSite('ansi', g, { near: NEAR, cell: 6, far: 22000, farCell: 100, center: [300, 300], seed: 645 });
	const { p, root, b, forest, town, cover, labels, rand } = s;

	// the crest wall, open where the summit citadel and the valley gate take over
	const east = CREST.reduce((best, pt) => (pt[0] > best[0] ? pt : best), CREST[0]);
	const out = outwardOf(CREST);
	const summitC: P2 = [SUMMIT.x, SUMMIT.z];
	const nearSummit = (x: number, z: number) => outsideSummit(x, z) < 26;
	const nearGate = (x: number, z: number) => Math.hypot(x - east[0], z - east[1]) < 20;
	// the walls and their bastions are built apart: far off they are this code, up close Blender's 12 m
	// wall piece and square bastion (scripts/blender/goguryeo-wall.py), laid along the same line
	const walls = new Builder();
	walls.ground = b.ground;
	const crestGaps = [{ at: summitC, half: 46 }, { at: east, half: 9 }];
	stoneWall(walls, CREST, g.height, { h: WALL_H, t: 3.5, closed: true, outward: out, gaps: crestGaps, step: 4 });
	// square bastions (치) at long intervals and no towers on them: a Goguryeo wall, not a Ming one
	const chiLine = { h: WALL_H, closed: true, outward: out, size: 6, t: 3.5, skip: (x: number, z: number) => nearSummit(x, z) || nearGate(x, z) || Math.hypot(x - MOUND.wall[0], z - MOUND.wall[1]) < 30 };
	bastions(walls, CREST, g.height, 120, chiLine);
	wallBanners(b, CREST, g.height, 'wallRed', 70, { h: WALL_H, closed: true, outward: out, skip: (x, z) => nearSummit(x, z) || nearGate(x, z) });

	// the valley gate, across the mouth of the horseshoe
	const gRot = gateOnWall(CREST, east, { closed: true, outward: out }).rot;
	const gy = g.height(east[0], east[1]) - 0.5;
	const gate = munru(b, at(east[0], gy, east[1], gRot), { block: { w: 16, d: 8, h: WALL_H + 1, arch: 4 }, storeys: 1, red: true, bays: [3.2, 4, 3.2], depth: [3, 3], colH: 3.4 });
	labels.push({ id: 'gate', en: 'Valley gate', ko: '성문', at: [east[0], gy + gate.ridge + 6, east[1]], status: 'placed', note: 'Where the valley opens east; the gate form is the boards’ red munru' });

	// the summit citadel of the board
	const ring = rect(SUMMIT.x, SUMMIT.z, SUMMIT.w, SUMMIT.d);
	const rOut = outwardOf(ring);
	const ringGaps = [{ at: [SUMMIT.x + SUMMIT.w / 2, SUMMIT.z] as P2, half: 5 }];
	stoneWall(walls, ring, g.height, { h: WALL_H - 1, t: 3, closed: true, outward: rOut, gaps: ringGaps, step: 3 });
	bastions(walls, ring, g.height, 40, { h: WALL_H - 1, closed: true, outward: rOut, size: 5, t: 3 });
	{
		const lowY = (WALL_H - 1) / WALL_H;
		root.add(
			glbLine(walls.build(p), [
				{
					path: '/models/stages/goguryeo-wall.glb',
					at: [
						...wallPieces(wallRuns(CREST, { closed: true, step: 4, gaps: crestGaps }), g.height, { outward: out }),
						...wallPieces(wallRuns(ring, { closed: true, step: 3, gaps: ringGaps }), g.height, { outward: rOut, scaleY: lowY, scaleZ: 3 / 3.5 })
					]
				},
				{
					path: '/models/stages/goguryeo-wall-chi.glb',
					at: [...chiPieces(wallStations(CREST, 120, chiLine), g.height), ...chiPieces(wallStations(ring, 40, { h: WALL_H - 1, closed: true, outward: rOut }), g.height, { scaleXZ: 5 / 6, scaleY: lowY })]
				}
			])
		);
	}
	const keep = redKeep(b, SUMMIT.x, SUMMIT_Y, SUMMIT.z - 6, [
		[-22, -2, Math.PI / 2],
		[22, -3, -Math.PI / 2]
	]);
	banners(b, [[SUMMIT.x + 14, SUMMIT_Y, SUMMIT.z + 16]], 'wallRed', 10);
	labels.push({ id: 'command', en: 'Summit command post', ko: '장대', at: [SUMMIT.x, SUMMIT_Y + keep + 8, SUMMIT.z - 6], status: 'fictional', note: 'The board’s red halls; a lookout platform on the high point is likely, these halls are invented' });
	labels.push({ id: 'wall', en: 'Ridge wall', ko: '성벽', at: [CREST[30][0], g.height(CREST[30][0], CREST[30][1]) + 24, CREST[30][1]], status: 'excavated', note: 'Stone walls along the crests of a horseshoe of hills (Yingchengzi, Haicheng)' });

	// the Tang mound and the camp on the plain
	labels.push({ id: 'mound', en: 'Tang earthen mound', ko: '당군 토산', at: [MOUND.x, MOUND.top + 14, MOUND.z], status: 'recorded', note: 'Sixty days of rammed earth; it slumped onto the wall and Ansi took it' });
	root.add(tents(p, camp(b, g, rand, { ...CAMP, cloth: 'vermilion' })));
	labels.push({ id: 'camp', en: 'Tang camp', ko: '당군 진영', at: [CAMP.x, g.height(CAMP.x, CAMP.z) + 30, CAMP.z], status: 'placed', note: 'The histories put Taizong’s host under the walls for some three months; the camp layout is ours' });

	// the town inside the valley, its granaries, and the forest on the slopes
	const inValley = (x: number, z: number) => Math.hypot(x - 50, z) < R - 140 && hills(x, z) < 50;
	// the hamlet's wells (scripts/blender/goguryeo-well.py, after Anak Tomb No. 3), each on an open square kept clear of the yards
	const taken = new Footprints();
	for (const [wx, wz] of [[50, 15], [-10, 70], [110, -40]] as P2[]) {
		if (!inValley(wx, wz)) continue;
		taken.add(wx, wz, 10, 10);
		placeGlb(root, '/models/stages/goguryeo-well.glb', wx, g.height(wx, wz), wz, { yaw: wx * 0.07 });
	}
	hamlet(town, forest, g, rand, { x: 50, z: 15, r: 130, n: 55, thatch: 0.55, ok: inValley, taken });
	// up close the thatched houses and the storehouses on posts are Blender's (scripts/blender/goguryeo-house.py,
	// goguryeo-bugyeong.py); the town's own blocks stand in for them far off
	root.add(
		glbHouses(
			town.takeOut(['thatch', 'store']),
			{
				thatch: { path: '/models/stages/goguryeo-house.glb', scale: (w, _h, d) => new THREE.Vector3(w / 7.6, d / 4.4, d / 4.4) },
				store: { path: '/models/stages/goguryeo-bugyeong.glb', scale: (w) => new THREE.Vector3(w / 3.6, w / 3.6, w / 3.6) }
			},
			(t) => t.build(p)
		)
	);
	for (let k = 0; k < 4; k++) {
		const x = -90 + k * 20;
		const z = -100;
		hall(b, at(x, g.height(x, z), z), { bays: [3, 3, 3, 3], depth: [2.8, 2.8], colH: 2.6, base: 0.5, posts: 1.4, front: 'wall', roof: { kind: 'hip', h: 2.6 } });
	}
	const offWall = (x: number, z: number) => distanceToPath(CREST, x, z, true) > 14 && outsideSummit(x, z) > 18;
	scatterTrees(forest, g, NEAR, 12000, rand, (x, z) => offWall(x, z) && hills(x, z) + mountains(x, z) > 24 && mound(x, z) < 1 && !inCamp(x, z) && !nearGate(x, z), (r) => (r > 0.42 ? 'pine' : 'maple'), [7, 13]);
	for (let k = 0; k < 14000; k++) {
		const x = -R - 160 + rand() * (2 * R + 400);
		const z = -R - 160 + rand() * (2 * R + 320);
		if (!offWall(x, z)) continue;
		const y = g.height(x, z);
		const steep = Math.abs(g.height(x + 2, z) - y) + Math.abs(g.height(x, z + 2) - y);
		if (steep > 2) cover.add('rock', x, y - 0.3, z, 1.4 + rand() * 2.6);
		else if (hills(x, z) > 20 && rand() > 0.4) cover.add('shrub', x, y - 0.1, z, 0.8 + rand() * 0.8);
	}
	scatterCover(cover, g, { minX: -300, maxX: 420, minZ: -320, maxZ: 320 }, 14000, rand, inValley, 1);

	// the sea of cloud in the valleys of the range, open over the approach and the camp
	root.add(cloudSea(p, rand, { cx: 0, cz: 0, r0: R + 380, r1: 9000, y: PLAIN + 70, height: g.height, puffs: 90, open: (x, z) => approach(x, z) }));

	const sx = SUMMIT.x;
	const views: View[] = [
		{ id: 'board', en: 'Board view', ko: '그림 시점', pos: [sx + 120, SUMMIT_Y + 34, SUMMIT.z + 520], target: [sx, SUMMIT_Y + 4, SUMMIT.z], fov: 38 },
		{ id: 'summit', en: 'The summit', ko: '장대', pos: [sx + 70, SUMMIT_Y + 22, SUMMIT.z + 60], target: [sx, SUMMIT_Y + 6, SUMMIT.z - 6], fov: 48 },
		{ id: 'mound', en: 'The mound', ko: '토산', pos: [MOUND.x + MOUND.dz * 260 + MOUND.dx * 120, MOUND.top + 30, MOUND.z - MOUND.dx * 260 + MOUND.dz * 120], target: [MOUND.wall[0], MOUND.top, MOUND.wall[1]], fov: 44 },
		{ id: 'camp', en: 'From the Tang camp', ko: '당군 진영에서', pos: [CAMP.x + 260, g.height(CAMP.x + 260, CAMP.z + 200) + 60, CAMP.z + 200], target: [300, 60, 180], fov: 42 },
		{ id: 'gate', en: 'Valley gate', ko: '성문', pos: [east[0] + 120, g.height(east[0] + 120, east[1] + 20) + 6, east[1] + 20], target: [east[0], gy + 8, east[1]], fov: 44 },
		{ id: 'plan', en: 'Plan', ko: '평면', pos: [200, 2000, 500], target: [200, 0, 200], fov: 40 }
	];

	return assemble({
		...s,
		mist: {
			height: g.height,
			box: { minX: -4000, maxX: 4500, minZ: -4000, maxZ: 4500 },
			layers: [
				{ y: PLAIN + 3, opacity: 0.22 },
				{ y: PLAIN + 40, opacity: 0.12 }
			]
		},
		views,
		center: [160, 200],
		radius: 900,
		/* a cold, clear Liaodong autumn: a bluer haze and a sun with little warmth in it */
		haze: '#c9d3de',
		air: { clear: 0.25, bounce: '#9a8a68' }
	});
}
