import * as THREE from 'three';
import { makeActor, type Actor } from '../cast/actor';
import type { Pose } from '../cast/moves';
import { AIR_TIME, JUMP, RUN, choose, makeBody, ride, rowAhead, type Body, type Course, type Lane, type RunInput } from './run';
import { makeHorse, type CoatName, type Horse } from './horse';
import { laneX } from './scenery';
import { freeActor } from './tidy';

/**
 * Deso's horsemen, as pictures. The rules know only how far behind they are (`gap`); this puts
 * riders on that road: the prince in blue on a grey horse, men of Buyeo in white round him, each
 * riding round the rocks and over the logs as the player must. When the rules say a rider has drawn
 * level, one of the men in white comes up beside Jumong; when an arrow goes home, one turns to ink.
 */

export type Rider = {
	actor: Actor;
	horse: Horse;
	/** The prince: he is never shot out of the saddle. */
	chief: boolean;
	/** Where he is along the road, and how fast he is going. */
	z: number;
	speed: number;
	/** 0 whole, 1 gone to ink. */
	ink: number;
};

export type ChaseState = {
	/** The player: how far along, which lane, and the lane coordinate he is at this frame. */
	d: number;
	lane: Lane;
	speed: number;
	/** His lead over the front of the pack, in metres. */
	gap: number;
	/** A rider is level with him. */
	level: boolean;
	/** Riders behind this are out of the picture and are not drawn. */
	sightZ: number;
};

export type Chase = {
	riders: Rider[];
	update(dt: number, s: ChaseState): void;
	/** The man who has drawn level, if one has. */
	readonly leveller: Rider | null;
	/** An arrow has gone home: the man it was meant for turns to ink and falls back. Gives where it struck, or null if there was no one to strike. */
	strike(level: boolean, out: THREE.Vector3): THREE.Vector3 | null;
	/** Where an arrow loosed now should fly to. */
	aim(level: boolean, out: THREE.Vector3): THREE.Vector3;
	/** The road is over: ring a place (he is caught), or pull up along the water (he is across). */
	close(how: 'ring' | 'bank', x: number, z: number): void;
	dispose(): void;
};

type Man = Rider & {
	body: Body;
	input: RunInput;
	home: Lane;
	/** Metres behind the front of the pack. */
	slot: number;
	hint: number;
	fading: boolean;
	/** Seconds until he rides in again after turning to ink. */
	away: number;
	shown: boolean;
	yaw: number;
	/** Once the road is over: where he pulls up, and which way he faces. */
	stop: { x: number; z: number; face: number; rear: number; keep: { x: number; z: number; r: number } | null } | null;
	x: number;
	pose: Pose;
};

const REINS: Pose = { ox: -0.72, oe: 1.15, ot: 0.4, oz: 0.05 };
/** A spear carried upright, a spear brought down at a man, a sword held out to point the way. */
const UPRIGHT: Pose = { wx: -0.2, wz: 0.24, we: 1.25, wt: 0, grip: 0.1 };
const LEVELLED: Pose = { wx: -0.75, wz: 0.42, we: 0.75, wt: 0, grip: 1.02 };
const POINT: Pose = { wx: -1.5, wz: 0.3, we: 0.2, wt: 0, grip: 1.35 };
const LOW: Pose = { wx: -0.3, wz: 0.35, we: 0.7, wt: 0.1, grip: 0.9 };

export function makeChase(scene: THREE.Scene, course: Course, d: number, gap: number): Chase {
	const coats: CoatName[] = ['grey', 'bay', 'dun', 'chestnut', 'black'];
	const men: Man[] = [];
	const add = (who: string, chief: boolean, home: Lane, slot: number, i: number) => {
		const horse = makeHorse({ coat: coats[i % coats.length], tack: chief ? { cloth: '#27407a', trim: '#d9b45a' } : { cloth: '#e9e4d6', trim: '#3a3a44' }, seed: 11 + i * 7 });
		const actor = chief ? makeActor(who) : makeActor(who, { arm: { kind: 'pole' }, seed: 31 + i * 13 });
		horse.mount(actor, actor.sockets.off);
		scene.add(horse.root);
		const body = makeBody(home);
		const z = d - gap - slot;
		men.push({ actor, horse, chief, z, speed: RUN.paceStart, ink: 0, body, input: {}, home, slot, hint: 0, fading: false, away: 0, shown: true, yaw: 0, stop: null, x: laneX(home), pose: {} });
	};
	// two men in white in front, the prince between and a length behind, two more at the back
	add('buyeo-white', false, -1, 0, 1);
	add('buyeo-white', false, 1, 0.9, 2);
	add('daeso', true, 0, 2.7, 0);
	add('buyeo-white', false, 1, 6.4, 3);
	add('buyeo-white', false, -1, 7.1, 4);

	let leveller: Man | null = null;
	const front = () => {
		let best: Man | null = null;
		for (const m of men) if (!m.chief && !m.fading && m.away <= 0 && (!best || m.slot < best.slot)) best = m;
		return best;
	};
	const chest = (m: Man, out: THREE.Vector3) => {
		m.horse.seat.getWorldPosition(out);
		out.y += 0.55;
		return out;
	};

	const chase: Chase = {
		riders: men,
		get leveller() {
			return leveller;
		},
		update(dt, s) {
			if (s.level && (!leveller || leveller.fading)) leveller = front();
			if (!s.level) leveller = null;
			for (const m of men) {
				// turned to ink: fade, drop back, and after a while ride in again at the tail
				if (m.fading) {
					m.ink = Math.min(1, m.ink + dt / 0.8);
					m.actor.ink(m.ink);
					m.horse.ink(m.ink);
					if (m.ink >= 1) {
						m.fading = false;
						m.away = 3.2;
						m.shown = false;
						m.horse.root.visible = false;
					}
				} else if (m.away > 0) {
					m.away -= dt;
					if (m.away <= 0) {
						m.ink = 0;
						m.actor.ink(0);
						m.horse.ink(0);
						m.slot = 8.5 + Math.random() * 1.5;
						for (const o of men) if (o !== m && !o.chief && o.slot > 3) o.slot = Math.max(0, o.slot - 3.4);
						m.z = s.d - s.gap - m.slot - 12;
					}
					continue;
				}

				let lean = 0;
				if (m.stop) {
					// the road is over: ride to his place and rein in
					const dx = m.stop.x - m.x;
					const dz = m.stop.z - m.z;
					const left = Math.hypot(dx, dz);
					const want = Math.min(RUN.paceEnd, left * 2.4);
					m.speed += (want - m.speed) * Math.min(1, dt * 4);
					if (left > 0.05) {
						const step = Math.min(left, m.speed * dt);
						m.x += (dx / left) * step;
						m.z += (dz / left) * step;
					}
					// round the man in the middle, never through him
					const keep = m.stop.keep;
					if (keep) {
						const ox = m.x - keep.x;
						const oz = m.z - keep.z;
						const off = Math.hypot(ox, oz);
						if (off < keep.r) {
							const side = off > 0.01 ? ox / off : m.home >= 0 ? -1 : 1;
							const out = Math.min(1, dt * 8) * (keep.r - off);
							m.x += (Math.abs(side) < 0.35 ? (m.x >= keep.x ? 1 : -1) : side) * out;
						}
					}
					const face = left > 1.2 ? Math.atan2(dx, dz) : m.stop.face;
					let turn = face - m.yaw;
					turn = Math.atan2(Math.sin(turn), Math.cos(turn));
					m.yaw += turn * Math.min(1, dt * 5);
					if (left < 2.5 && m.stop.rear < 1) m.stop.rear = Math.min(1, m.stop.rear + dt / 1.1);
					m.body.y = 0;
					m.body.air = false;
				} else {
					// keep his place behind the player, or come up beside him
					const beside = m === leveller;
					if (beside && m.home === s.lane) m.home = (s.lane === 0 ? (m.body.lane >= 0 ? 1 : -1) : 0) as Lane;
					const wish: Lane = m.home;
					// round the rocks and over the logs, as the player must
					m.input.left = m.input.right = m.input.jump = false;
					const i = rowAhead(course, m.z, m.hint);
					let want = wish;
					let jumpNow = false;
					let dist = Infinity;
					if (i >= 0) {
						m.hint = i;
						const row = course.rows[i];
						dist = row.d - m.z;
						if (dist < 48) {
							want = choose(row, wish);
							jumpNow = row.way[want + 1] === JUMP && dist <= m.speed * AIR_TIME * 0.5 && dist > -row.half;
						}
					}
					// two horses do not fit in one lane: where the road leaves him only the player's, he tucks in behind, and
					// he does not cross over until there is room behind the player's horse
					const shared = want === s.lane || m.body.lane === s.lane;
					let zT = beside ? s.d - (shared ? 4.6 : 2.3) : Math.min(s.d - s.gap - m.slot, s.d - (shared ? 3.8 : 0.4));
					if (m.fading) zT -= 9;
					if (want === s.lane && m.body.lane !== s.lane && m.z > s.d - 3.5 && dist > m.speed * 0.45) want = m.body.lane;
					const v = s.speed + THREE.MathUtils.clamp((zT - m.z) * 2.6, -9, 11);
					m.speed += (v - m.speed) * Math.min(1, dt * 6);
					m.z += m.speed * dt;
					if (jumpNow && m.body.lane === want && !m.body.air) m.input.jump = true;
					if (m.body.lane > want) m.input.left = true;
					else if (m.body.lane < want) m.input.right = true;
					const x0 = m.body.x;
					ride(m.body, m.input, dt);
					lean = dt > 0 ? THREE.MathUtils.clamp(-(m.body.x - x0) / dt / 5, -1, 1) : 0;
					m.x = laneX(m.body.x);
					m.yaw += (lean * 0.22 - m.yaw) * Math.min(1, dt * 8);
				}

				const shown = m.z > s.sightZ;
				if (shown !== m.shown) {
					m.shown = shown;
					m.horse.root.visible = shown;
				}
				if (!shown) continue;
				m.horse.root.position.set(m.x, m.body.y, m.z);
				m.horse.root.rotation.y = m.yaw;
				const rearing = m.stop ? Math.sin(Math.min(1, m.stop.rear) * Math.PI) * 0.8 : 0;
				m.horse.update(dt, { speed: m.speed, jump: m.body.air ? THREE.MathUtils.clamp((RUN.jumpV - m.body.vy) / (2 * RUN.jumpV), 0, 1) : null, lean, rear: rearing });
				// reins in the left hand; the right holds what he carries
				const arm = m.chief ? (m.stop || s.gap < 14 ? POINT : LOW) : m === leveller || m.stop ? LEVELLED : UPRIGHT;
				Object.assign(m.horse.riderPose(m.pose), REINS, arm);
				if (rearing > 0) m.pose.pitch = (m.pose.pitch ?? 0) + rearing * 0.5;
				m.actor.stance(m.pose);
				m.actor.update(dt, { speed: 0 });
			}
		},
		aim(level, out) {
			const m = level ? leveller : front();
			if (m && m.shown) return chest(m, out);
			// no one in sight: back down the road at the pack
			const any = men[0];
			return out.set(any.x, 1.6, any.z);
		},
		strike(level, out) {
			const m = level ? (leveller ?? front()) : front();
			if (!m) return null;
			m.fading = true;
			if (m === leveller) leveller = null;
			if (!m.shown) return out.set(m.x, 1.6, m.z);
			return chest(m, out);
		},
		close(how, x, z) {
			const n = men.length;
			men.forEach((m, i) => {
				if (m.fading || m.away > 0) {
					// whoever was ink comes back whole for the end
					m.fading = false;
					m.away = 0;
					m.ink = 0;
					m.actor.ink(0);
					m.horse.ink(0);
					m.z = Math.min(m.z, z - 16);
				}
				if (how === 'ring') {
					// the prince in front of him across the road, the rest round the sides and behind
					const a = m.chief ? 0 : ((i + (i > 1 ? 0 : 1)) / n) * Math.PI * 2 * 0.86 + 0.45;
					const r = m.chief ? 5.2 : 4.6;
					const sx = x + Math.sin(a) * r;
					const sz = z + Math.cos(a) * r;
					m.stop = { x: sx, z: sz, face: Math.atan2(x - sx, z - sz), rear: m.chief ? 0 : 1, keep: { x, z, r: 2.3 } };
				} else {
					const k = m.chief ? 0 : i < 2 ? (i === 0 ? -1 : 1) : i === 3 ? 2 : -2;
					m.stop = { x: x + k * 2.6, z: z - Math.abs(k) * 0.7, face: 0, rear: 0, keep: null };
				}
				m.x = laneX(m.body.x);
				m.yaw = 0;
			});
			leveller = null;
		},
		dispose() {
			for (const m of men) {
				m.horse.dismount();
				freeActor(m.actor);
				m.horse.dispose();
			}
			men.length = 0;
		}
	};
	return chase;
}
