import * as THREE from 'three';
import type { CastFactory, SiteBuild, StageCast, StageDrive } from './build/types';

/**
 * Explore: walk any stage as one of the hall's characters (Heewon, 2026-12-09: "embody a character
 * from the attire page and explore the stage by running and climbing, like an open world"). No
 * game: run, jump, climb whatever stands, swim, and look about.
 *
 * The body is the games' actor (`makeActor`), dressed from the hall of dress. Collision is read off
 * the site itself, so every stage works without its own colliders: the ground is the site's height
 * field, and every solid mesh (walls, halls, steps, platforms; not trees, crowds, cloud or water) is
 * cut into triangles on a grid of 3 m cells. A ray down finds the floor, rays ahead at knee and chest
 * find walls; pushing into a wall climbs it, and at its top the body pulls itself over.
 */

export type ExploreInput = {
	/** Held keys, by `KeyboardEvent.code`. */
	keys: Set<string>;
	/** The touch stick: x right, y forward, each -1..1. */
	stick: { x: number; y: number };
	/** Camera yaw (radians, 0 looks toward -z), pitch (down is positive) and distance (metres). */
	yaw: number;
	pitch: number;
	dist: number;
	/** Set by a tap of the jump button; cleared when read. */
	jump: boolean;
	/** Set true to drop the body back where it started. */
	reset?: boolean;
};

export type ExploreState = { mode: 'ground' | 'air' | 'climb' | 'swim'; speed: number; height: number; x: number; y: number; z: number };

const MOVE = { radius: 0.32, step: 0.45, gravity: 22, jump: 7.2, walk: 2.4, run: 6.2, sprint: 11, climb: 2.1, swim: 2.2, swimDepth: 1.15 };
const CELL = 3;
/** Names of groups and meshes that are never stood on or run into. */
const SOFT = /^(ground|ground-chunk|far-ground|life|cloud-sea|cloud-puffs|mist|cover|forest|forest-era|lanterns|fleet|water|flag|tents|sky|goods)/;

type Grid = {
	pos: Float32Array;
	/** Unit normal per triangle. */
	nrm: Float32Array;
	cells: Map<number, number[]>;
	count: number;
};

const key = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);

/** The site's solid triangles, in world space, on a grid of cells. */
function buildGrid(root: THREE.Object3D, skip: THREE.Object3D): Grid {
	root.updateMatrixWorld(true);
	const tris: number[] = [];
	const a = new THREE.Vector3();
	const b = new THREE.Vector3();
	const c = new THREE.Vector3();
	const m = new THREE.Matrix4();
	const im = new THREE.Matrix4();
	const box = new THREE.Box3();
	const size = new THREE.Vector3();
	const e1 = new THREE.Vector3();
	const e2 = new THREE.Vector3();
	const weight = new Map<THREE.Object3D, number>();
	const tally = (o: THREE.Object3D): number => {
		const mesh = o as THREE.Mesh;
		let n = 0;
		if (mesh.isMesh && mesh.geometry?.attributes.position) n = ((mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3) * ((mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh).count : 1);
		for (const ch of o.children) n += tally(ch);
		weight.set(o, n);
		return n;
	};
	tally(root);
	const visit = (o: THREE.Object3D) => {
		if (o === skip || !o.visible || SOFT.test(o.name)) return;
		// a small thing finely made (a figure on its stand, a crown, a jar) is run into as its box
		if (o !== root && o.children.length && (weight.get(o) ?? 0) > 3000) {
			box.setFromObject(o);
			box.getSize(size);
			if (Math.max(size.x, size.y, size.z) < 4.5 && !box.isEmpty()) {
				addBox(box);
				return;
			}
		}
		const mesh = o as THREE.Mesh;
		if (mesh.isMesh && !(mesh as unknown as THREE.SkinnedMesh).isSkinnedMesh) addMesh(mesh);
		for (const ch of o.children) visit(ch);
	};
	const addMesh = (mesh: THREE.Mesh) => {
		const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
		if (mats.some((x) => !x || !x.visible || (x.transparent && x.opacity < 0.85) || x.depthWrite === false)) return;
		const geo = mesh.geometry;
		const p = geo.attributes.position as THREE.BufferAttribute | undefined;
		if (!p) return;
		const idx = geo.index;
		const n = idx ? idx.count : p.count;
		const inst = (mesh as THREE.InstancedMesh).isInstancedMesh ? (mesh as THREE.InstancedMesh) : null;
		const copies = inst ? inst.count : 1;
		// a forest or a crowd drawn as instances is not a wall to run into
		if (inst && (copies > 600 || (n / 3) * copies > 400_000)) return;
		if (!geo.boundingBox) geo.computeBoundingBox();
		const fine = (n / 3) * copies > 20_000;
		for (let k = 0; k < copies; k++) {
			if (inst) {
				inst.getMatrixAt(k, im);
				m.multiplyMatrices(mesh.matrixWorld, im);
			} else m.copy(mesh.matrixWorld);
			/*
			 * A small, finely made thing (a figure on its stand, a crown, a jar) is run into as its box:
			 * the hall of dress alone holds millions of triangles, and a box is all a body needs of a statue.
			 */
			if (n / 3 > 1500) {
				box.copy(geo.boundingBox!).applyMatrix4(m);
				box.getSize(size);
				if (Math.max(size.x, size.y, size.z) < 14) {
					addBox(box);
					continue;
				}
			}
			for (let t = 0; t + 2 < n; t += 3) {
				const i0 = idx ? idx.getX(t) : t;
				const i1 = idx ? idx.getX(t + 1) : t + 1;
				const i2 = idx ? idx.getX(t + 2) : t + 2;
				a.fromBufferAttribute(p, i0).applyMatrix4(m);
				b.fromBufferAttribute(p, i1).applyMatrix4(m);
				c.fromBufferAttribute(p, i2).applyMatrix4(m);
				// in a large, finely cut mesh (a row of robed figures fused into one) the fine cuts are no floor and no wall
				if (fine) {
					e1.subVectors(b, a);
					e2.subVectors(c, a);
					if (e1.cross(e2).lengthSq() < 4 * 0.004 ** 2 * 4) continue;
				}
				tris.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
			}
		}
	};
	function addBox(bx: THREE.Box3) {
		const { min: lo, max: hi } = bx;
		const v = (i: number) => [i & 1 ? hi.x : lo.x, i & 2 ? hi.y : lo.y, i & 4 ? hi.z : lo.z];
		// six faces, two triangles each, wound outward
		const faces = [
			[0, 2, 6, 4], [1, 5, 7, 3], [0, 4, 5, 1], [2, 3, 7, 6], [0, 1, 3, 2], [4, 6, 7, 5]
		];
		for (const [p, q, r, w] of faces) tris.push(...v(p), ...v(q), ...v(r), ...v(p), ...v(r), ...v(w));
	}
	visit(root);
	const count = tris.length / 9;
	const pos = new Float32Array(tris);
	const nrm = new Float32Array(count * 3);
	const cells = new Map<number, number[]>();
	for (let t = 0; t < count; t++) {
		const o = t * 9;
		e1.set(pos[o + 3] - pos[o], pos[o + 4] - pos[o + 1], pos[o + 5] - pos[o + 2]);
		e2.set(pos[o + 6] - pos[o], pos[o + 7] - pos[o + 1], pos[o + 8] - pos[o + 2]);
		e1.cross(e2);
		const len = e1.length();
		if (len < 1e-8) continue;
		e1.divideScalar(len);
		nrm[t * 3] = e1.x;
		nrm[t * 3 + 1] = e1.y;
		nrm[t * 3 + 2] = e1.z;
		const x0 = Math.min(pos[o], pos[o + 3], pos[o + 6]);
		const x1 = Math.max(pos[o], pos[o + 3], pos[o + 6]);
		const z0 = Math.min(pos[o + 2], pos[o + 5], pos[o + 8]);
		const z1 = Math.max(pos[o + 2], pos[o + 5], pos[o + 8]);
		const i0 = Math.floor(x0 / CELL);
		const i1 = Math.floor(x1 / CELL);
		const j0 = Math.floor(z0 / CELL);
		const j1 = Math.floor(z1 / CELL);
		// a sheet larger than a field (a far backdrop, a sky dome) is scenery, not a floor
		if ((i1 - i0 + 1) * (j1 - j0 + 1) > 6000) continue;
		for (let i = i0; i <= i1; i++)
			for (let j = j0; j <= j1; j++) {
				const k = key(i, j);
				let cell = cells.get(k);
				if (!cell) cells.set(k, (cell = []));
				cell.push(t);
			}
	}
	return { pos, nrm, cells, count };
}

/** The highest floor under (x, z) no higher than `top`, or -Infinity. Steep faces are not floors. */
function floorAt(g: Grid, x: number, z: number, top: number): number {
	const cell = g.cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
	if (!cell) return -Infinity;
	let best = -Infinity;
	const P = g.pos;
	for (const t of cell) {
		if (Math.abs(g.nrm[t * 3 + 1]) < 0.35) continue;
		const o = t * 9;
		const ax = P[o], az = P[o + 2], bx = P[o + 3], bz = P[o + 5], cx = P[o + 6], cz = P[o + 8];
		const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
		if (Math.abs(d) < 1e-9) continue;
		const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d;
		const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
		const w = 1 - u - v;
		if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
		const y = u * P[o + 1] + v * P[o + 4] + w * P[o + 7];
		if (y <= top && y > best) best = y;
	}
	return best;
}

const hitN = new THREE.Vector3();
/** Nearest wall along a level ray from (x, y, z) heading (dx, dz) within `len`: its distance, or Infinity; the face's normal goes to `hitN`. */
function wallAt(g: Grid, x: number, y: number, z: number, dx: number, dz: number, len: number): number {
	let best = Infinity;
	const seen = new Set<number>();
	const steps = Math.max(1, Math.ceil(len / CELL) + 1);
	const P = g.pos;
	for (let s = 0; s <= steps; s++) {
		const px = x + (dx * len * s) / steps;
		const pz = z + (dz * len * s) / steps;
		for (const [oi, oj] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
			const cell = g.cells.get(key(Math.floor(px / CELL) + oi, Math.floor(pz / CELL) + oj));
			if (!cell) continue;
			for (const t of cell) {
				if (seen.has(t)) continue;
				seen.add(t);
				const ny = g.nrm[t * 3 + 1];
				if (Math.abs(ny) > 0.75) continue;
				const o = t * 9;
				// Möller–Trumbore, the ray level
				const e1x = P[o + 3] - P[o], e1y = P[o + 4] - P[o + 1], e1z = P[o + 5] - P[o + 2];
				const e2x = P[o + 6] - P[o], e2y = P[o + 7] - P[o + 1], e2z = P[o + 8] - P[o + 2];
				const px2 = -e2y * dz, py2 = dz * e2x - dx * e2z, pz2 = dx * e2y;
				const det = e1x * px2 + e1y * py2 + e1z * pz2;
				if (Math.abs(det) < 1e-9) continue;
				const inv = 1 / det;
				const tx = x - P[o], ty = y - P[o + 1], tz = z - P[o + 2];
				const u = (tx * px2 + ty * py2 + tz * pz2) * inv;
				if (u < 0 || u > 1) continue;
				const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x;
				const v = (dx * qx + dz * qz) * inv;
				if (v < 0 || u + v > 1) continue;
				const d = (e2x * qx + e2y * qy + e2z * qz) * inv;
				if (d >= 0 && d < best && d <= len) {
					best = d;
					hitN.set(g.nrm[t * 3], ny, g.nrm[t * 3 + 2]);
				}
			}
		}
	}
	return best;
}

/**
 * A cast that is one person: the visitor's body. `drive` is the stage camera, steered from here;
 * `input` is read every frame; `start` gives the spot to begin on, from the site as it stands.
 */
export function exploreCast(who: string, input: ExploreInput, drive: StageDrive, start: (b: SiteBuild) => [number, number], onState?: (s: ExploreState) => void): CastFactory {
	return (site: SiteBuild): StageCast => {
		const group = new THREE.Group();
		group.name = 'explorer';
		let actor: import('$lib/games/cast/actor').Actor | null = null;
		let gone = false;
		let grid: Grid = { pos: new Float32Array(), nrm: new Float32Array(), cells: new Map(), count: 0 };
		let gridAt = -1;
		void import('$lib/games/cast/actor').then(({ makeActor }) => {
			if (gone) return;
			actor = makeActor(who, { weapon: 'hip' });
			actor.root.traverse((o) => {
				o.castShadow = true;
				o.frustumCulled = false;
			});
			group.add(actor.root);
		});

		const [sx, sz] = start(site);
		const ground = (x: number, z: number, top: number) => {
			const h = site.height(x, z);
			const f = grid.count ? floorAt(grid, x, z, top) : -Infinity;
			return Math.max(h, f);
		};
		const body = { x: sx, y: 0, z: sz, vy: 0, yaw: 0, mode: 'air' as ExploreState['mode'], push: 0, speed: 0, land: 0 };
		const place = () => {
			body.x = sx;
			body.z = sz;
			body.y = ground(sx, sz, 1e6) + 0.05;
			body.vy = 0;
			body.mode = 'air';
		};
		place();
		const eye = new THREE.Vector3();
		const cam = new THREE.Vector3();
		let clock = 0;
		let lastY = body.y;

		function step(dt: number) {
			const k = input.keys;
			const fw = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + input.stick.y;
			const rt = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + input.stick.x;
			const mag = Math.min(1, Math.hypot(fw, rt));
			const jump = k.has('Space') || input.jump;
			input.jump = false;
			const sprint = k.has('ShiftLeft') || k.has('ShiftRight');
			const slow = k.has('AltLeft') || k.has('ControlLeft');
			// the camera's forward on the ground: yaw 0 looks toward -z
			const cfx = -Math.sin(input.yaw);
			const cfz = -Math.cos(input.yaw);
			let wx = 0;
			let wz = 0;
			if (mag > 0.05) {
				wx = (cfx * fw - cfz * rt) / Math.max(1, Math.hypot(fw, rt));
				wz = (cfz * fw + cfx * rt) / Math.max(1, Math.hypot(fw, rt));
			}
			const wl = Math.hypot(wx, wz);
			const water = site.water(body.x, body.z);
			const floor = ground(body.x, body.z, body.y + MOVE.step);

			if (body.mode === 'climb') {
				const fx = Math.sin(body.yaw);
				const fz = Math.cos(body.yaw);
				const into = wl > 0.1 ? (wx * fx + wz * fz) / wl : 0;
				if (jump) {
					// kick off the wall
					body.mode = 'air';
					body.vy = MOVE.jump * 0.7;
					body.x -= fx * 0.5;
					body.z -= fz * 0.5;
					body.yaw += Math.PI;
					return;
				}
				if (into < 0.2) {
					body.mode = 'air';
					body.vy = 0;
					return;
				}
				body.y += MOVE.climb * (sprint ? 1.6 : 1) * dt;
				body.speed = 0;
				const chest = wallAt(grid, body.x, body.y + 1.2, body.z, fx, fz, MOVE.radius + 0.6);
				const knee = wallAt(grid, body.x, body.y + 0.3, body.z, fx, fz, MOVE.radius + 0.6);
				if (chest === Infinity && knee === Infinity) {
					// over the top: pull up onto whatever is there
					const nx = body.x + fx * (MOVE.radius + 0.5);
					const nz = body.z + fz * (MOVE.radius + 0.5);
					const top = ground(nx, nz, body.y + 1.5);
					body.x = nx;
					body.z = nz;
					body.y = Math.max(top, body.y);
					body.mode = 'ground';
					body.vy = 0;
				} else if (chest !== Infinity) {
					// keep to the face as it leans
					body.yaw = Math.atan2(-hitN.x, -hitN.z);
					const gap = chest - MOVE.radius;
					body.x += fx * gap * 0.5;
					body.z += fz * gap * 0.5;
				}
				return;
			}

			// level movement
			const swim = water != null && water - floor > MOVE.swimDepth;
			const top = swim ? MOVE.swim * (sprint ? 1.8 : 1) : slow ? MOVE.walk : sprint ? MOVE.sprint : MOVE.run;
			const want = top * mag;
			body.speed += (want - body.speed) * Math.min(1, dt * (body.mode === 'air' ? 2 : 9));
			if (wl > 0.1) {
				const turn = Math.atan2(wx, wz);
				let d = turn - body.yaw;
				d = Math.atan2(Math.sin(d), Math.cos(d));
				body.yaw += d * Math.min(1, dt * 12);
			}
			let mx = 0;
			let mz = 0;
			if (wl > 0.1) {
				mx = (wx / wl) * body.speed * dt;
				mz = (wz / wl) * body.speed * dt;
			}
			const ml = Math.hypot(mx, mz);
			let pushing = false;
			if (ml > 1e-5 && grid.count) {
				const dx = mx / ml;
				const dz = mz / ml;
				let blocked = Infinity;
				let n: THREE.Vector3 | null = null;
				for (const h of [0.55, 1.25]) {
					const d = wallAt(grid, body.x, body.y + h, body.z, dx, dz, ml + MOVE.radius);
					if (d < blocked) {
						blocked = d;
						n = hitN.clone();
					}
				}
				if (blocked < Infinity && n) {
					// slide along the face
					const hx = n.x;
					const hz = n.z;
					const hl = Math.hypot(hx, hz) || 1;
					const ux = hx / hl;
					const uz = hz / hl;
					const dot = mx * ux + mz * uz;
					if (dot < 0) {
						mx -= dot * ux;
						mz -= dot * uz;
					}
					// facing the wall squarely: a climb
					pushing = dot < -ml * 0.6;
				}
			}
			if (pushing && body.mode !== 'air' && !swim) {
				body.push += dt;
				if (body.push > 0.22) {
					body.mode = 'climb';
					body.push = 0;
					body.vy = 0;
					return;
				}
			} else body.push = 0;

			const nx = body.x + mx;
			const nz = body.z + mz;
			const nf = ground(nx, nz, body.y + MOVE.step);
			// the land itself is never too steep to go up: a steep face is scrambled
			body.x = nx;
			body.z = nz;

			if (swim) {
				body.mode = 'swim';
				const surf = (water as number) - MOVE.swimDepth;
				body.y += (surf - body.y) * Math.min(1, dt * 6);
				body.vy = 0;
				if (jump && water! - nf < MOVE.swimDepth + 0.3) body.vy = MOVE.jump * 0.6;
				return;
			}
			if (body.mode === 'swim') body.mode = 'ground';

			if (body.mode === 'ground') {
				if (jump) {
					body.mode = 'air';
					body.vy = MOVE.jump;
				} else if (nf < body.y - 0.6) {
					body.mode = 'air';
					body.vy = 0;
				} else {
					body.y = nf;
					body.vy = 0;
				}
			}
			if (body.mode === 'air') {
				body.vy -= MOVE.gravity * dt;
				body.y += body.vy * dt;
				const under = ground(body.x, body.z, body.y + MOVE.step);
				if (body.y <= under) {
					body.land = -body.vy;
					body.y = under;
					body.vy = 0;
					body.mode = 'ground';
				}
			}
		}

		const pose: Record<string, number> = { wx: 0, ox: 0, we: 0.5, oe: 0.5, hipW: 0, hipO: 0, kneeW: 0.8, kneeO: 0.8, pitch: -0.05, bob: 0 };
		return {
			group,
			tick(t, dt) {
				const d = Math.min(0.05, dt);
				clock += d;
				// the grid is cut once the site stands still: its walls have risen by then
				if (gridAt < 0 && clock > 0.4) {
					gridAt = clock;
					const t0 = performance.now();
					grid = buildGrid(site.root, group);
					if (import.meta.env.DEV) console.info(`explore: ${grid.count} triangles, ${grid.cells.size} cells, ${(performance.now() - t0).toFixed(0)} ms`);
					const y = ground(body.x, body.z, body.y + 40);
					if (y > body.y) body.y = y;
				}
				if (input.reset) {
					input.reset = false;
					place();
				}
				// a few small steps, so a sprint never passes through a thin wall
				const n = Math.ceil(d / 0.017);
				for (let i = 0; i < n; i++) step(d / n);
				group.position.set(body.x, body.y, body.z);
				if (actor) {
					actor.root.rotation.y = body.yaw;
					if (body.mode === 'climb') {
						const s = Math.sin(clock * 7);
						pose.wx = -2.55 + 0.45 * s;
						pose.ox = -2.55 - 0.45 * s;
						pose.hipW = -0.9 + 0.5 * s;
						pose.hipO = -0.9 - 0.5 * s;
						pose.kneeW = 1.3 - 0.4 * s;
						pose.kneeO = 1.3 + 0.4 * s;
						actor.stance(pose as Parameters<typeof actor.stance>[0]);
						actor.update(d, { speed: 0 });
					} else {
						actor.stance(null);
						const air = body.mode === 'air' ? (body.vy > 0 ? 1 : -1) : 0;
						actor.update(d, { speed: body.speed, air, swim: body.mode === 'swim', land: body.land });
						body.land = 0;
					}
				}
				// the camera: behind and above, never under the ground or through a wall
				const h = actor?.height ?? 1.7;
				lastY += (body.y - lastY) * Math.min(1, d * 10);
				eye.set(body.x, lastY + h * 0.9, body.z);
				const cp = Math.cos(input.pitch);
				let dist = input.dist;
				const bx = Math.sin(input.yaw) * cp;
				const bz = Math.cos(input.yaw) * cp;
				const by = Math.sin(input.pitch);
				if (grid.count) {
					const hl = Math.hypot(bx, bz) || 1;
					const w = wallAt(grid, eye.x, eye.y, eye.z, bx / hl, bz / hl, dist * hl);
					if (w < Infinity) dist = Math.max(0.8, w / hl - 0.3);
				}
				cam.set(eye.x + bx * dist, eye.y + by * dist, eye.z + bz * dist);
				const floor = site.height(cam.x, cam.z) + 0.4;
				if (cam.y < floor) cam.y = floor;
				drive.on = true;
				drive.pos[0] = cam.x;
				drive.pos[1] = cam.y;
				drive.pos[2] = cam.z;
				drive.target[0] = eye.x;
				drive.target[1] = eye.y;
				drive.target[2] = eye.z;
				drive.near = 0.1;
				onState?.({ mode: body.mode, speed: body.speed, height: body.y, x: body.x, y: body.y, z: body.z });
				void t;
			},
			act() {},
			dispose() {
				gone = true;
				drive.on = false;
				actor?.dispose();
				actor = null;
			}
		};
	};
}

/** Who can be worn: every figure the hall of dress lends to a game, with its name. */
export async function wearable(): Promise<{ id: string; en: string; ko: string }[]> {
	const { castAll, castLook } = await import('$lib/games/cast/kits');
	return castAll()
		.map((id) => {
			const l = castLook(id);
			return l ? { id, en: l.name.en, ko: l.name.ko } : null;
		})
		.filter((x): x is { id: string; en: string; ko: string } => !!x);
}
