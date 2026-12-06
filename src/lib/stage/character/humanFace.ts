import * as THREE from 'three';
import type { FaceId } from './sculptFace';

/**
 * Hallakgungi's face as a real face: MakeHuman's expression units (the shape keys make-cast-human.py
 * keeps, carried through dress-human.py) set for each of the stage's faces, blended from one to the
 * next, with a blink. The eyes turn on bones of their own (`eye_l`, `eye_r`), driven by the figure.
 *
 * MakeHuman's units, as used here: `mouth-corner-puller` (a smile), `mouth-open`, `mouth-depression`
 * (corners down), `mouth-compression` (lips pressed), `eye-*-closure`, `eye-*-slit` (lower lids up, as
 * in a smile), `eye-*-opened-up` (wide), `eyebrows-*-up`, `-down`, `-inner-up` (sorrow).
 */

type Units = Record<string, number>;

const both = (name: string, v: number): Units => ({ [name.replace('*', 'left')]: v, [name.replace('*', 'right')]: v });

/** The units each face sets; anything not named is at 0. His calm face keeps a small smile, as in the stills. */
const FACE_UNITS: Record<FaceId, Units> = {
	calm: { 'mouth-corner-puller': 0.22, ...both('eye-*-slit', 0.12) },
	smile: { 'mouth-corner-puller': 0.75, 'mouth-upward-retraction': 0.15, ...both('eye-*-slit', 0.35), ...both('eyebrows-*-up', 0.15) },
	laugh: { 'mouth-corner-puller': 0.9, 'mouth-open': 0.55, 'mouth-upward-retraction': 0.3, ...both('eye-*-slit', 0.7), ...both('eyebrows-*-up', 0.35) },
	wink: { 'mouth-corner-puller': 0.7, 'eye-left-closure': 1, ...both('eye-*-slit', 0.3), 'eyebrows-right-up': 0.3 },
	shy: { 'mouth-corner-puller': 0.4, 'mouth-compression': 0.35, ...both('eye-*-slit', 0.3), ...both('eyebrows-*-inner-up', 0.45) },
	surprised: { 'mouth-open': 0.45, ...both('eye-*-opened-up', 0.85), ...both('eyebrows-*-up', 0.9) },
	sad: { 'mouth-depression': 0.6, ...both('eyebrows-*-inner-up', 0.85), ...both('eye-*-slit', 0.15), 'mouth-compression': 0.15 },
	cry: {
		'mouth-depression': 0.7,
		'mouth-depression-retraction': 0.45,
		'mouth-open': 0.25,
		...both('eyebrows-*-inner-up', 1),
		...both('eye-*-closure', 0.45),
		...both('eye-*-slit', 0.4)
	},
	angry: { 'mouth-compression': 0.55, 'mouth-depression': 0.25, ...both('eyebrows-*-down', 0.9), ...both('eye-*-slit', 0.3), ...both('nose-*-elevation', 0.3) },
	sleep: { ...both('eye-*-closure', 1), 'mouth-open': 0.06 }
};

/** Where each face looks, as a small turn of the eyes (radians: down, to his left). */
const FACE_LOOK: Partial<Record<FaceId, [number, number]>> = { shy: [0.25, -0.3], sad: [0.2, 0], cry: [0.12, 0] };

export type HumanFace = {
	readonly id: FaceId;
	set(id: FaceId): void;
	/** Blend toward the face and blink; returns the face's own turn of the eyes (down, left). */
	tick(t: number, dt: number): [number, number];
};

export function humanFace(root: THREE.Object3D): HumanFace {
	const meshes: THREE.Mesh[] = [];
	root.traverse((o) => {
		const m = o as THREE.Mesh;
		if (m.isMesh && m.morphTargetDictionary && m.morphTargetInfluences) meshes.push(m);
	});
	const names = Object.keys(meshes[0]?.morphTargetDictionary ?? {});
	const now = new Map<string, number>(names.map((n) => [n, 0]));
	let id: FaceId = 'calm';
	let nextBlink = 2;
	let blinkAt = -1;
	const look: [number, number] = [0, 0];

	/** `blink`: how far the lids are down for a blink, on top of the face (not kept in it). */
	const write = (blink: number) => {
		for (const m of meshes) {
			const dict = m.morphTargetDictionary!;
			const inf = m.morphTargetInfluences!;
			for (const [n, v] of now) {
				const i = dict[n];
				if (i !== undefined) inf[i] = n.endsWith('-closure') ? Math.max(v, blink) : v;
			}
		}
	};

	return {
		get id() {
			return id;
		},
		set(next) {
			id = next;
		},
		tick(t, dt) {
			const want = FACE_UNITS[id];
			const k = 1 - Math.exp(-dt * 7);
			for (const n of names) {
				const v = now.get(n)!;
				now.set(n, v + ((want[n] ?? 0) - v) * k);
			}
			// a blink every few seconds, a little over a tenth of a second long (not asleep, not mid-wink)
			if (t > nextBlink && id !== 'sleep') {
				blinkAt = t;
				nextBlink = t + 2.2 + Math.random() * 3.5;
			}
			write(blinkAt >= 0 ? Math.max(0, 1 - Math.abs((t - blinkAt) / 0.07 - 1)) : 0);
			const fl = FACE_LOOK[id] ?? [0, 0];
			look[0] += (fl[0] - look[0]) * k;
			look[1] += (fl[1] - look[1]) * k;
			return look;
		}
	};
}
