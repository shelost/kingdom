import * as THREE from 'three';
import { makeActor, type Actor } from '../cast/actor';
import { plainBow, plainSpear } from '../cast/kits';
import type { ClipName, StanceName } from '../cast/moves';
import { GOG, TANG, soldierGeometry } from './models';

/**
 * Everyone on the field. The few nearest the camera are the hall's own figures (Tang in the
 * mingguang coat with spear and amber shield, Goguryeo archers and crews in red and black); the rest
 * are one instanced stand-in per army, painted in the same colours, so the siege can field sixty
 * attackers and the whole wall's defenders in a handful of draw calls.
 */

export type Role = 'foot' | 'archer' | 'crew';
export type Mode = 'walk' | 'stand' | 'climb' | 'aim' | 'work';

/** One person this frame. `act` counts their strokes: when it changes, they strike, shoot or throw. */
export type Body = { key: number; role: Role; x: number; y: number; z: number; yaw: number; speed: number; mode: Mode; act: number };

const ID: Record<Role, string> = { foot: 'tang-mingguang', archer: 'goguryeo-infantry', crew: 'goguryeo-guard' };
const STANCE: Record<Mode, StanceName | null> = { walk: null, stand: 'guard', climb: 'hail', aim: 'aim', work: 'ready' };
const STROKE: Record<Role, ClipName> = { foot: 'thrust', archer: 'shoot', crew: 'throw' };

type Held = { actor: Actor; role: Role; key: number; act: number; mode: Mode | null; seen: number };

export type Crowd = {
	/** Place everyone; `n` bodies of `bodies` are live this frame. */
	update(bodies: Body[], n: number, camera: THREE.Camera, dt: number, t: number): void;
	/** Someone fell: a figure close by falls and fades to ink; returns false if they were a stand-in. */
	fall(key: number): boolean;
	readonly near: number;
	dispose(): void;
};

export function makeCrowd(scene: THREE.Scene, o: { near: number; reach: number; shadows: boolean }): Crowd {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.05 });
	const geo = { tang: soldierGeometry('tang'), gog: soldierGeometry('gog') };
	const far = { tang: new THREE.InstancedMesh(geo.tang, mat, 110), gog: new THREE.InstancedMesh(geo.gog, mat, 70) };
	for (const m of [far.tang, far.gog]) {
		m.count = 0;
		m.frustumCulled = false;
		m.castShadow = o.shadows;
		m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
		scene.add(m);
	}

	// the amber shield every near Tang figure carries on the off arm (the hall's kit has none)
	const shieldGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.05, 16).rotateX(Math.PI / 2);
	const shieldMat = new THREE.MeshStandardMaterial({ color: TANG.shield, roughness: 0.55 });
	const bossGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.09, 10).rotateX(Math.PI / 2);
	const bossMat = new THREE.MeshStandardMaterial({ color: TANG.boss, roughness: 0.35, metalness: 0.6 });

	const pools: Record<Role, Actor[]> = { foot: [], archer: [], crew: [] };
	const held = new Map<number, Held>();
	const dying: { h: Held; t: number }[] = [];
	const all: Actor[] = [];
	let seed = 1;

	const make = (role: Role): Actor => {
		const a =
			role === 'foot'
				? makeActor(ID.foot, { arm: { kind: 'pole', make: (m) => plainSpear(m, 2.4, TANG.tassel) }, seed: seed++ })
				: role === 'archer'
					? makeActor(ID.archer, { arm: { kind: 'bow', make: (m) => plainBow(m, GOG.bow) }, seed: seed++ })
					: makeActor(ID.crew, { weapon: 'none', seed: seed++ });
		if (role === 'foot') {
			const shield = new THREE.Mesh(shieldGeo, shieldMat);
			const boss = new THREE.Mesh(bossGeo, bossMat);
			boss.position.z = 0.04;
			shield.add(boss);
			shield.name = 'ansi-shield';
			shield.position.set(0.04, -0.05, 0.1);
			a.sockets.off.add(shield);
		}
		a.root.traverse((m) => {
			if ((m as THREE.Mesh).isMesh) m.castShadow = o.shadows;
		});
		all.push(a);
		return a;
	};
	const take = (role: Role) => {
		const a = pools[role].pop() ?? make(role);
		a.ink(0);
		a.stop();
		scene.add(a.root);
		return a;
	};
	const give = (h: Held) => {
		h.actor.root.removeFromParent();
		pools[h.role].push(h.actor);
	};
	// make a few ahead, so the first close look does not stall
	for (const [role, k] of [
		['foot', Math.ceil(o.near * 0.5)],
		['archer', Math.ceil(o.near * 0.3)],
		['crew', Math.ceil(o.near * 0.2)]
	] as [Role, number][])
		for (let i = 0; i < k; i++) pools[role].push(make(role));

	const order: number[] = [];
	let dist = new Float32Array(256);
	const m4 = new THREE.Matrix4();
	const q = new THREE.Quaternion();
	const p = new THREE.Vector3();
	const s = new THREE.Vector3(1, 1, 1);
	const up = new THREE.Vector3(0, 1, 0);
	let frame = 0;

	return {
		get near() {
			return held.size;
		},
		update(bodies, n, camera, dt, t) {
			frame++;
			if (dist.length < n) dist = new Float32Array(n * 2);
			order.length = n;
			const c = camera.position;
			for (let i = 0; i < n; i++) {
				const b = bodies[i];
				dist[i] = (b.x - c.x) ** 2 + (b.y - c.y) ** 2 + (b.z - c.z) ** 2;
				order[i] = i;
			}
			order.sort((a, b) => dist[a] - dist[b]);
			const r2 = o.reach * o.reach;
			// the nearest get the hall's figures; one already held keeps its figure a little past the line
			let given = 0;
			for (let k = 0; k < n; k++) {
				const i = order[k];
				const b = bodies[i];
				const h = held.get(b.key);
				const keep = h && h.role === b.role && dist[i] < r2 * 1.3 && k < o.near + 3;
				if (keep || (given < o.near && dist[i] < r2)) {
					if (h && h.role === b.role) h.seen = frame;
					else {
						if (h) {
							give(h);
							held.delete(b.key);
						}
						if (given >= o.near) continue;
						held.set(b.key, { actor: take(b.role), role: b.role, key: b.key, act: b.act, mode: null, seen: frame });
					}
					given++;
				}
			}
			for (const [key, h] of held) {
				if (h.seen === frame) continue;
				give(h);
				held.delete(key);
			}
			let nt = 0;
			let ng = 0;
			for (let i = 0; i < n; i++) {
				const b = bodies[i];
				const h = held.get(b.key);
				if (h) {
					const a = h.actor;
					a.root.position.set(b.x, b.y, b.z);
					a.root.rotation.y = b.yaw;
					if (h.mode !== b.mode) {
						h.mode = b.mode;
						a.stance(STANCE[b.mode]);
					}
					if (h.act !== b.act) {
						h.act = b.act;
						a.play(b.mode === 'walk' ? 'swingLow' : STROKE[b.role], { speed: b.role === 'archer' ? 1.6 : 1.2 });
					}
					a.update(dt, { speed: b.mode === 'walk' ? b.speed : 0 });
					continue;
				}
				const bob = b.mode === 'walk' ? Math.abs(Math.sin(t * 5.2 * Math.max(0.6, b.speed / 3) + b.key)) * 0.07 : b.mode === 'climb' ? 0 : Math.sin(t * 2 + b.key) * 0.01;
				p.set(b.x, b.y + bob, b.z);
				q.setFromAxisAngle(up, b.yaw + (b.mode === 'walk' ? Math.sin(t * 2.6 + b.key) * 0.06 : 0));
				m4.compose(p, q, s);
				if (b.role === 'foot') {
					if (nt < far.tang.instanceMatrix.count) far.tang.setMatrixAt(nt++, m4);
				} else if (ng < far.gog.instanceMatrix.count) far.gog.setMatrixAt(ng++, m4);
			}
			far.tang.count = nt;
			far.gog.count = ng;
			far.tang.instanceMatrix.needsUpdate = true;
			far.gog.instanceMatrix.needsUpdate = true;
			for (let i = dying.length - 1; i >= 0; i--) {
				const d = dying[i];
				d.t += dt;
				d.h.actor.update(dt, { speed: 0 });
				if (d.t > 0.9) d.h.actor.ink(Math.min(1, (d.t - 0.9) / 1.1));
				if (d.t > 2.1) {
					give(d.h);
					dying.splice(i, 1);
				}
			}
		},
		fall(key) {
			const h = held.get(key);
			if (!h) return false;
			held.delete(key);
			h.actor.stance(null);
			h.actor.play('fall');
			dying.push({ h, t: 0 });
			return true;
		},
		dispose() {
			for (const a of all) {
				a.sockets.off.getObjectByName('ansi-shield')?.removeFromParent();
				a.root.removeFromParent();
				a.dispose();
			}
			all.length = 0;
			held.clear();
			dying.length = 0;
			for (const m of [far.tang, far.gog]) {
				m.removeFromParent();
				m.dispose();
			}
			geo.tang.dispose();
			geo.gog.dispose();
			mat.dispose();
			shieldGeo.dispose();
			shieldMat.dispose();
			bossGeo.dispose();
			bossMat.dispose();
		}
	};
}
