import { fbm, noise, ridged, smoothstep, distanceToPath, chaikin, resample, frames, type P2 } from '$lib/stage/build/geo';
import { bump } from '$lib/stage/build/terrain';
import { mountainField } from '$lib/stage/build/common';
import { crag, crestRing, outwardOf } from '$lib/stage/build/fortress';
import type { Front, Layout, PostSpot } from './rules';

/**
 * Where the siege stands: the stage's own Ansi (`src/lib/stage/build/ansi.ts`), read again from the
 * numbers it was raised from. The stage keeps its terrain private, so the few functions the wall
 * stands on are copied here unchanged: the wall walk is 7 m over the land at each point of the crest
 * line, and a post must stand on that walk, not on the coarser ground the game samples for feet.
 * If the stage moves its wall, this file must follow (the test checks the gate and the mound).
 */

/* ------------------------------------------------------------------ the land, copied from the stage */

const PLAIN = 10;
const R = 470;
export const WALL_H = 7;
const SUMMIT = { x: -R + 10, z: -30, w: 96, d: 68 };
const MOUND_BEARING = 0.82;
const APPROACH: P2[] = [
	[R + 60, 60],
	[1000, 420],
	[1700, 900],
	[3200, 1500],
	[6500, 2600]
];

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
		{ x: -4400, z: 0, rx: 2600, rz: 3400, h: 520, seed: 4.6 },
		{ x: 2600, z: 3600, rx: 2600, rz: 1300, h: 360, seed: 5.8 }
	],
	{ scale: 900, horizon: { x: 300, z: 300, r: 2600, h: 420 }, seed: 6.45 }
);

function mountains(x: number, z: number): number {
	const near = smoothstep(R + 120, R + 520, Math.hypot(x - 30, z));
	return range(x, z) * near * (1 - approach(x, z) * 0.92);
}

function ridges(x: number, z: number): number {
	const r = Math.hypot(x, z);
	const th = Math.atan2(z, x);
	const east = Math.cos(th);
	const crestH = 150 + 30 * noise(th * 2.2 + 3, 0.7) - 104 * smoothstep(0.72, 0.97, east) + 34 * Math.max(0, -east) ** 2;
	const w = r < R ? 190 : 300;
	const ridge = crestH * Math.exp(-(((r - R) / w) ** 2));
	const floor = bump(x, z, 80, 0, 560, 430) * 26;
	const summit = crag(x, z, SUMMIT.x, SUMMIT.z, 230, 200, 60, 2.2, 0.8);
	const rough = 0.82 + 0.36 * ridged(x / 150, z / 150, 4);
	return (Math.max(ridge, floor) + summit) * rough;
}

const SUMMIT_Y = (() => {
	let lo = Infinity;
	for (let i = 0; i <= 8; i++)
		for (let j = 0; j <= 6; j++) lo = Math.min(lo, ridges(SUMMIT.x - SUMMIT.w / 2 + (SUMMIT.w * i) / 8, SUMMIT.z - SUMMIT.d / 2 + (SUMMIT.d * j) / 6));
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

const CREST = crestRing(hills, 30, 0, 120, R - 220, R + 160);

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
	const f = bump(along, across, 0, 0, 135, 70);
	return f > 0 ? Math.min(1, f * 1.7) * (MOUND.top - PLAIN) * (1 - smoothstep(-40, 130, along) * 0.75) : 0;
}

/** The land as the stage raised it (the drawn ground is a 6 m sampling of this). */
export function landHeight(x: number, z: number): number {
	return PLAIN + fbm(x / 400, z / 400) * 2 + mountains(x, z) + Math.max(hills(x, z), mound(x, z));
}

/* ------------------------------------------------------------------ the siege laid on it */

export type Sample = { x: number; z: number; nx: number; nz: number; top: number };
export type Spot = PostSpot & { y: number; nx: number; nz: number; bastion: boolean };
export type Shot = { x: number; y: number; z: number; yaw: number; pitch: number; dist: number };
export type PlaceId = 'gate' | 'east' | 'mound' | 'camp' | 'summit' | 'whole';

export type Place = {
	layout: Layout;
	spots: Spot[];
	/** The gate: its centre on the wall line, the way out, and the land under it. */
	gate: { x: number; z: number; nx: number; nz: number; y: number };
	/** The mound's axis (out from the wall corner), the corner, and where Tang's road up it ends. */
	mound: { x: number; z: number; dx: number; dz: number; wall: P2; trench: P2 };
	/** The east wall's middle, on the wall line. */
	east: Sample;
	camp: P2;
	summit: { x: number; y: number; z: number };
	views: Record<PlaceId, Shot>;
	/** Where each road begins, for the banners. */
	musters: Record<Front, P2>;
};

const near = (pts: Sample[], x: number, z: number) => {
	let k = 0;
	let best = Infinity;
	pts.forEach((p, i) => {
		const d = (p.x - x) ** 2 + (p.z - z) ** 2;
		if (d < best) {
			best = d;
			k = i;
		}
	});
	return k;
};

let made: Place | null = null;

/** The siege's ground plan, worked out once. */
export function ansiPlace(): Place {
	if (made) return made;
	const out = outwardOf(CREST);
	const line = resample(chaikin(CREST, 1, true), 4, true);
	const fr = frames(line, true);
	const wall: Sample[] = line.map(([x, z], i) => ({ x, z, nx: fr[i].n[0] * out, nz: fr[i].n[1] * out, top: landHeight(x, z) + WALL_H }));
	const N = wall.length;
	const at = (i: number) => wall[((i % N) + N) % N];

	// the gate stands on the crest point farthest east, as the stage puts it
	const eastPt = CREST.reduce((best, pt) => (pt[0] > best[0] ? pt : best), CREST[0]);
	const gi = near(wall, eastPt[0], eastPt[1]);
	const gs = wall[gi];
	const gate = { x: eastPt[0], z: eastPt[1], nx: gs.nx, nz: gs.nz, y: landHeight(eastPt[0], eastPt[1]) };

	// the bastions, as the stage spaces them, and which carry a lookout roof
	const nearSummit = (x: number, z: number) => outsideSummit(x, z) < 26;
	const nearGate = (x: number, z: number) => Math.hypot(x - eastPt[0], z - eastPt[1]) < 26;
	const st = resample(chaikin(CREST, 1, true), 64, true);
	const sfr = frames(st, true);
	const towers = st
		.map(([x, z], i) => ({ x, z, nx: sfr[i].n[0] * out, nz: sfr[i].n[1] * out }))
		.filter((s) => !(nearSummit(s.x, s.z) || nearGate(s.x, s.z) || Math.hypot(s.x - MOUND.wall[0], s.z - MOUND.wall[1]) < 30))
		.map((s, k) => ({ ...s, lookout: k % 3 === 0 }));

	const spots: Spot[] = [];
	const post = (front: Front, i: number) => {
		const s = at(i);
		const tower = towers.find((t) => !t.lookout && Math.hypot(t.x - s.x, t.z - s.z) < 10);
		if (tower) {
			spots.push({ front, x: tower.x + tower.nx * 5.2, z: tower.z + tower.nz * 5.2, y: landHeight(tower.x, tower.z) + WALL_H, nx: tower.nx, nz: tower.nz, bastion: true });
			return;
		}
		spots.push({ front, x: s.x + s.nx * 0.5, z: s.z + s.nz * 0.5, y: s.top, nx: s.nx, nz: s.nz, bastion: false });
	};

	// the gate: two posts on the wall north of it, three south, all within bowshot of the gate's face
	for (const k of [-4, -8, 4, 8, 11]) post('gate', gi + k);
	// the east wall, where the valley comes up nearest
	const ei = near(wall, 457, 93);
	const east = wall[ei];
	for (const k of [-12, -6, 0, 6, 12]) post('east', ei + k);
	// the south-east corner, over the mound
	const mi = near(wall, MOUND.wall[0], MOUND.wall[1]);
	for (const k of [-7, -3, 3, 7]) post('mound', mi + k);

	// the mound: its axis runs out from the corner; Tang's road climbs it to the defenders' trench
	const M = (along: number, across = 0): P2 => [MOUND.x + MOUND.dx * along - MOUND.dz * across, MOUND.z + MOUND.dz * along + MOUND.dx * across];
	const trench = M(-75);
	const high = M(-90);
	spots.push({ front: 'mound', x: high[0], z: high[1], y: landHeight(high[0], high[1]), nx: MOUND.dx, nz: MOUND.dz, bastion: false, high: true, opens: 6, free: 'archer' });

	// the roads, from where each column forms up to the foot of its stretch
	const tx = -gate.nz;
	const tz = gate.nx;
	const door: P2 = [gate.x + gate.nx * 10, gate.z + gate.nz * 10];
	const gateSlots: P2[] = [];
	for (let k = -5; k <= 5; k++) gateSlots.push([gate.x + gate.nx * 8 + tx * k * 2.1, gate.z + gate.nz * 8 + tz * k * 2.1]);
	const eastFoot: P2 = [east.x + east.nx * 5, east.z + east.nz * 5];
	const eastSlots: P2[] = [];
	for (let k = -10; k <= 10; k++) {
		const s = at(ei + k);
		eastSlots.push([s.x + s.nx * 4.6, s.z + s.nz * 4.6]);
	}
	const moundSlots: P2[] = [];
	for (let k = -5; k <= 5; k++) moundSlots.push(M(-73, k * 3));

	const layout: Layout = {
		posts: spots,
		roads: {
			gate: { pts: [[718, -78], [650, -108], [584, -146], door], slots: gateSlots, engine: door },
			east: { pts: [[642, 152], [590, 120], [484, 96], eastFoot], slots: eastSlots, engine: [east.x + east.nx * 6.5, east.z + east.nz * 6.5] },
			mound: { pts: [M(110, 4), M(40, -3), trench], slots: moundSlots, engine: trench }
		}
	};

	// the places the camera jumps to: each front seen from behind its wall, looking out down the road
	const from = (fx: number, fz: number, ox: number, oz: number, pitch: number, dist: number, lift = 0): Shot => {
		const l = Math.hypot(ox, oz) || 1;
		return { x: fx, y: landHeight(fx, fz) + lift, z: fz, yaw: Math.atan2(-ox / l, -oz / l), pitch, dist };
	};
	const roadOut = (f: Front) => {
		const p = layout.roads[f].pts;
		const a = p[p.length - 1];
		const b = p[p.length - 3] ?? p[0];
		return [b[0] - a[0], b[1] - a[1], a[0], a[1]] as const;
	};
	const [gox, goz, gax, gaz] = roadOut('gate');
	const [eox, eoz, eax, eaz] = roadOut('east');
	const [mox, moz, max, maz] = roadOut('mound');
	const camp: P2 = [1350, 660];
	const views: Record<PlaceId, Shot> = {
		gate: from(gax + gox * 0.25, gaz + goz * 0.25, gox, goz, 0.5, 150),
		east: from(eax + eox * 0.2, eaz + eoz * 0.2, eox, eoz, 0.5, 160),
		mound: from(max + mox * 0.25, maz + moz * 0.25, mox, moz, 0.45, 170),
		camp: from(camp[0], camp[1], -0.82, -0.57, 0.3, 560),
		summit: from(SUMMIT.x + 30, SUMMIT.z, 1, 0.1, 0.3, 140, 8),
		whole: from(330, 110, 0.75, 0.25, 0.72, 1300)
	};

	made = {
		layout,
		spots,
		gate,
		mound: { x: MOUND.x, z: MOUND.z, dx: MOUND.dx, dz: MOUND.dz, wall: MOUND.wall, trench },
		east,
		camp,
		summit: { x: SUMMIT.x, y: SUMMIT_Y, z: SUMMIT.z },
		views,
		musters: { gate: layout.roads.gate.pts[0], east: layout.roads.east.pts[0], mound: layout.roads.mound.pts[0] }
	};
	return made;
}
