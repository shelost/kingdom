import * as THREE from 'three';
import { makeActor, type Actor } from '../cast/actor';
import { STANCES, type Pose } from '../cast/moves';
import type { Dress } from '$lib/walk/figure';
import { along, slide, type Person, type Town } from './town';
import { CLOTH_COLORS, type Things } from './things';

/**
 * The people of the square on their feet. Each is a plain figure of the hall's kit, cheap enough for
 * forty (shared materials), carrying the wares of their trade. Walkers keep their rounds, sellers mind
 * their stalls, pairs talk, elders sit by the well and one prays at the cairn, children run round in
 * circles. When the reaper passes they part a little without knowing why. The five the warrant means
 * have figures of their own, so they can go pale.
 */

/** Hemp, undyed and dyed: the commoners' cloths. The old wear white. */
export const ROBES = ['#d8cdb4', '#c4b593', '#4a5876', '#7a5b3d', '#8c4b32', '#6f775c', '#b08a4a', '#9a8f7a'];
const WHITES = ['#efeadf', '#e3dccb'];
/** The smith's leather-brown, never as dark as the reaper's black. */
const SOOT = '#6a4a33';
const MONK = '#8b8378';

/** An old body: the back bent, the head lifted to see where it goes. */
const STOOP: Pose = { pitch: 0.34, headX: -0.3 };
const SIT_OLD: Pose = { ...STANCES.sit, pitch: 0.2 };
/** On the knees before the cairn, palms together. */
const PRAY: Pose = { ...STANCES.kneel, wx: -0.62, we: 1.35, wt: 0.65, wz: -0.05, ox: -0.62, oe: 1.35, ot: 0.65, oz: -0.05 };

export type Live = {
	p: Person;
	actor: Actor;
	/** Where the round or the spot puts them, before any parting. */
	bx: number;
	bz: number;
	byaw: number;
	/** Parted from the reaper's way. */
	ox: number;
	oz: number;
	/** Where they are now, and which way they face. */
	x: number;
	z: number;
	yaw: number;
	u: number;
	dir: 1 | -1;
	/** Stopped while the rite is read over them. */
	hold: boolean;
	/** Called: the reaper's to lead, moved by the game. */
	taken: boolean;
	/** Turned away after a wrong name: seconds left with their back to him, and which way that is. */
	away: number;
	awayYaw: number;
	/** Seconds until a seller points at the wares, or the one at the cairn bows. */
	next: number;
	speed: number;
};

export type Folk = {
	live: Live[];
	update(dt: number, t: number, reaper: { x: number; z: number; yaw: number; speed: number }): void;
	/** A wrong name read over someone: they shiver and turn their back. */
	turnAway(id: number, fromX: number, fromZ: number): void;
	dispose(): void;
};

function dressOf(p: Person): Dress {
	const old = p.band === 'old';
	const r = (k: number) => {
		const s = Math.sin(p.seed * 12.9898 + k * 78.233) * 43758.5453;
		return s - Math.floor(s);
	};
	if (p.trade === 'monk') return { kind: 'monk', robe: MONK, height: old ? 1.64 : 1.7, grey: old };
	const robe = old ? WHITES[p.cloth % 2] : p.trade === 'smith' ? SOOT : ROBES[p.cloth];
	if (p.sex === 'f')
		return {
			kind: 'lady',
			robe,
			trim: old ? '#d7d0bf' : '#efe7d6',
			skirt: old ? WHITES[(p.cloth + 1) % 2] : ROBES[(p.cloth + 3) % ROBES.length],
			height: old ? 1.52 : 1.56 + r(1) * 0.06,
			grey: old
		};
	return {
		kind: 'servant',
		robe,
		legs: old ? WHITES[(p.cloth + 1) % 2] : p.trade === 'smith' ? '#5a4636' : ROBES[(p.cloth + 5) % ROBES.length],
		hem: -0.3,
		height: old ? 1.64 : 1.66 + r(2) * 0.08,
		beard: old || r(3) < 0.45,
		grey: old
	};
}

const ball = new THREE.Vector3();
/** Only the larger parts of a figure throw a shadow: a robe does, an eyebrow need not. */
function castBig(root: THREE.Object3D, min: number) {
	root.updateWorldMatrix(true, true);
	root.traverse((o) => {
		const mesh = o as THREE.Mesh;
		if (!mesh.isMesh) return;
		const g = mesh.geometry;
		if (!g.boundingSphere) g.computeBoundingSphere();
		mesh.getWorldScale(ball);
		mesh.castShadow = (g.boundingSphere?.radius ?? 0) * Math.abs(ball.x) > min;
	});
}

/** `shade`: how large a part of a figure must be (bounding radius, metres) to throw a shadow. */
export function makeFolk(scene: THREE.Scene, town: Town, things: Things, shade: number): Folk {
	const targets = new Set(town.warrant.map((l) => l.target));
	const live: Live[] = [];
	const mine: THREE.Object3D[] = [];

	for (const p of town.people) {
		const child = p.band === 'child';
		const scale = child ? 0.6 + (p.seed % 7) * 0.012 : undefined;
		// wares a little larger than life, so a trade reads from mid zoom
		const s = child ? 0.95 : 1.3;
		const arm =
			p.trade === 'fisher'
				? { kind: 'sword' as const, make: () => things.make('fish', { scale: s }) }
				: p.trade === 'smith'
					? { kind: 'pole' as const, make: () => things.make('hammer', { scale: s }) }
					: p.trade === 'farmer'
						? { kind: 'pole' as const, make: () => things.make('hoe', { scale: s }) }
						: p.trade === 'monk' && !child
							? { kind: 'staff' as const, make: () => things.make('staff') }
							: undefined;
		const actor = makeActor(dressOf(p), { crowd: !targets.has(p.id), seed: p.seed, scale, weapon: arm ? 'hand' : 'none', arm });
		const k = actor.sockets;
		const hang = (o: THREE.Object3D, at: THREE.Object3D, x: number, y: number, z: number, rx = 0, rz = 0) => {
			o.position.set(x, y, z);
			o.rotation.set(rx, 0, rz);
			at.add(o);
			mine.push(o);
		};
		if (p.trade === 'potter') hang(things.make('jar', { scale: s }), k.back, 0, -0.16, -0.21 * s);
		if (p.trade === 'fisher') hang(things.make('net', { scale: s }), k.back, 0, 0.04, -0.13 * s);
		if (p.trade === 'weaver') {
			const bolt = things.make('cloth', { color: CLOTH_COLORS[p.cloth % CLOTH_COLORS.length], scale: s });
			// a woman carries the bolt on her head; a man across his back
			if (p.sex === 'f') hang(bolt, k.head, 0, 0.32, 0, 0, 0);
			else hang(bolt, k.back, 0, 0.02, -0.14, 0, 0.7);
		}
		if (p.trade === 'farmer') hang(things.make('hat', { scale: child ? 1 : 1.15 }), k.head, 0, 0.215, 0.01, -0.08);

		const pose: Pose | null = p.mode === 'pray' ? PRAY : p.mode === 'sit' ? SIT_OLD : p.band === 'old' ? STOOP : null;
		actor.stance(pose);
		actor.root.position.set(p.x, 0, p.z);
		actor.root.rotation.y = p.yaw;
		castBig(actor.root, shade);
		scene.add(actor.root);
		live.push({ p, actor, bx: p.x, bz: p.z, byaw: p.yaw, ox: 0, oz: 0, x: p.x, z: p.z, yaw: p.yaw, u: p.u, dir: p.dir, hold: false, taken: false, away: 0, awayYaw: 0, next: 2 + (p.seed % 9), speed: 0 });
	}

	const at = { x: 0, z: 0, yaw: 0 };
	const pushed = { x: 0, z: 0 };
	const turn = (a: number, b: number, k: number) => {
		let d = b - a;
		d = Math.atan2(Math.sin(d), Math.cos(d));
		return a + d * Math.min(1, k);
	};

	return {
		live,
		update(dt, t, reaper) {
			const fx = Math.sin(reaper.yaw);
			const fz = Math.cos(reaper.yaw);
			const reach = 1.5 + Math.min(1.3, reaper.speed * 0.22);
			for (const L of live) {
				if (L.taken) continue;
				const p = L.p;
				let want = p.mode === 'walk' || p.mode === 'play' ? L.byaw : p.yaw;
				let moving = 0;
				if (!L.hold) {
					if (p.mode === 'walk' && L.away <= 0) {
						L.u += L.dir * p.speed * dt;
						along(p.route, L.u, at);
						L.bx = at.x;
						L.bz = at.z;
						L.byaw = L.dir > 0 ? at.yaw : at.yaw + Math.PI;
						want = L.byaw;
						moving = p.speed;
					} else if (p.mode === 'play') {
						L.u += (L.dir * p.speed * dt) / 1.3;
						L.bx = p.x + Math.cos(L.u) * 1.3;
						L.bz = p.z + Math.sin(L.u) * 1.3;
						L.byaw = Math.atan2(-Math.sin(L.u) * L.dir, Math.cos(L.u) * L.dir);
						want = L.byaw;
						moving = p.speed;
					}
				}
				if (L.away > 0) {
					L.away -= dt;
					// back turned to where the cold came from; a walker then goes off the other way round
					want = L.awayYaw;
				}
				// the reaper's way: those ahead of him and near step aside, not knowing why
				const dx = L.x - reaper.x;
				const dz = L.z - reaper.z;
				const d = Math.hypot(dx, dz);
				if (d < reach && reaper.speed > 0.3 && !L.hold && p.mode !== 'sit' && p.mode !== 'pray') {
					const ahead = (dx * fx + dz * fz) / (d || 1);
					if (ahead > -0.2) {
						const side = dx * fz - dz * fx >= 0 ? 1 : -1;
						const k = (1 - d / reach) * (1.2 + reaper.speed * 0.35) * dt;
						L.ox += fz * side * k;
						L.oz += -fx * side * k;
					}
				}
				const relax = Math.min(1, dt * 0.7);
				L.ox -= L.ox * relax;
				L.oz -= L.oz * relax;
				const ol = Math.hypot(L.ox, L.oz);
				if (ol > 1.4) {
					L.ox *= 1.4 / ol;
					L.oz *= 1.4 / ol;
				}
				slide(L.bx + L.ox, L.bz + L.oz, 0.3, pushed);
				const step = Math.hypot(pushed.x - L.x, pushed.z - L.z);
				L.x = pushed.x;
				L.z = pushed.z;
				L.speed = L.hold ? 0 : Math.max(moving, dt > 0 ? step / dt : 0);
				if (L.speed < 0.15) L.speed = 0;
				L.yaw = turn(L.yaw, want, dt * (L.away > 0 ? 3 : 6));
				L.actor.root.position.set(L.x, 0, L.z);
				L.actor.root.rotation.y = L.yaw;

				// small business: a seller points at the wares, the one at the cairn bows, children never stop
				L.next -= dt;
				if (L.next <= 0 && !L.hold) {
					if (p.mode === 'pray') L.actor.play('bow', { speed: 0.55 });
					else if (p.mode === 'stall' && p.trade !== 'monk') L.actor.play('point', { speed: 0.8 });
					L.next = p.mode === 'pray' ? 5 + (p.seed % 3) : 6 + (p.seed % 7);
				}
				const talk = p.mode === 'talk' && Math.sin(t * 0.55 + p.seed) > 0;
				L.actor.update(dt, { speed: L.speed, talk });
			}
		},
		turnAway(id, fromX, fromZ) {
			const L = live[id];
			L.hold = false;
			L.away = 6;
			L.awayYaw = Math.atan2(L.x - fromX, L.z - fromZ);
			if (L.p.mode === 'walk') {
				// and go off round the other way
				L.dir = (L.dir * -1) as 1 | -1;
				L.away = 1.6;
			}
		},
		dispose() {
			for (const L of live) L.actor.dispose();
			for (const o of mine) o.removeFromParent();
		}
	};
}
