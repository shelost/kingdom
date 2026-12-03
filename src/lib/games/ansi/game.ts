import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudAction, type HudBar, type HudLine, type HudOption, type Text } from '../core/types';
import { makeOrbit, stickToWorld } from '../core/camera';
import { daylight, painted } from '../world/kit';
import { makeFx } from '../world/fx';
import { loadSite, type GameSite } from '../world/site';
import type { Label } from '../core/labels';
import { ansiPlace, landHeight, type PlaceId, type Shot as View } from './place';
import { DEFENCE, FRONTS, KINDS, LAST_WAVE, advise, makeSiege, obey, type Foe, type FoeKind, type Front, type Kind, type SiegeEvent } from './rules';
import { makeCrowd, type Body, type Mode, type Role } from './crowd';
import { bannerGeometry, brazierGeometry, crossbowGeometry, ladderGeometry, ramGeometry, shotGeometries, stakeGeometry, throwerGeometry, towerGeometry } from './models';

/**
 * Ansi Fortress: the siege of 645 as a defence, on the stage's own fortress. Tang comes up three
 * roads in eight waves; you man the posts on the wall walk between waves and hold until the snow.
 * The numbers live in `rules.ts`; the ground plan in `place.ts`; this file is what you see and touch.
 */

/* ------------------------------------------------------------------ words */

const FRONT: Record<Front, Text> = { gate: L('The gate', '성문'), east: L('The east wall', '동벽'), mound: L('The mound', '토산') };
const KIND: Record<Kind, Text> = { archer: L('Archers', '궁수'), crossbow: L('Crossbows', '쇠뇌'), stone: L('Stone-thrower', '투석기'), fire: L('Fire pots', '불항아리') };
const KIND_NOTE: Record<Kind, Text> = {
	archer: L('quick and light, any target', '빠르고 가볍게, 어떤 적이든'),
	crossbow: L('slow and long; a bolt goes through a rank', '느리지만 멀리, 화살 하나가 줄을 꿰뚫음'),
	stone: L('stones on an arc: the answer to a ram or a tower', '포물선의 돌: 충차와 공성탑의 답'),
	fire: L('burning oil at the foot of the wall: ladders burn', '성벽 아래 불기름: 사다리가 탄다')
};
const FOE: Record<FoeKind, Text> = { foot: L('foot', '보병'), ram: L('ram', '충차'), tower: L('tower', '공성탑') };
const PLACE: Record<PlaceId, Text> = {
	gate: L('The gate', '성문'),
	east: L('The east wall', '동벽'),
	mound: L('The mound', '토산'),
	camp: L('The Tang camp', '당군 진영'),
	summit: L('The summit', '장대'),
	whole: L('The whole fortress', '성 전체')
};
const TINT: Record<Kind, string> = { archer: '#f3e6c4', crossbow: '#8fc0ec', stone: '#d8c39a', fire: '#ff9a4a' };
const BAR: Record<Front, string> = { gate: '#e0b050', east: '#d9d2c2', mound: '#c4a87c' };
/** With a post chosen: 1–4 build, R raises, X clears. */
const POST_KEYS: [string, string][] = [
	['Digit1', 'archer'],
	['Digit2', 'crossbow'],
	['Digit3', 'stone'],
	['Digit4', 'fire'],
	['KeyR', 'raise'],
	['KeyX', 'clear']
];

/* ------------------------------------------------------------------ the site, kept across Again */

let kept: { site: GameSite; timer: ReturnType<typeof setTimeout> } | null = null;

async function takeSite(ctx: GameContext): Promise<GameSite> {
	if (kept) {
		clearTimeout(kept.timer);
		const s = kept.site;
		kept = null;
		ctx.scene.add(s.site.root);
		s.site.setEnv(ctx.scene.environment);
		return s;
	}
	return loadSite(ctx, 'ansi', { year: 645 });
}

/** Lift the site out before the shell clears the scene; free it unless the game starts again at once. */
function keepSite(site: GameSite): void {
	site.site.root.removeFromParent();
	const k = {
		site,
		timer: setTimeout(() => {
			if (kept !== k) return;
			kept = null;
			site.dispose();
		}, 6000)
	};
	if (kept) kept.site.dispose();
	kept = k;
}

/* ------------------------------------------------------------------ the game */

type Emplacement = { kind: Kind; group: THREE.Group; arm: THREE.Mesh | null; swing: number };

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, hud, sound } = ctx;
	const quality = ctx.quality();
	const sun = daylight(ctx, 'day', { shadow: 150, mapSize: quality === 'high' ? 4096 : quality === 'low' ? 1024 : 2048 });
	const site = await takeSite(ctx);
	const P = ansiPlace();
	const num = (k: string, d: number) => {
		const v = Number(ctx.params[k]);
		return ctx.params[k] !== undefined && isFinite(v) ? v : d;
	};
	const auto = ctx.params.auto === '1';
	const siege = makeSiege(P.layout, { seed: num('seed', 645), wave: num('wave', 1) });
	camera.far = 9000;
	camera.updateProjectionMatrix();
	const ground = (x: number, z: number) => site.height(x, z);

	// the site's shrubs throw no shadow below High, and on Low half of them go
	const shrub = site.site.root.getObjectByName('cover-shrub') as THREE.InstancedMesh | undefined;
	if (shrub) {
		shrub.userData.ansi ??= { count: shrub.count, cast: shrub.castShadow };
		shrub.castShadow = quality === 'high';
		shrub.count = quality === 'low' ? Math.floor(shrub.userData.ansi.count / 2) : shrub.userData.ansi.count;
	}

	const fx = makeFx(scene);
	const vmat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0.05 });
	const own: { dispose(): void }[] = [vmat];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const root = new THREE.Group();
	root.name = 'ansi-siege';
	scene.add(root);

	/* ---------------------------------------------------------- posts: rings, pins, what stands there */

	const spots = P.spots;
	const nPosts = spots.length;
	const ringMat = keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
	const rings = new THREE.InstancedMesh(keep(new THREE.RingGeometry(1.3, 1.75, 32).rotateX(-Math.PI / 2)), ringMat, nPosts);
	const pins = new THREE.InstancedMesh(keep(new THREE.OctahedronGeometry(0.55, 0).scale(1, 1.6, 1)), keep(new THREE.MeshBasicMaterial({ color: '#ffffff' })), nPosts);
	for (const m of [rings, pins]) {
		for (let i = 0; i < nPosts; i++) m.setColorAt(i, new THREE.Color('#ffd36a'));
		m.frustumCulled = false;
		m.renderOrder = 3;
		root.add(m);
	}
	const col = new THREE.Color();
	const m4 = new THREE.Matrix4();
	const q4 = new THREE.Quaternion();
	const v3 = new THREE.Vector3();
	const s3 = new THREE.Vector3();
	const UP = new THREE.Vector3(0, 1, 0);

	const thrower = throwerGeometry();
	keep(thrower.frame);
	keep(thrower.arm);
	const crossbowGeo = keep(crossbowGeometry());
	const brazierGeo = keep(brazierGeometry());
	const placed: (Emplacement | null)[] = spots.map(() => null);
	const emplace = (id: number) => {
		const old = placed[id];
		const p = siege.posts[id];
		if (old && old.kind === p.kind) return;
		if (old) {
			old.group.removeFromParent();
			placed[id] = null;
		}
		if (!p.kind || p.kind === 'archer') return;
		const s = spots[id];
		const g = new THREE.Group();
		g.position.set(s.x, s.y, s.z);
		g.rotation.y = Math.atan2(s.nx, s.nz);
		let arm: THREE.Mesh | null = null;
		if (p.kind === 'stone') {
			const frame = new THREE.Mesh(thrower.frame, vmat);
			frame.position.z = -0.9;
			arm = new THREE.Mesh(thrower.arm, vmat);
			arm.position.set(0, thrower.pivot, -0.9);
			arm.rotation.x = -0.6;
			g.add(frame, arm);
			g.scale.setScalar(0.85);
		} else if (p.kind === 'crossbow') g.add(new THREE.Mesh(crossbowGeo, vmat));
		else {
			const b = new THREE.Mesh(brazierGeo, vmat);
			b.position.x = -1.1;
			g.add(b);
		}
		g.traverse((o) => (o.castShadow = true));
		root.add(g);
		placed[id] = { kind: p.kind, group: g, arm, swing: 0 };
	};

	/* ---------------------------------------------------------- Tang: banners, engines, ladders */

	const banners = new THREE.InstancedMesh(keep(bannerGeometry()), vmat, 9);
	let nb = 0;
	for (const f of FRONTS) {
		const [x, z] = P.musters[f];
		for (const k of [-1, 0, 1]) {
			const bx = x + k * 7;
			const bz = z - k * 5;
			m4.compose(v3.set(bx, ground(bx, bz) - 0.2, bz), q4.setFromAxisAngle(UP, -1.9 + k * 0.3), s3.set(1, 1, 1));
			banners.setMatrixAt(nb++, m4);
		}
	}
	banners.castShadow = true;
	root.add(banners);

	/* ---------------------------------------------------------- the roads, trodden into the grass and cleared of trees */

	const roadMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, roughness: 1, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }));
	for (const f of FRONTS) {
		const pts = P.layout.roads[f].pts;
		const line: [number, number][] = [];
		for (let i = 1; i < pts.length; i++) {
			const [ax, az] = pts[i - 1];
			const [bx, bz] = pts[i];
			const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
			for (let k = 0; k < n; k++) line.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n]);
		}
		line.push(pts[pts.length - 1]);
		const pos = new Float32Array(line.length * 9);
		const colr = new Float32Array(line.length * 12);
		const index: number[] = [];
		const earth = new THREE.Color(f === 'mound' ? '#b59a70' : '#9c8660');
		for (let i = 0; i < line.length; i++) {
			const a = line[Math.max(0, i - 1)];
			const b = line[Math.min(line.length - 1, i + 1)];
			let tx = b[0] - a[0];
			let tz = b[1] - a[1];
			const l = Math.hypot(tx, tz) || 1;
			tx /= l;
			tz /= l;
			const w = (f === 'mound' ? 9 : 6.5) * Math.min(1, 0.4 + i / 10);
			for (let k = 0; k < 3; k++) {
				const side = k - 1;
				const x = line[i][0] - tz * w * side;
				const z = line[i][1] + tx * w * side;
				pos.set([x, ground(x, z) + 0.4, z], (i * 3 + k) * 3);
				colr.set([earth.r, earth.g, earth.b, side ? 0 : 0.88 * Math.min(1, i / 4)], (i * 3 + k) * 4);
			}
			if (i) for (let k = 0; k < 2; k++) index.push((i - 1) * 3 + k, i * 3 + k, (i - 1) * 3 + k + 1, (i - 1) * 3 + k + 1, i * 3 + k, i * 3 + k + 1);
		}
		const g = keep(new THREE.BufferGeometry());
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		g.setAttribute('color', new THREE.BufferAttribute(colr, 4));
		g.setIndex(index);
		g.computeVertexNormals();
		const road = new THREE.Mesh(g, roadMat);
		road.receiveShadow = true;
		road.renderOrder = 1;
		root.add(road);
	}
	// the stage's trees and shrubs stand on the roads and at the wall foot: take those away
	const lanes: number[] = [];
	for (const f of FRONTS) {
		const r = P.layout.roads[f];
		for (let i = 1; i < r.pts.length; i++) lanes.push(r.pts[i - 1][0], r.pts[i - 1][1], r.pts[i][0], r.pts[i][1], 12);
		for (const [x, z] of r.slots) lanes.push(x, z, x, z, 9);
	}
	const box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
	for (let i = 0; i < lanes.length; i += 5) {
		box.x0 = Math.min(box.x0, lanes[i] - 14, lanes[i + 2] - 14);
		box.x1 = Math.max(box.x1, lanes[i] + 14, lanes[i + 2] + 14);
		box.z0 = Math.min(box.z0, lanes[i + 1] - 14, lanes[i + 3] - 14);
		box.z1 = Math.max(box.z1, lanes[i + 1] + 14, lanes[i + 3] + 14);
	}
	const onRoad = (x: number, z: number) => {
		if (x < box.x0 || x > box.x1 || z < box.z0 || z > box.z1) return false;
		for (let i = 0; i < lanes.length; i += 5) {
			const ax = lanes[i];
			const az = lanes[i + 1];
			const dx = lanes[i + 2] - ax;
			const dz = lanes[i + 3] - az;
			const l2 = dx * dx + dz * dz;
			const k = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
			if ((ax + dx * k - x) ** 2 + (az + dz * k - z) ** 2 < lanes[i + 4] ** 2) return true;
		}
		return false;
	};
	const clearOff = (m: THREE.InstancedMesh, all: boolean) => {
		const a = m.instanceMatrix.array as Float32Array;
		const n = all ? m.instanceMatrix.count : m.count;
		let hit = false;
		for (let i = 0; i < n; i++) {
			const o = i * 16;
			if (a[o + 15] !== 1 || (a[o] === 0 && a[o + 5] === 0) || !onRoad(a[o + 12], a[o + 14])) continue;
			for (let k = 0; k < 11; k++) a[o + k] = 0;
			hit = true;
		}
		if (hit) m.instanceMatrix.needsUpdate = true;
	};
	const crowns: { m: THREE.InstancedMesh; v: number }[] = [];
	const forest = site.site.root.getObjectByName('forest');
	if (forest) {
		const kids = forest.children.filter((o) => (o as THREE.InstancedMesh).isInstancedMesh) as THREE.InstancedMesh[];
		for (let i = 0; i + 2 < kids.length; i += 3) {
			crowns.push({ m: kids[i], v: -1 }, { m: kids[i + 1], v: -1 });
			clearOff(kids[i + 2], true);
		}
	}
	for (const name of ['cover-shrub', 'cover-rock', 'cover-grass', 'cover-flowers']) {
		const m = site.site.root.getObjectByName(name) as THREE.InstancedMesh | undefined;
		if (m?.isInstancedMesh) clearOff(m, true);
	}
	/** The forest re-sorts its crowns near and far as the camera moves; clear the roads again after it does. */
	const keepRoadsClear = () => {
		for (const c of crowns) {
			if (c.m.instanceMatrix.version === c.v) continue;
			clearOff(c.m, false);
			c.v = c.m.instanceMatrix.version;
		}
	};

	const ramGeo = keep(ramGeometry());
	const towerGeo = keep(towerGeometry());
	const engines = new Map<number, { mesh: THREE.Mesh; lurch: number }>();
	const wrecks: { mesh: THREE.Mesh; t: number }[] = [];
	const ladders = new THREE.InstancedMesh(keep(ladderGeometry()), vmat, 90);
	ladders.frustumCulled = false;
	ladders.castShadow = true;
	root.add(ladders);

	// where each foot soldier's ladder meets the wall: the way in from the place they stand, and the top
	const wallAt = (f: Foe) => {
		if (f.front === 'gate') return { nx: P.gate.nx, nz: P.gate.nz, top: P.gate.y + 8, reach: 2 };
		if (f.front === 'east') {
			let best = spots[0];
			let d = Infinity;
			for (const s of spots) {
				if (s.front !== 'east' || s.bastion) continue;
				const e = (s.x - f.tx) ** 2 + (s.z - f.tz) ** 2;
				if (e < d) {
					d = e;
					best = s;
				}
			}
			return { nx: best.nx, nz: best.nz, top: landHeight(f.tx - best.nx * 4.6, f.tz - best.nz * 4.6) + 8, reach: 2.1 };
		}
		return null;
	};
	const wallCache = new Map<number, ReturnType<typeof wallAt>>();

	/* ---------------------------------------------------------- what flies, what burns */

	const shotGeo = shotGeometries();
	for (const g of Object.values(shotGeo)) keep(g);
	const CAP: Record<Kind, number> = { archer: 180, crossbow: 50, stone: 30, fire: 30 };
	const used: Record<Kind, number> = { archer: 0, crossbow: 0, stone: 0, fire: 0 };
	const flying = {} as Record<Kind, THREE.InstancedMesh>;
	for (const k of KINDS) {
		const m = new THREE.InstancedMesh(shotGeo[k], vmat, CAP[k]);
		m.frustumCulled = false;
		m.count = 0;
		root.add(m);
		flying[k] = m;
	}
	const ARC: Record<Kind, number> = { archer: 0.12, crossbow: 0.035, stone: 0.32, fire: 0.26 };
	const fireMat = keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }));
	const fires = new THREE.InstancedMesh(keep(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2)), fireMat, 30);
	fires.setColorAt(0, new THREE.Color('#ff7a2a'));
	fires.frustumCulled = false;
	fires.count = 0;
	root.add(fires);

	/* ---------------------------------------------------------- the mound's fall, and the snow */

	let heap: THREE.Mesh | null = null;
	let heapRise = 1;
	let stakes: THREE.InstancedMesh | null = null;
	const heapAt = { x: P.mound.x - P.mound.dx * 109, z: P.mound.z - P.mound.dz * 109 };
	const raiseHeap = (rise: boolean) => {
		if (heap) return;
		const g = keep(new THREE.SphereGeometry(1, 22, 12));
		heap = new THREE.Mesh(g, keep(new THREE.MeshStandardMaterial({ color: '#b89c72', roughness: 1, flatShading: true })));
		heap.scale.set(13, 4.2, 15);
		heap.rotation.y = Math.atan2(P.mound.dx, P.mound.dz);
		heap.position.set(heapAt.x, landHeight(heapAt.x, heapAt.z) - (rise ? 6 : 1), heapAt.z);
		heap.receiveShadow = true;
		heap.castShadow = true;
		root.add(heap);
		heapRise = rise ? 0 : 1;
		const n = 30;
		stakes = new THREE.InstancedMesh(keep(stakeGeometry()), vmat, n);
		const tx = -P.mound.dz;
		const tz = P.mound.dx;
		const axis = v3.set(tx, 0, tz).normalize().clone();
		for (let i = 0; i < n; i++) {
			const across = -16 + (32 * i) / (n - 1);
			const x = P.mound.x + P.mound.dx * -81 + tx * across;
			const z = P.mound.z + P.mound.dz * -81 + tz * across;
			m4.compose(s3.set(x, ground(x, z) - 0.4, z), q4.setFromAxisAngle(axis, -0.28 + Math.sin(i * 7.1) * 0.06), new THREE.Vector3(1, 0.9 + ((i * 37) % 10) / 30, 1));
			stakes.setMatrixAt(i, m4);
		}
		stakes.castShadow = true;
		root.add(stakes);
	};
	if (siege.slumped) raiseHeap(false);

	let snow: THREE.Points | null = null;
	const SNOW_BOX = 180;
	const SNOW_H = 120;
	const startSnow = () => {
		if (snow) return;
		const n = quality === 'low' ? 900 : quality === 'high' ? 2600 : 1700;
		const pos = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			pos[i * 3] = (Math.random() * 2 - 1) * SNOW_BOX;
			pos[i * 3 + 1] = Math.random() * SNOW_H;
			pos[i * 3 + 2] = (Math.random() * 2 - 1) * SNOW_BOX;
		}
		const g = keep(new THREE.BufferGeometry());
		g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
		const flake = keep(
			painted(32, (c, n) => {
				const grad = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
				grad.addColorStop(0, 'rgba(255,255,255,1)');
				grad.addColorStop(0.45, 'rgba(255,255,255,0.85)');
				grad.addColorStop(1, 'rgba(255,255,255,0)');
				c.fillStyle = grad;
				c.fillRect(0, 0, n, n);
			})
		);
		snow = new THREE.Points(g, keep(new THREE.PointsMaterial({ color: '#ffffff', map: flake, size: 0.6, transparent: true, opacity: 0.95, depthWrite: false })));
		snow.frustumCulled = false;
		root.add(snow);
		scene.fog = new THREE.Fog('#dde2e8', 320, 2600);
		sun.sun.intensity *= 0.62;
		sun.hemi.intensity *= 1.18;
	};

	/* ---------------------------------------------------------- the people */

	const near = quality === 'low' ? 4 : quality === 'high' ? 18 : 10;
	const crowd = makeCrowd(scene, { near, reach: quality === 'low' ? 70 : 100, shadows: quality === 'high' });
	const bodies: Body[] = [];
	const body = (i: number): Body => (bodies[i] ??= { key: 0, role: 'foot', x: 0, y: 0, z: 0, yaw: 0, speed: 0, mode: 'walk', act: 0 });
	const setBody = (i: number, key: number, role: Role, x: number, y: number, z: number, yaw: number, speed: number, mode: Mode, act: number) => {
		const b = body(i);
		b.key = key;
		b.role = role;
		b.x = x;
		b.y = y;
		b.z = z;
		b.yaw = yaw;
		b.speed = speed;
		b.mode = mode;
		b.act = act;
	};

	/* ---------------------------------------------------------- the camera */

	// `?at=gate` starts at a place; `?x=&z=&dist=&yaw=&pitch=` anywhere (for checking)
	const sx = num('x', 506);
	const sz = num('z', -32);
	const start = (P.views as Record<string, View>)[ctx.params.at ?? ''] ?? {
		x: sx,
		y: landHeight(sx, sz),
		z: sz,
		yaw: num('yaw', -1.78),
		pitch: num('pitch', 0.6),
		dist: num('dist', 360)
	};
	const fitDist = (d: number) => d * Math.max(1, 1.2 / ctx.view().aspect);
	const focus = new THREE.Vector3(start.x, start.y, start.z);
	const orbit = makeOrbit(camera, {
		yaw: start.yaw,
		pitch: start.pitch,
		dist: fitDist(start.dist),
		min: 12,
		max: 1800,
		low: 0.08,
		high: 1.45,
		lift: 0,
		lag: 0,
		floor: (x, z) => ground(x, z) + 1.5
	});
	let glide: { from: THREE.Vector3; to: THREE.Vector3; k: number } | null = null;
	let quake = 0;
	const jump = (v: View) => {
		glide = null;
		focus.set(v.x, v.y, v.z);
		orbit.jump(focus, v.yaw, v.pitch, fitDist(v.dist));
	};

	/* ---------------------------------------------------------- labels over the three fronts, seen from far */

	const frontAt: Record<Front, THREE.Vector3> = {
		gate: new THREE.Vector3(P.gate.x, P.gate.y + 22, P.gate.z),
		east: new THREE.Vector3(P.east.x, P.east.top + 16, P.east.z),
		mound: new THREE.Vector3(P.mound.wall[0], landHeight(P.mound.wall[0], P.mound.wall[1]) + 24, P.mound.wall[1])
	};
	const marks: Record<Front, Label> = {
		gate: ctx.labels.add(frontAt.gate, '', { kind: 'mark' }),
		east: ctx.labels.add(frontAt.east, '', { kind: 'mark' }),
		mound: ctx.labels.add(frontAt.mound, '', { kind: 'mark' })
	};

	/* ---------------------------------------------------------- choosing a post */

	let chosen = -1;
	const rangeGeo = keep(new THREE.BufferGeometry());
	rangeGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(72 * 3), 3));
	const rangeLine = new THREE.LineLoop(rangeGeo, keep(new THREE.LineBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.85 })));
	rangeLine.visible = false;
	rangeLine.frustumCulled = false;
	root.add(rangeLine);
	const showRange = () => {
		const p = chosen >= 0 ? siege.posts[chosen] : null;
		if (!p || !p.kind) {
			rangeLine.visible = false;
			return;
		}
		const r = DEFENCE[p.kind].levels[p.level === 2 ? 1 : 0].range * (p.high ? 1.3 : 1);
		const a = rangeGeo.attributes.position as THREE.BufferAttribute;
		for (let i = 0; i < 72; i++) {
			const t = (i / 72) * Math.PI * 2;
			const x = p.x + Math.cos(t) * r;
			const z = p.z + Math.sin(t) * r;
			a.setXYZ(i, x, ground(x, z) + 1.2, z);
		}
		a.needsUpdate = true;
		rangeLine.visible = true;
	};

	const postMenu = () => {
		if (chosen < 0) return;
		const p = siege.posts[chosen];
		const n = siege.posts.filter((o) => o.front === p.front && o.id <= p.id).length;
		const title = p.high ? L('The mound · the high post', '토산 · 높은 초소') : L(`${FRONT[p.front].en} · post ${n}`, `${FRONT[p.front].ko} · ${n}번 초소`);
		let options: HudOption[];
		let text: Text;
		if (!p.kind) {
			text = L(`Supplies: ${siege.supplies}. Who stands here?`, `보급 ${siege.supplies}. 누구를 세울까요?`);
			options = KINDS.map((k) => ({
				id: k,
				label: KIND[k],
				note: L(`${DEFENCE[k].cost} · ${KIND_NOTE[k].en}`, `${DEFENCE[k].cost} · ${KIND_NOTE[k].ko}`),
				tint: TINT[k],
				off: siege.supplies < DEFENCE[k].cost
			}));
		} else {
			const d = DEFENCE[p.kind];
			text = L(
				`${KIND[p.kind].en}, level ${p.level}${p.free ? ', sent up when the mound was taken' : ''}. ${p.shots} shots. Supplies: ${siege.supplies}.`,
				`${KIND[p.kind].ko}, ${p.level}단계${p.free ? ' (토산을 빼앗을 때 올라옴)' : ''}. ${p.shots}발. 보급 ${siege.supplies}.`
			);
			options = [
				{
					id: 'raise',
					label: L('Raise', '보강'),
					note: p.level === 2 ? L('already raised', '이미 보강함') : L(`${d.raise} · farther, harder, quicker`, `${d.raise} · 더 멀리, 더 세게, 더 빨리`),
					off: p.level === 2 || siege.supplies < d.raise
				},
				{ id: 'clear', label: L('Clear', '철수'), note: L(`gives back ${Math.floor(p.spent / 2)}`, `${Math.floor(p.spent / 2)} 돌려받음`) }
			];
		}
		hud.set({ menu: { id: 'post', title, text, options, cancel: true, dock: 'bottom' } });
	};
	const choose = (id: number) => {
		chosen = id;
		sound.play('select');
		postMenu();
		showRange();
	};
	const unchoose = () => {
		chosen = -1;
		rangeLine.visible = false;
		hud.set({ menu: null });
	};
	const command = (what: string) => {
		if (chosen < 0) return;
		const id = chosen;
		const p = siege.posts[id];
		let ok = false;
		if (what === 'raise') ok = siege.raise(id);
		else if (what === 'clear') ok = siege.clear(id);
		else if ((KINDS as readonly string[]).includes(what)) ok = !p.kind && siege.build(id, what as Kind);
		sound.play(ok ? (what === 'clear' ? 'wood' : 'coin') : 'bad');
		if (ok) unchoose();
		else postMenu();
		dirty = true;
	};

	const placesMenu = () => {
		unchoose();
		const ids: PlaceId[] = ['gate', 'east', 'mound', 'camp', 'summit', 'whole'];
		hud.set({
			menu: {
				id: 'place',
				title: L('Go to', '바로 가기'),
				options: ids.map((id) => ({ id, label: PLACE[id] })),
				cancel: true,
				dock: 'bottom'
			}
		});
	};

	/* ---------------------------------------------------------- the HUD */

	let fast = auto;
	let dirty = true;
	let hudT = 0;
	let over = 0;
	let ended = false;
	const describe = (): Text => {
		const parts: { en: string; ko: string }[] = [];
		for (const f of FRONTS) {
			const gs = siege.coming().filter((g) => g.front === f);
			if (!gs.length) continue;
			const count: Record<FoeKind, number> = { foot: 0, ram: 0, tower: 0 };
			for (const g of gs) count[g.kind] += g.n;
			const en = (['tower', 'ram', 'foot'] as FoeKind[]).filter((k) => count[k]).map((k) => `${count[k]} ${FOE[k].en}${k !== 'foot' && count[k] > 1 ? 's' : ''}`);
			const ko = (['tower', 'ram', 'foot'] as FoeKind[]).filter((k) => count[k]).map((k) => `${FOE[k].ko} ${count[k]}`);
			parts.push({ en: `${FRONT[f].en.replace('The ', 'the ')}: ${en.join(', ')}`, ko: `${FRONT[f].ko}: ${ko.join(', ')}` });
		}
		return L(parts.map((p) => p.en).join(' · '), parts.map((p) => p.ko).join(' · '));
	};
	const left = () => {
		let n = siege.foes.length;
		if (siege.phase === 'wave') for (const g of siege.coming()) n += g.n;
		return n;
	};
	let spawned = 0;
	const refresh = () => {
		const w = siege.wave;
		const between = siege.phase === 'ready';
		const lines: HudLine[] = [{ label: L('Supplies', '보급'), value: String(siege.supplies) }];
		if (between) lines.push({ label: L('Coming', '다가오는 적'), value: describe() });
		else if (siege.phase === 'wave') lines.push({ label: L('Tang on the field', '남은 당군'), value: String(Math.max(0, left() - spawned)) });
		if (!siege.slumped) {
			const day = Math.min(60, 10 + w * 10);
			lines.push({ label: FRONT.mound, value: day >= 60 ? L('finished: sixty days of earth', '완성: 예순 날의 흙') : L(`rising, day ${day} of sixty`, `쌓는 중, 60일 중 ${day}일째`) });
		}
		const bars: HudBar[] = FRONTS.filter((f) => f !== 'mound' || siege.slumped).map((f) => ({ id: f, label: FRONT[f], value: Math.max(0, Math.round(siege.health[f])), max: 100, color: BAR[f], side: 'right' }));
		const actions: HudAction[] = [
			{ id: 'next', label: between ? L(`Wave ${w + 1}`, `${w + 1}차 공격`) : L('Next wave', '다음 공격'), key: 'Space', off: !between },
			{ id: 'fast', label: L('Faster', '빠르게'), key: 'F', on: fast },
			{ id: 'places', label: L('Places', '장소'), key: 'M' }
		];
		hud.set({
			title: between ? L(`Before wave ${w + 1}`, `${w + 1}차 공격 전`) : L(`Wave ${w} of ${LAST_WAVE}`, `${w}차 공격 (${LAST_WAVE}차까지)`),
			sub: siege.snow ? L('Ansi, 645 · the first snow', '안시성, 645년 · 첫눈') : L('Ansi, 645', '안시성, 645년'),
			lines,
			bars,
			actions,
			prompt: between && !auto ? { key: 'Space', text: L('Tap a ring on the wall to man a post; call the wave when ready', '성벽의 고리를 눌러 초소를 채우고, 준비되면 공격을 부릅니다') } : null
		});
		dirty = false;
	};

	const callNext = () => {
		if (siege.phase !== 'ready') return;
		if (siege.next()) {
			spawned = 0;
			dirty = true;
		}
	};

	/* ---------------------------------------------------------- what the siege says happened */

	const at = new THREE.Vector3();
	const dir = new THREE.Vector3();
	let quietArrow = 0;
	let quietStone = 0;
	let quietWood = 0;
	const lurchOf = (id: number) => engines.get(id);
	const onEvent = (e: SiegeEvent) => {
		switch (e.e) {
			case 'spawn': {
				spawned++;
				if (e.kind === 'foot') break;
				const mesh = new THREE.Mesh(e.kind === 'ram' ? ramGeo : towerGeo, vmat);
				mesh.castShadow = true;
				mesh.receiveShadow = true;
				root.add(mesh);
				engines.set(e.id, { mesh, lurch: 0 });
				break;
			}
			case 'shot':
				if (e.kind === 'stone') {
					const em = placed[e.post];
					if (em) em.swing = 1;
					if (quietStone <= 0) {
						sound.play('wood');
						quietStone = 0.25;
					}
				} else if (e.kind !== 'fire' && quietArrow <= 0) {
					sound.play('arrow');
					quietArrow = 0.14;
				}
				break;
			case 'land':
				at.set(e.x, ground(e.x, e.z) + 0.3, e.z);
				if (e.kind === 'stone') {
					fx.dust(at, 12, '#b9a98a');
					if (quietStone <= 0.1) sound.play('stone');
				} else if (e.kind === 'fire') {
					fx.sparks(at, 18, '#ff8a2a');
					sound.play('hit');
				}
				break;
			case 'hurt':
				if (e.by !== 'fire' && e.by !== 'archer') {
					at.set(e.x, ground(e.x, e.z) + 1.2, e.z);
					fx.sparks(at, 4, '#ffd27a');
				}
				break;
			case 'die': {
				at.set(e.x, ground(e.x, e.z) + 1, e.z);
				if (e.kind === 'foot') {
					if (!crowd.fall(e.id)) fx.ink(at, dir.set(0, 1, 0), 10);
				} else {
					const eng = engines.get(e.id);
					if (eng) {
						engines.delete(e.id);
						wrecks.push({ mesh: eng.mesh, t: 0 });
					}
					fx.dust(at, 30, '#8a7a62');
					fx.sparks(at, 24, '#ffb84a');
					fx.ink(at, dir.set(0, 1, 0), 24);
					sound.play('heavy');
				}
				wallCache.delete(e.id);
				break;
			}
			case 'ladder':
				if (quietWood <= 0) {
					sound.play('wood');
					quietWood = 0.4;
				}
				break;
			case 'burnt':
				at.set(e.x, ground(e.x, e.z) + 2.5, e.z);
				fx.sparks(at, 14, '#ff7a2a');
				break;
			case 'blow': {
				const eng = lurchOf(e.id);
				if (eng) eng.lurch = 1;
				at.set(P.gate.x + P.gate.nx * 6.5, P.gate.y + 1.6, P.gate.z + P.gate.nz * 6.5);
				fx.sparks(at, 16, '#ffd27a');
				fx.dust(at, 10, '#a89878');
				sound.play('heavy');
				if (camera.position.distanceTo(at) < 260) quake = Math.max(quake, 0.35);
				break;
			}
			case 'wave':
				hud.banner(e.wave === LAST_WAVE ? L('The last wave', '마지막 공격') : L(`Wave ${e.wave}`, `${e.wave}차 공격`), 1800);
				sound.play('drum');
				break;
			case 'beaten':
				hud.banner(L('Held', '막아냈다'), 1500);
				hud.toast(L(`+${e.bounty} supplies; the breaches are palisaded`, `보급 +${e.bounty}, 무너진 곳에 목책을 세움`), 3200);
				sound.play('good');
				break;
			case 'slump':
				raiseHeap(true);
				jump(P.views.mound);
				quake = 1;
				hud.banner(L('The mound slumps onto the wall', '토산이 성벽 위로 무너진다'), 3200);
				hud.toast(L('Ansi’s men rush it and hold it: a high post is yours, and Tang will climb to take it back', '안시성 군사들이 달려가 토산을 차지했습니다. 높은 초소가 생기고, 당군이 되찾으러 올라옵니다'), 6500);
				sound.play('gong');
				sound.play('heavy');
				for (let k = 0; k < 6; k++) {
					at.set(heapAt.x + (k - 2.5) * 5, landHeight(heapAt.x, heapAt.z) + 2, heapAt.z + (k % 2) * 6);
					fx.dust(at, 26, '#c4a87c');
				}
				break;
			case 'snow':
				startSnow();
				hud.toast(L('Snow. Hold this wave and the cold will do the rest.', '눈이 내린다. 이번 공격만 막으면 추위가 나머지를 한다.'), 5000);
				break;
			case 'won':
			case 'lost':
				over = 1.6;
				sound.play(e.e === 'won' ? 'win' : 'lose');
				break;
			case 'build':
			case 'raise':
			case 'clear':
				emplace(e.post);
				dirty = true;
				break;
		}
	};

	const finish = () => {
		if (ended) return;
		ended = true;
		const fallen = L(`${siege.kills} of Tang fallen`, `당군 ${siege.kills}명 쓰러뜨림`);
		if (siege.phase === 'won') {
			ctx.end({
				won: true,
				title: L('The cold came', '추위가 왔다'),
				text: L(
					'Snow on the hills and the stores running low: the emperor broke camp. As his army went by, he left silk for the lord of Ansi, in salute to a man who had held for his king. (The Tang histories tell it. They do not give the lord’s name.)',
					'산에 눈이 오고 군량이 떨어지자 황제는 진을 거두었습니다. 물러가며 그는 임금을 위해 성을 지킨 안시성의 성주에게 비단을 남겨 경의를 표했습니다. (당의 사서에 나오는 이야기이며, 성주의 이름은 적혀 있지 않습니다.)'
				),
				score: fallen
			});
			return;
		}
		const f = siege.broke ?? 'gate';
		ctx.end({
			won: false,
			title: f === 'gate' ? L('The gate gave way', '성문이 무너졌다') : f === 'east' ? L('The east wall gave way', '동벽이 무너졌다') : L('Tang took back the mound', '당군이 토산을 되찾았다'),
			text: L(`Wave ${siege.wave} of ${LAST_WAVE}. Man the posts nearest the road that comes next, and answer rams and towers with stone.`, `${LAST_WAVE}차 중 ${siege.wave}차 공격. 다음 공격이 오는 길에 가까운 초소를 채우고, 충차와 공성탑에는 돌로 답하세요.`),
			score: fallen
		});
	};

	/* ---------------------------------------------------------- picking and the ground under a tap */

	const pickPost = (ndc: THREE.Vector2): number => {
		const v = ctx.view();
		const px = ((ndc.x + 1) / 2) * v.w;
		const py = ((1 - ndc.y) / 2) * v.h;
		const radius = v.coarse ? 46 : 34;
		let best = -1;
		let d = radius * radius;
		for (let i = 0; i < nPosts; i++) {
			if (!siege.posts[i].open) continue;
			const s = spots[i];
			v3.set(s.x, s.y + 1.2, s.z).project(camera);
			if (v3.z > 1) continue;
			const dx = ((v3.x + 1) / 2) * v.w - px;
			const dy = ((1 - v3.y) / 2) * v.h - py;
			const e = dx * dx + dy * dy;
			if (e < d) {
				d = e;
				best = i;
			}
		}
		return best;
	};
	const groundAt = (ndc: THREE.Vector2): THREE.Vector3 | null => {
		const ray = input.ray(camera, ndc).ray;
		let t0 = 0;
		for (let t = 2; t < 4000; t += Math.max(2, t * 0.02)) {
			ray.at(t, v3);
			if (v3.y < ground(v3.x, v3.z)) {
				let a = t0;
				let b = t;
				for (let k = 0; k < 14; k++) {
					const m = (a + b) / 2;
					ray.at(m, v3);
					if (v3.y < ground(v3.x, v3.z)) b = m;
					else a = m;
				}
				ray.at(b, v3);
				return v3.clone();
			}
			t0 = t;
		}
		return null;
	};

	/* ---------------------------------------------------------- one frame */

	let botWait = 0;
	const update = (dt: number, t: number) => {
		const sdt = dt * (fast ? 3 : 1);
		quietArrow -= dt;
		quietStone -= dt;
		quietWood -= dt;

		// keys
		if (input.keyPressed('Space')) callNext();
		if (input.keyPressed('KeyF')) {
			fast = !fast;
			dirty = true;
		}
		if (input.keyPressed('KeyM')) placesMenu();
		if (chosen >= 0) for (const [code, what] of POST_KEYS) if (input.keyPressed(code)) command(what);

		// taps: a post opens its menu; anywhere else moves the view there
		for (const tap of input.taps) {
			const id = pickPost(tap.ndc);
			if (id >= 0) {
				choose(id);
				continue;
			}
			if (chosen >= 0) {
				unchoose();
				continue;
			}
			const g = groundAt(tap.ndc);
			if (g && Math.hypot(g.x - 300, g.z - 250) < 1600) glide = { from: focus.clone(), to: g, k: 0 };
		}

		// the bot plays by the fair player's advice
		if (auto && siege.phase === 'ready') {
			botWait += dt;
			if (botWait > 0.35) {
				const o = advise(siege);
				if (o && obey(siege, o)) botWait = 0.15;
				else if (botWait > 1.2) {
					callNext();
					botWait = 0;
				}
			}
		}

		siege.advance(sdt);
		for (const e of siege.events) onEvent(e);
		siege.events.length = 0;
		if (over > 0) {
			over -= dt;
			if (over <= 0) finish();
		}

		// the view: pan with the keys, glide to a tapped place, drag and wheel for the rest
		const mv = input.move;
		if (mv.x || mv.y) {
			glide = null;
			stickToWorld(mv.x, mv.y, orbit.yaw, dir).multiplyScalar(dt * Math.max(30, orbit.dist * 0.9));
			focus.x += dir.x;
			focus.z += dir.z;
		}
		if (glide) {
			glide.k = Math.min(1, glide.k + dt * 2.2);
			const k = glide.k * glide.k * (3 - 2 * glide.k);
			focus.lerpVectors(glide.from, glide.to, k);
			if (glide.k >= 1) glide = null;
		}
		const gy = ground(focus.x, focus.z);
		focus.y += (gy - focus.y) * Math.min(1, dt * 8);
		orbit.update(dt, focus, input);
		if (quake > 0) {
			const k = quake * quake * orbit.now * 0.006;
			camera.position.x += Math.sin(t * 61) * k;
			camera.position.y += Math.sin(t * 47 + 1) * k;
			quake = Math.max(0, quake - dt * 0.8);
		}
		fx.shake(camera);
		sun.follow(focus);
		site.tick(t, dt, camera);
		keepRoadsClear();
		fx.update(sdt);

		// posts: rings on the walk and pins over them, sized to stay findable from afar
		const cam = camera.position;
		for (let i = 0; i < nPosts; i++) {
			const p = siege.posts[i];
			const s = spots[i];
			const d = Math.hypot(s.x - cam.x, s.y - cam.y, s.z - cam.z);
			const big = Math.min(9, Math.max(1, d / 85));
			const sel = i === chosen;
			const pulse = sel ? 1.25 + Math.sin(t * 6) * 0.12 : 1;
			const k = p.open ? big * pulse : 0;
			m4.compose(v3.set(s.x, s.y + 0.25, s.z), q4.identity(), s3.set(k, 1, k));
			rings.setMatrixAt(i, m4);
			m4.compose(v3.set(s.x, s.y + 3.4 * big + (p.kind ? 0.8 : 0), s.z), q4.setFromAxisAngle(UP, t * 0.8), s3.set(k * 0.9, k * 0.9, k * 0.9));
			pins.setMatrixAt(i, m4);
			col.set(sel ? '#ffffff' : p.kind ? TINT[p.kind] : '#ffd36a');
			if (!sel && p.kind && p.level === 2) col.offsetHSL(0, 0, 0.12);
			rings.setColorAt(i, col);
			pins.setColorAt(i, col);
		}
		for (const m of [rings, pins]) {
			m.instanceMatrix.needsUpdate = true;
			if (m.instanceColor) m.instanceColor.needsUpdate = true;
		}
		for (const em of placed) {
			if (!em?.arm) continue;
			em.swing = Math.max(0, em.swing - sdt * 1.6);
			const k = em.swing > 0.75 ? (1 - em.swing) / 0.25 : em.swing / 0.75;
			em.arm.rotation.x = -0.6 + 2.6 * k;
		}

		// everyone on the field
		let nbod = 0;
		for (const p of siege.posts) {
			if (!p.kind || !p.open) continue;
			const s = spots[p.id];
			const tx = -s.nz;
			const tz = s.nx;
			const out = Math.atan2(s.nx, s.nz);
			const yaw = p.fired < 4 ? p.yaw : out;
			const sx = s.x;
			const sz = s.z;
			if (p.kind === 'archer') {
				const n = p.level === 2 ? 3 : 2;
				for (let k = 0; k < n; k++) {
					const off = (k - (n - 1) / 2) * 1.3;
					setBody(nbod++, 100000 + p.id * 8 + k, 'archer', sx + tx * off, s.y, sz + tz * off, yaw, 0, 'aim', p.shots);
				}
			} else if (p.kind === 'crossbow') {
				setBody(nbod++, 100000 + p.id * 8, 'crew', sx - s.nx * 1.5, s.y, sz - s.nz * 1.5, out, 0, 'work', p.shots);
				setBody(nbod++, 100000 + p.id * 8 + 1, 'crew', sx + tx * 1.3 - s.nx * 0.6, s.y, sz + tz * 1.3 - s.nz * 0.6, out - 0.5, 0, 'work', p.shots);
			} else if (p.kind === 'stone') {
				for (let k = 0; k < 3; k++) {
					const off = (k - 1) * 0.75;
					setBody(nbod++, 100000 + p.id * 8 + k, 'crew', sx + tx * off + s.nx * 0.5, s.y, sz + tz * off + s.nz * 0.5, out + Math.PI, 0, 'work', p.shots);
				}
			} else {
				const n = p.level === 2 ? 2 : 1;
				for (let k = 0; k < n; k++) setBody(nbod++, 100000 + p.id * 8 + k, 'crew', sx - tx * (0.2 + k * 1.2), s.y, sz - tz * (0.2 + k * 1.2), out, 0, 'work', p.shots);
			}
		}
		let nl = 0;
		for (const f of siege.foes) {
			const gy = ground(f.x, f.z);
			if (f.kind !== 'foot') {
				const eng = engines.get(f.id);
				if (eng) {
					eng.lurch = Math.max(0, eng.lurch - sdt * 2.5);
					const push = Math.sin(eng.lurch * Math.PI) * 0.6;
					eng.mesh.position.set(f.x + Math.sin(f.yaw) * push, gy, f.z + Math.cos(f.yaw) * push);
					eng.mesh.rotation.y = f.yaw;
					// the crew behind it
					const bx = -Math.sin(f.yaw);
					const bz = -Math.cos(f.yaw);
					const back = f.kind === 'ram' ? 4.4 : 3.2;
					const walking = f.state === 'walk';
					for (let k = 0; k < (f.kind === 'ram' ? 2 : 3); k++) {
						const side = (k - (f.kind === 'ram' ? 0.5 : 1)) * 1.3;
						const x = f.x + bx * back + bz * side;
						const z = f.z + bz * back - bx * side;
						setBody(nbod++, 500000 + f.id * 4 + k, 'foot', x, ground(x, z), z, f.yaw, walking ? 1.6 : 0, walking ? 'walk' : 'stand', walking ? 0 : Math.floor(siege.time / 2.5 + k));
					}
				}
				continue;
			}
			const speed = 3.4 * (siege.snow ? 0.85 : 1) * (f.front === 'mound' ? 0.75 : 1);
			if (f.state === 'walk') {
				setBody(nbod++, f.id, 'foot', f.x, gy, f.z, f.yaw, speed, 'walk', 0);
				continue;
			}
			let w = wallCache.get(f.id);
			if (w === undefined) {
				w = wallAt(f);
				wallCache.set(f.id, w);
			}
			if (!w) {
				setBody(nbod++, f.id, 'foot', f.x, gy, f.z, f.yaw, 0, 'stand', Math.floor(siege.time / 1.6 + f.id * 0.37));
				continue;
			}
			// the ladder: lying, then swung up against the wall, then climbed
			const k = f.state === 'raise' ? Math.min(1, f.t / 2.5) : 1;
			const e = k * k * (3 - 2 * k);
			const topX = f.x - w.nx * w.reach;
			const topZ = f.z - w.nz * w.reach;
			const lieX = f.x + w.nx * 8.5;
			const lieZ = f.z + w.nz * 8.5;
			const ex = lieX + (topX - lieX) * e;
			const ez = lieZ + (topZ - lieZ) * e;
			const ey = gy + 0.3 + (w.top - gy - 0.3) * e;
			dir.set(ex - f.x, ey - gy, ez - f.z);
			if (nl < 90) {
				const X = v3.set(-w.nz, 0, w.nx).normalize();
				const Z = s3.crossVectors(X, dir).normalize();
				m4.makeBasis(X, dir, Z).setPosition(f.x, gy, f.z);
				ladders.setMatrixAt(nl++, m4);
			}
			const inward = Math.atan2(-w.nx, -w.nz);
			if (f.state === 'wall' && f.id % 2 === 1) {
				const c = 0.12 + 0.5 * (0.5 - 0.5 * Math.cos(siege.time * 0.7 + f.id));
				setBody(nbod++, f.id, 'foot', f.x + dir.x * c + w.nx * 0.35, gy + dir.y * c, f.z + dir.z * c + w.nz * 0.35, inward, 0, 'climb', 0);
			} else {
				const j = ((f.id * 7919) % 100) / 100 - 0.5;
				setBody(nbod++, f.id, 'foot', f.x - w.nz * j * 1.6 + w.nx * 0.8, gy, f.z + w.nx * j * 1.6 + w.nz * 0.8, inward, 0, 'stand', Math.floor(siege.time / 1.8 + f.id * 0.37));
			}
		}
		ladders.count = nl;
		ladders.instanceMatrix.needsUpdate = true;
		crowd.update(bodies, nbod, camera, sdt, t);

		for (let i = wrecks.length - 1; i >= 0; i--) {
			const w = wrecks[i];
			w.t += sdt;
			w.mesh.rotation.z = Math.min(0.5, w.t * 0.4);
			w.mesh.position.y -= sdt * 0.9;
			if (w.t > 3) {
				w.mesh.removeFromParent();
				wrecks.splice(i, 1);
			}
		}

		// what is in the air
		for (const k of KINDS) used[k] = 0;
		for (const sh of siege.shots) {
			const m = flying[sh.kind];
			if (used[sh.kind] >= CAP[sh.kind]) continue;
			const s = spots[sh.post];
			let tx = sh.tx;
			let tz = sh.tz;
			let ty = ground(tx, tz) + 0.25;
			if (sh.kind === 'archer' || sh.kind === 'crossbow') {
				for (const f of siege.foes) {
					if (f.id !== sh.target) continue;
					tx = f.x;
					tz = f.z;
					ty = ground(tx, tz) + (f.kind === 'foot' ? 1.2 : 2);
					break;
				}
			}
			const k = Math.min(1, sh.t / sh.dur);
			const y0 = s.y + 1.6;
			const d = Math.hypot(tx - sh.fx, tz - sh.fz);
			const h = d * ARC[sh.kind];
			const px = sh.fx + (tx - sh.fx) * k;
			const pz = sh.fz + (tz - sh.fz) * k;
			const py = y0 + (ty - y0) * k + h * 4 * k * (1 - k);
			dir.set(tx - sh.fx, ty - y0 + h * 4 * (1 - 2 * k), tz - sh.fz).normalize();
			q4.setFromUnitVectors(Z_AXIS, dir);
			if (sh.kind === 'stone' || sh.kind === 'fire') q4.setFromAxisAngle(UP, sh.t * 5);
			m4.compose(v3.set(px, py, pz), q4, s3.set(1, 1, 1));
			m.setMatrixAt(used[sh.kind]++, m4);
		}
		for (const k of KINDS) {
			flying[k].count = used[k];
			flying[k].instanceMatrix.needsUpdate = true;
		}
		let nf = 0;
		for (const p of siege.patches) {
			if (nf >= 30) break;
			const life = Math.min(1, p.t / 0.6) * (0.7 + 0.3 * Math.sin(t * 13 + p.id));
			m4.compose(v3.set(p.x, ground(p.x, p.z) + 0.2, p.z), q4.identity(), s3.set(p.r, 1, p.r));
			fires.setMatrixAt(nf, m4);
			fires.setColorAt(nf, col.setRGB(1 * life, 0.45 * life, 0.12 * life));
			nf++;
			if (Math.random() < sdt * 9) fx.sparks(at.set(p.x + (Math.random() - 0.5) * p.r, ground(p.x, p.z) + 0.5, p.z + (Math.random() - 0.5) * p.r), 3, '#ffa040');
		}
		fires.count = nf;
		fires.instanceMatrix.needsUpdate = true;
		if (fires.instanceColor) fires.instanceColor.needsUpdate = true;

		// the mound settling onto the wall, the snow falling round the view
		if (heap && heapRise < 1) {
			heapRise = Math.min(1, heapRise + dt * 0.45);
			heap.position.y = landHeight(heapAt.x, heapAt.z) - 1 - (1 - heapRise * heapRise * (3 - 2 * heapRise)) * 5;
		}
		if (snow) {
			snow.position.set(Math.round(focus.x), focus.y - 10, Math.round(focus.z));
			const a = snow.geometry.attributes.position as THREE.BufferAttribute;
			const arr = a.array as Float32Array;
			for (let i = 0; i < arr.length; i += 3) {
				arr[i + 1] -= dt * 1.7;
				arr[i] += Math.sin(t * 0.7 + i) * dt * 0.4;
				if (arr[i + 1] < 0) arr[i + 1] += SNOW_H;
			}
			a.needsUpdate = true;
		}

		// the three fronts named when seen from afar
		const farOut = orbit.dist > 320;
		for (const f of FRONTS) {
			marks[f].show(farOut);
			if (farOut) marks[f].set(ctx.t(FRONT[f].en, FRONT[f].ko));
		}

		hudT -= dt;
		if (dirty || hudT <= 0) {
			refresh();
			hudT = 0.3;
		}
	};

	if (siege.posts.some((p) => p.kind)) siege.posts.forEach((p) => emplace(p.id));
	refresh();
	if (!auto) hud.toast(L('Tap a ring on the wall to man a post', '성벽 위의 고리를 눌러 초소를 채우세요'), 4500);

	return {
		update,
		act(id, arg) {
			if (id === 'next') callNext();
			else if (id === 'fast') {
				fast = !fast;
				dirty = true;
			} else if (id === 'places') placesMenu();
			else if (id === 'place') {
				hud.set({ menu: null });
				if (typeof arg === 'string' && arg in P.views) jump(P.views[arg as PlaceId]);
			} else if (id === 'post') {
				if (arg == null) unchoose();
				else command(String(arg));
			}
		},
		debug: () => ({
			phase: siege.phase,
			wave: siege.wave,
			time: +siege.time.toFixed(1),
			supplies: siege.supplies,
			health: { ...siege.health },
			foes: siege.foes.length,
			engines: engines.size,
			shots: siege.shots.length,
			patches: siege.patches.length,
			kills: siege.kills,
			posts: siege.posts.filter((p) => p.kind).map((p) => `${p.id}:${p.kind}${p.level}`),
			figures: crowd.near,
			bodies: bodies.length,
			fast,
			chosen,
			focus: focus.toArray().map((v) => Math.round(v)),
			dist: Math.round(orbit.dist),
			yaw: +orbit.yaw.toFixed(2),
			pitch: +orbit.pitch.toFixed(2),
			/** Where a post is on the canvas, in CSS pixels (for a check that taps it). */
			where: (id: number) => {
				const sp = spots[id];
				const v = ctx.view();
				v3.set(sp.x, sp.y + 1.2, sp.z).project(camera);
				return [Math.round(((v3.x + 1) / 2) * v.w), Math.round(((1 - v3.y) / 2) * v.h)];
			}
		}),
		dispose() {
			for (const f of FRONTS) marks[f].remove();
			crowd.dispose();
			fx.dispose();
			for (const e of engines.values()) e.mesh.removeFromParent();
			for (const w of wrecks) w.mesh.removeFromParent();
			for (const em of placed) em?.group.removeFromParent();
			root.removeFromParent();
			for (const m of [rings, pins, banners, ladders, fires, ...Object.values(flying)]) m.dispose();
			stakes?.dispose();
			for (const o of own) o.dispose();
			if (shrub) {
				shrub.castShadow = shrub.userData.ansi.cast;
				shrub.count = shrub.userData.ansi.count;
			}
			sun.dispose();
			keepSite(site);
		}
	};
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);
