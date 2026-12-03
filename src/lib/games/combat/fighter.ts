import * as THREE from 'three';
import type { Actor } from '../cast/actor';
import type { ClipName, StanceName } from '../cast/moves';
import type { Fx } from '../world/fx';
import type { Sound } from '../core/audio';
import type { Labels } from '../core/labels';
import type { Text } from '../core/types';

/**
 * Close combat on flat ground, shared by every game with blades in it. A fighter is an actor plus a
 * small state machine: free, attacking, guarding, dodging, struck, staggered, down, out. A game feeds
 * each fighter an `Intent` (from a player's pad or from `combat/ai.ts`) and calls `update`.
 *
 * Blows are judged by reach and arc while a move is live, never by mesh contact, so they read the
 * same at any frame rate. What lands shows as ink and sparks; the fallen turn to ink.
 */

export type MoveSpec = {
	clip: ClipName;
	/** Play the clip faster or slower than drawn. */
	speed?: number;
	/** The blow is live between these seconds from the start. */
	start: number;
	end: number;
	/** The fighter is free again at this second. */
	recover: number;
	/** From this second a queued next blow may begin (a combo); none if unset. */
	cancel?: number;
	dmg: number;
	/** What it takes off a guard. */
	guardDmg: number;
	/** Metres beyond the weapon's own reach. */
	reach?: number;
	/** Half-angle of the cut, radians. */
	arc?: number;
	/** Metres stepped forward while winding up. */
	lunge?: number;
	/** How hard it pushes the struck back, m/s. */
	knock?: number;
	/** Puts the struck on their back. */
	down?: boolean;
	heavy?: boolean;
};

export type FighterSpec = {
	id: string;
	name: Text;
	health: number;
	/** Multiplies every blow. */
	power: number;
	/** Metres a second at a walk. */
	speed: number;
	guard: number;
	light: MoveSpec[];
	heavy: MoveSpec;
	/** The stance held between blows. */
	stance?: StanceName;
	/** Colour of hit numbers and the blade's arc. */
	tint?: string;
	/** Rise once from a killing blow with this share of health (Gwanchang). */
	second?: number;
	/** Blows grow by this share when health is under a third (Gyebek). */
	lastStand?: number;
	/** The guard meter comes back this much faster (Taizong). */
	steady?: number;
};

export type Intent = {
	/** Where to go on the ground, world x and z, length 0..1. */
	mx: number;
	mz: number;
	light: boolean;
	heavy: boolean;
	guard: boolean;
	dodge: boolean;
};

export const idle = (): Intent => ({ mx: 0, mz: 0, light: false, heavy: false, guard: false, dodge: false });

export type FighterState = 'free' | 'attack' | 'guard' | 'dodge' | 'hit' | 'stagger' | 'down' | 'rise' | 'out' | 'won';

export type HitInfo = { kind: 'hit' | 'block' | 'parry' | 'break' | 'miss' | 'out'; dmg: number; move: MoveSpec; from: Fighter; to: Fighter };

export type Arena = {
	fx: Fx;
	sound: Sound;
	labels: Labels;
	/** Keep a position on the ground it may stand on. */
	bound(p: THREE.Vector3): void;
	/** Who this fighter can strike. */
	foes(f: Fighter): Fighter[];
	onHit?(info: HitInfo): void;
	/** Words for the pops over heads. */
	t(en: string, ko: string): string;
};

export type Fighter = {
	spec: FighterSpec;
	actor: Actor;
	team: number;
	pos: THREE.Vector3;
	yaw: number;
	readonly state: FighterState;
	health: number;
	guard: number;
	intent: Intent;
	/** The one it turns to face; null lets it face where it walks. */
	target: Fighter | null;
	/** Seconds in the current state. */
	readonly time: number;
	readonly move: MoveSpec | null;
	readonly alive: boolean;
	/** True while a blow would pass through (a dodge, or lying down). */
	readonly safe: boolean;
	update(dt: number, arena: Arena): void;
	/** Be struck by a blow. The striker's own update calls this while its move is live. */
	take(from: Fighter, m: MoveSpec, arena: Arena): void;
	/** Be thrown off balance for some seconds. */
	stagger(seconds: number): void;
	/** Put it back on its feet at a place, whole. */
	reset(x: number, z: number, yaw: number): void;
	win(): void;
	dispose(): void;
};

const WALK = 1;
const BACK = 0.72;
/** Metres a second a fighter of speed 1 steps in at (was 3.3; quickened for the whole cast). */
const PACE = 5.3;
const DODGE_SPEED = 8.6;
const DODGE_TIME = 0.36;
const PARRY = 0.15;
const v = new THREE.Vector3();
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

export function makeFighter(spec: FighterSpec, actor: Actor, team: number): Fighter {
	const pos = actor.root.position;
	let state: FighterState = 'free';
	let time = 0;
	let move: MoveSpec | null = null;
	let combo = 0;
	let queued: 'light' | 'heavy' | null = null;
	let struck = new Set<Fighter>();
	let lunged = 0;
	let dodgeCool = 0;
	let dodgeX = 0;
	let dodgeZ = 0;
	let pushX = 0;
	let pushZ = 0;
	let speedNow = 0;
	let stun = 0;
	let secondLeft = spec.second ? 1 : 0;
	let inkT = 0;
	let stepT = 0;
	const stance = spec.stance ?? 'ready';

	const set = (s: FighterState) => {
		state = s;
		time = 0;
	};
	const begin = (m: MoveSpec, f: Fighter) => {
		move = m;
		struck = new Set();
		lunged = 0;
		queued = null;
		set('attack');
		f.actor.play(m.clip, { speed: m.speed ?? 1 });
		f.actor.trail(true, spec.tint ?? '#ffffff');
	};

	const fighter: Fighter = {
		spec,
		actor,
		team,
		pos,
		yaw: 0,
		get state() {
			return state;
		},
		health: spec.health,
		guard: spec.guard,
		intent: idle(),
		target: null,
		get time() {
			return time;
		},
		get move() {
			return state === 'attack' ? move : null;
		},
		get alive() {
			return state !== 'out';
		},
		get safe() {
			return state === 'out' || state === 'down' || state === 'rise' || state === 'won' || (state === 'dodge' && time > 0.03 && time < 0.27);
		},
		reset(x, z, yaw) {
			pos.set(x, 0, z);
			fighter.yaw = yaw;
			actor.root.rotation.y = yaw;
			fighter.health = spec.health;
			fighter.guard = spec.guard;
			fighter.intent = idle();
			pushX = pushZ = 0;
			inkT = 0;
			combo = 0;
			queued = null;
			move = null;
			actor.stop();
			actor.ink(0);
			actor.trail(false);
			actor.stance(stance);
			set('free');
		},
		win() {
			if (state === 'out') return;
			set('won');
			actor.trail(false);
			actor.stance(null);
			actor.play('cheer');
		},
		update(dt, arena) {
			time += dt;
			dodgeCool = Math.max(0, dodgeCool - dt);
			const it = fighter.intent;
			const tgt = fighter.target;
			let want = 0;

			// turn to the foe unless thrown about
			if (tgt && (state === 'free' || state === 'guard' || (state === 'attack' && move && time < move.start))) {
				const a = Math.atan2(tgt.pos.x - pos.x, tgt.pos.z - pos.z);
				fighter.yaw += wrap(a - fighter.yaw) * Math.min(1, dt * (state === 'attack' ? 6 : 14));
			} else if (!tgt && state === 'free' && Math.hypot(it.mx, it.mz) > 0.2) {
				const a = Math.atan2(it.mx, it.mz);
				fighter.yaw += wrap(a - fighter.yaw) * Math.min(1, dt * 12);
			}
			const fx = Math.sin(fighter.yaw);
			const fz = Math.cos(fighter.yaw);

			switch (state) {
				case 'free':
				case 'guard': {
					if (it.dodge && dodgeCool <= 0) {
						const l = Math.hypot(it.mx, it.mz);
						// no direction given: spring straight back
						dodgeX = l > 0.2 ? it.mx / l : -fx;
						dodgeZ = l > 0.2 ? it.mz / l : -fz;
						dodgeCool = 0.62;
						set('dodge');
						actor.stance(stance);
						actor.play('dodge');
						arena.sound.play('jump', 0.6);
						arena.fx.dust(pos, 5);
						break;
					}
					if (it.heavy) {
						combo = 0;
						begin(spec.heavy, fighter);
						break;
					}
					if (it.light) {
						begin(spec.light[0], fighter);
						combo = 1;
						break;
					}
					if (it.guard) {
						if (state !== 'guard') {
							set('guard');
							actor.stance('guard');
						}
					} else if (state === 'guard') {
						set('free');
						actor.stance(stance);
					}
					const slow = state === 'guard' ? 0.42 : 1;
					const l = Math.min(1, Math.hypot(it.mx, it.mz));
					if (l > 0.08) {
						// stepping away from where it faces is slower than stepping in
						const along = (it.mx * fx + it.mz * fz) / Math.max(l, 1e-6);
						const k = spec.speed * slow * (along < -0.3 ? BACK : WALK) * PACE;
						pos.x += it.mx * k * dt;
						pos.z += it.mz * k * dt;
						want = l * k * (along < -0.3 ? -1 : 1);
					}
					const regen = (state === 'guard' ? 4 : 16) * (1 + (spec.steady ?? 0));
					fighter.guard = Math.min(spec.guard, fighter.guard + regen * dt);
					break;
				}
				case 'attack': {
					const m = move!;
					if (it.light) queued = 'light';
					if (it.heavy) queued = 'heavy';
					// the step in happens while the blow winds up
					if (m.lunge && time < m.start) {
						const step = (m.lunge / m.start) * dt;
						// do not walk through the one being struck
						const gap = tgt ? Math.hypot(tgt.pos.x - pos.x, tgt.pos.z - pos.z) : 9;
						if (gap > 1.2) {
							pos.x += fx * step;
							pos.z += fz * step;
							lunged += step;
						}
					}
					if (time >= m.start && time <= m.end) {
						const reach = actor.reach + (m.reach ?? 0);
						const arc = m.arc ?? 1.0;
						for (const foe of arena.foes(fighter)) {
							if (struck.has(foe) || !foe.alive) continue;
							const dx = foe.pos.x - pos.x;
							const dz = foe.pos.z - pos.z;
							const d = Math.hypot(dx, dz);
							if (d > reach + 0.32) continue;
							if (d > 0.4 && Math.abs(wrap(Math.atan2(dx, dz) - fighter.yaw)) > arc) continue;
							struck.add(foe);
							foe.take(fighter, m, arena);
						}
					}
					if (time < m.start + 0.02 && time + dt >= m.start) arena.sound.play('swing', m.heavy ? 1.2 : 0.8);
					if (time > m.end) actor.trail(false);
					const next = queued === 'heavy' ? spec.heavy : queued === 'light' && combo < spec.light.length ? spec.light[combo] : null;
					if (next && m.cancel !== undefined && time >= m.cancel) {
						if (queued === 'light') combo++;
						else combo = 0;
						begin(next, fighter);
						break;
					}
					if (time >= m.recover) {
						combo = 0;
						move = null;
						actor.trail(false);
						set('free');
					}
					break;
				}
				case 'dodge': {
					const k = time < DODGE_TIME * 0.7 ? 1 : 0.35;
					pos.x += dodgeX * DODGE_SPEED * k * dt;
					pos.z += dodgeZ * DODGE_SPEED * k * dt;
					want = 3;
					if (time >= DODGE_TIME) set('free');
					break;
				}
				case 'hit':
				case 'stagger': {
					if (time >= stun) {
						set('free');
						actor.stance(stance);
					}
					break;
				}
				case 'down': {
					if (time >= stun) {
						set('rise');
						actor.play('rise');
					}
					break;
				}
				case 'rise': {
					if (time >= 0.7) {
						set('free');
						actor.stance(stance);
					}
					break;
				}
				case 'out': {
					// the fallen turn to ink where they lie
					inkT += dt;
					if (inkT > 0.9) actor.ink(Math.min(1, (inkT - 0.9) / 1.6));
					break;
				}
				case 'won':
					break;
			}

			// what a blow threw into the body bleeds off
			if (pushX || pushZ) {
				pos.x += pushX * dt;
				pos.z += pushZ * dt;
				const d = Math.max(0, 1 - dt * 7);
				pushX *= d;
				pushZ *= d;
				if (Math.abs(pushX) + Math.abs(pushZ) < 0.05) pushX = pushZ = 0;
			}
			arena.bound(pos);
			pos.y = 0;
			actor.root.rotation.y = fighter.yaw;
			speedNow += (want - speedNow) * Math.min(1, dt * 10);
			if (Math.abs(speedNow) > 1 && state !== 'dodge') {
				stepT += dt * Math.abs(speedNow);
				if (stepT > 1.5) {
					stepT = 0;
					arena.sound.play('step', 0.5);
				}
			}
			actor.update(dt, { speed: speedNow });
		},
		take,
		stagger,
		dispose() {
			actor.dispose();
		}
	};

	/** One blow reaching this body. */
	function take(a: Fighter, m: MoveSpec, arena: Arena) {
		if (fighter.safe) {
			if (state === 'dodge') arena.labels.pop(v.set(pos.x, 1.9, pos.z), arena.t('Slipped', '피함'), '#bfe3ff');
			arena.onHit?.({ kind: 'miss', dmg: 0, move: m, from: a, to: fighter });
			return;
		}
		const dx = pos.x - a.pos.x;
		const dz = pos.z - a.pos.z;
		const l = Math.hypot(dx, dz) || 1;
		const nx = dx / l;
		const nz = dz / l;
		const at = v.set(pos.x - nx * 0.25, 1.15, pos.z - nz * 0.25).clone();
		const rage = a.spec.lastStand && a.health < a.spec.health / 3 ? 1 + a.spec.lastStand : 1;
		const dmg = Math.round(m.dmg * a.spec.power * rage * (0.95 + Math.random() * 0.1));
		const facing = Math.abs(wrap(Math.atan2(-dx, -dz) - fighter.yaw)) < 1.75;

		if (state === 'guard' && facing) {
			if (time < PARRY && !m.heavy) {
				// the guard went up as the blow came: it is turned, and the striker is open
				arena.fx.sparks(at, 22, '#fff1b8');
				arena.fx.ring(v.set(pos.x, 0, pos.z), 1.4, '#fff1b8');
				arena.sound.play('clash');
				arena.labels.pop(v.set(pos.x, 2.0, pos.z), arena.t('Turned!', '받아넘김!'), '#fff1b8');
				a.stagger(0.62);
				arena.fx.jolt(0.35);
				arena.onHit?.({ kind: 'parry', dmg: 0, move: m, from: a, to: fighter });
				return;
			}
			fighter.guard -= m.guardDmg;
			fighter.health = Math.max(1, fighter.health - Math.round(dmg * 0.1));
			pushX = nx * (m.knock ?? 2) * 0.8;
			pushZ = nz * (m.knock ?? 2) * 0.8;
			arena.fx.sparks(at, m.heavy ? 20 : 10);
			arena.sound.play(m.heavy ? 'clash' : 'block');
			arena.fx.jolt(m.heavy ? 0.4 : 0.15);
			if (fighter.guard <= 0) {
				fighter.guard = spec.guard * 0.45;
				arena.labels.pop(v.set(pos.x, 2.0, pos.z), arena.t('Guard broken', '방어 무너짐'), '#ff9d7a');
				stagger(1.0);
				arena.onHit?.({ kind: 'break', dmg: 0, move: m, from: a, to: fighter });
			} else {
				actor.play('blockhit');
				arena.onHit?.({ kind: 'block', dmg: 0, move: m, from: a, to: fighter });
			}
			return;
		}

		fighter.health -= dmg;
		pushX = nx * (m.knock ?? 2.4);
		pushZ = nz * (m.knock ?? 2.4);
		actor.flash('#ffffff', 0.12);
		actor.trail(false);
		arena.fx.ink(at, v.set(nx, 0.35, nz), m.heavy ? 30 : 14);
		arena.fx.jolt(m.heavy ? 0.7 : 0.3);
		arena.sound.play(m.heavy ? 'heavy' : 'hit');
		arena.labels.pop(v.set(pos.x, 1.95, pos.z), String(dmg), a.spec.tint ?? '#ffffff');
		move = null;
		combo = 0;

		if (fighter.health <= 0) {
			if (secondLeft > 0) {
				// the boy who was sent back and rode in again
				secondLeft = 0;
				fighter.health = Math.round(spec.health * (spec.second ?? 0.25));
				arena.labels.pop(v.set(pos.x, 2.2, pos.z), arena.t('Once more!', '다시 한 번!'), '#ffd66b');
				arena.fx.motes(v.set(pos.x, 0.2, pos.z), 24, '#ffd66b');
				stun = 1.1;
				set('down');
				actor.stance(null);
				actor.play('fall');
				return;
			}
			fighter.health = 0;
			set('out');
			inkT = 0;
			actor.stance(null);
			actor.play('fall');
			arena.fx.pool(v.set(pos.x + nx * 0.5, 0, pos.z + nz * 0.5), 1.1);
			arena.sound.play('gong');
			arena.onHit?.({ kind: 'out', dmg, move: m, from: a, to: fighter });
			return;
		}
		if (m.down) {
			stun = 1.0;
			set('down');
			actor.stance(null);
			actor.play('fall');
		} else {
			stun = m.heavy ? 0.5 : 0.3;
			set('hit');
			actor.play('hit');
		}
		arena.onHit?.({ kind: 'hit', dmg, move: m, from: a, to: fighter });
	}

	function stagger(s: number) {
		if (state === 'out') return;
		stun = s;
		move = null;
		combo = 0;
		actor.trail(false);
		set('stagger');
		actor.play('stagger', { speed: 0.9 / s });
	}

	actor.stance(stance);
	return fighter;
}

/** Keep two bodies from standing inside each other. */
export function separate(a: Fighter, b: Fighter, gap = 1.0): void {
	if (!a.alive || !b.alive) return;
	const dx = b.pos.x - a.pos.x;
	const dz = b.pos.z - a.pos.z;
	const d = Math.hypot(dx, dz);
	if (d >= gap || d < 1e-5) return;
	const push = (gap - d) / 2;
	a.pos.x -= (dx / d) * push;
	a.pos.z -= (dz / d) * push;
	b.pos.x += (dx / d) * push;
	b.pos.z += (dz / d) * push;
}

/* ------------------------------------------------------------------ blows every blade shares */

export const LIGHT_SWORD: MoveSpec[] = [
	{ clip: 'slash1', start: 0.15, end: 0.26, recover: 0.42, cancel: 0.28, dmg: 7, guardDmg: 12, arc: 1.05, lunge: 0.5, knock: 1.6 },
	{ clip: 'slash2', start: 0.16, end: 0.28, recover: 0.42, cancel: 0.3, dmg: 8, guardDmg: 13, arc: 1.05, lunge: 0.45, knock: 1.8 },
	{ clip: 'thrust', start: 0.18, end: 0.31, recover: 0.52, dmg: 12, guardDmg: 18, arc: 0.55, reach: 0.25, lunge: 0.7, knock: 4.6 }
];
export const HEAVY_SWORD: MoveSpec = { clip: 'heavy', start: 0.43, end: 0.56, recover: 0.86, dmg: 22, guardDmg: 70, arc: 0.7, reach: 0.1, lunge: 0.8, knock: 5.2, down: true, heavy: true };
export const LIGHT_POLE: MoveSpec[] = [
	{ clip: 'thrust', speed: 0.9, start: 0.2, end: 0.34, recover: 0.5, cancel: 0.36, dmg: 8, guardDmg: 12, arc: 0.5, reach: 0.2, lunge: 0.4, knock: 2.4 },
	{ clip: 'sweep', start: 0.24, end: 0.44, recover: 0.66, dmg: 12, guardDmg: 20, arc: 1.5, lunge: 0.3, knock: 3.6 }
];
export const HEAVY_POLE: MoveSpec = { clip: 'heavy', speed: 0.86, start: 0.5, end: 0.66, recover: 0.98, dmg: 25, guardDmg: 75, arc: 0.6, reach: 0.15, lunge: 0.6, knock: 5.8, down: true, heavy: true };
