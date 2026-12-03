/**
 * Poses and moves for the cast, as numbers on a handful of channels. A stance is one pose held
 * (ready, guard, seated, mounted); a clip is poses on a timeline (a cut, a draw of the bow, a fall).
 * Channels a pose leaves out stay with whatever is under it: a guard keeps walking legs.
 *
 * Angles are radians. The figure faces +z. "W" is the weapon side (its right), "O" the off side.
 *
 * Legs and trunk (through the walk animator, so the robe follows the legs):
 *   hipW hipO   thigh forward is negative          kneeW kneeO   bend is positive
 *   bob         hips up or down, in metres          pitch         lean forward is positive
 *   headX       nod is positive                     roll twist    pelvis roll and turn
 * Arms (each arm the same way round):
 *   wx ox   swing: forward and up is negative       wy oy   sweep toward the front is positive
 *   wz oz   lift out to the side is positive        we oe   bend the elbow, positive
 *   wt ot   turn the forearm in across the body
 * Torso and whole body:
 *   ty      turn the chest left (+) or right (-)    tz      lean the chest sideways
 *   rx      tip the whole body about the feet (back is negative)      ry   spin it      rz   keel it
 *   lift    raise the whole body, metres            splay   spread the thighs (a saddle)
 * The thing in the hand:
 *   grip    tilt the blade forward of the fist      gripY   turn it about its own length
 */

export const CHANNELS = [
	'hipW', 'hipO', 'kneeW', 'kneeO', 'bob', 'pitch', 'headX', 'roll', 'twist',
	'wx', 'wy', 'wz', 'we', 'wt',
	'ox', 'oy', 'oz', 'oe', 'ot',
	'ty', 'tz',
	'rx', 'ry', 'rz', 'lift', 'splay',
	'grip', 'gripY'
] as const;

export type Channel = (typeof CHANNELS)[number];
export type Pose = Partial<Record<Channel, number>>;

export type Clip = {
	/** Seconds at speed 1. */
	dur: number;
	/** [time 0..1, pose]. A channel moves between the keys that name it. */
	keys: [number, Pose][];
	loop?: boolean;
	/** Stay on the last pose until something else is played. */
	hold?: boolean;
};

/* ------------------------------------------------------------------ stances */

export const STANCES = {
	/** A fighter waiting: weapon side leading, knees bent, the point at the other's throat. */
	ready: { wx: -0.45, wz: 0.15, we: 1.0, wt: 0.25, grip: 0.92, ox: -0.25, oz: 0.25, oe: 1.15, ot: 0.5, ty: 0.3, pitch: 0.06, hipW: -0.42, kneeW: 0.55, hipO: 0.2, kneeO: 0.3, bob: -0.045 },
	/** The blade upright before the face, the off hand behind it, weight sunk. */
	guard: { wx: -0.95, wz: 0.1, we: 1.55, wt: 0.55, grip: 0.75, gripY: 0.5, ox: -0.9, oz: 0.1, oe: 1.6, ot: 0.7, ty: 0.15, pitch: 0.02, hipW: -0.35, kneeW: 0.6, hipO: 0.3, kneeO: 0.45, bob: -0.075 },
	/** A pole arm held level at the hip in both hands, point forward. */
	level: { wx: 0.3, wz: 0.22, we: 0.85, wt: 0.15, grip: 0.6, ox: -0.8, oz: 0.05, oe: 0.5, ot: 0.55, ty: -0.5, pitch: 0.08, hipO: -0.42, kneeO: 0.55, hipW: 0.2, kneeW: 0.3, bob: -0.045 },
	/** Bow arm out, string hand at the jaw. */
	aim: { ox: -1.5, oz: 0.12, oe: 0.05, ot: 0, wx: -1.45, wz: 0.75, we: 2.1, wt: 0.2, ty: 0.55, headX: 0 },
	/** Cross-legged on the floor or a mat. */
	sit: { hipW: -1.5, hipO: -1.5, kneeW: 2.25, kneeO: 2.25, splay: 0.55, bob: -0.74, pitch: 0.06, wx: -0.35, we: 0.9, wt: 0.5, wz: 0.1, ox: -0.35, oe: 0.9, ot: 0.5, oz: 0.1 },
	/** On both knees, sitting back on the heels. */
	kneel: { hipW: -0.2, hipO: -0.2, kneeW: 2.3, kneeO: 2.3, bob: -0.5, pitch: 0.08, wx: -0.3, we: 0.7, wt: 0.4, ox: -0.3, oe: 0.7, ot: 0.4 },
	/** In the saddle, reins in the off hand. */
	ride: { hipW: -1.05, hipO: -1.05, kneeW: 1.05, kneeO: 1.05, splay: 0.42, bob: 0, pitch: 0.1, ox: -0.7, oe: 1.2, ot: 0.4, oz: 0.05 },
	/** Flat on the back. */
	down: { rx: -1.5, lift: 0.14, wx: -0.3, wz: 0.9, we: 0.3, ox: -0.2, oz: 0.8, oe: 0.4, hipW: -0.15, hipO: 0.1, kneeW: 0.3, kneeO: 0.1, bob: 0, headX: -0.2, grip: 1.2, ty: 0, pitch: 0 },
	/** Something carried before the body in both hands (a tray, a basket, a box). */
	carry: { wx: -0.7, we: 1.2, wt: 0.55, wz: 0.05, ox: -0.7, oe: 1.2, ot: 0.55, oz: 0.05 },
	/** One arm up, hailing. */
	hail: { wx: -2.7, wz: 0.35, we: 0.25, grip: 0 }
} satisfies Record<string, Pose>;

export type StanceName = keyof typeof STANCES;

/* ------------------------------------------------------------------ clips */

const R = STANCES.ready;

export const CLIPS = {
	/** A cut down from the right shoulder to the left hip. */
	slash1: {
		dur: 0.42,
		keys: [
			[0, R],
			[0.22, { wx: -2.3, wz: 0.5, we: 1.5, wt: 0, grip: -0.3, ty: -0.35, pitch: -0.05, ox: -0.6, oz: 0.3, oe: 0.9, ot: 0.3, hipW: -0.3, kneeW: 0.4, hipO: 0.15, kneeO: 0.2, bob: -0.02 }],
			[0.45, { wx: -1.5, wz: 0.1, we: 0.25, wt: 0.3, grip: 1.2, ty: 0.55, pitch: 0.2, ox: 0.25, oz: 0.35, oe: 0.7, ot: 0.2, hipW: -0.62, kneeW: 0.78, hipO: 0.38, kneeO: 0.15, bob: -0.09 }],
			[0.66, { wx: -0.55, wz: 0.05, we: 0.85, wt: 1.2, grip: 1.25, ty: 0.8, pitch: 0.24, ox: 0.3, oz: 0.35, oe: 0.7, hipW: -0.62, kneeW: 0.78, hipO: 0.38, kneeO: 0.15, bob: -0.09 }],
			[1, R]
		]
	},
	/** The answer: back up from the left hip across to the right. */
	slash2: {
		dur: 0.42,
		keys: [
			[0, { wx: -0.55, wz: 0.05, we: 0.85, wt: 1.2, grip: 1.25, ty: 0.8, pitch: 0.2, ox: 0.2, oz: 0.3, oe: 0.8, ot: 0.3, hipW: -0.5, kneeW: 0.65, hipO: 0.3, kneeO: 0.2, bob: -0.06 }],
			[0.2, { wx: -0.6, wz: 0.05, we: 1.0, wt: 1.4, grip: 1.2, ty: 0.92, pitch: 0.16 }],
			[0.46, { wx: -1.4, wz: 0.4, we: 0.2, wt: 0, grip: 1.1, ty: -0.1, pitch: 0.16, ox: -0.4, oz: 0.5, oe: 0.6, hipW: -0.62, kneeW: 0.78, hipO: 0.38, kneeO: 0.15, bob: -0.09 }],
			[0.66, { wx: -1.65, wy: -0.35, wz: 0.95, we: 0.3, wt: 0, grip: 0.6, ty: -0.5, pitch: 0.1, ox: -0.5, oz: 0.5, oe: 0.6, hipW: -0.62, kneeW: 0.78, hipO: 0.38, kneeO: 0.15, bob: -0.09 }],
			[1, R]
		]
	},
	/** The third: a thrust off the back foot, the whole arm behind the point. */
	thrust: {
		dur: 0.46,
		keys: [
			[0, R],
			[0.26, { wx: 0.4, wz: 0.2, we: 1.6, wt: 0.2, grip: 1.5, ty: -0.4, pitch: 0, ox: -0.9, oz: 0.2, oe: 0.4, ot: 0.2, hipW: -0.3, kneeW: 0.45, hipO: 0.25, kneeO: 0.4, bob: -0.05 }],
			[0.48, { wx: -1.45, wz: 0.05, we: 0.05, wt: 0, grip: 1.5, ty: 0.7, pitch: 0.3, ox: 0.5, oz: 0.3, oe: 0.3, hipW: -0.8, kneeW: 0.9, hipO: 0.5, kneeO: 0.1, bob: -0.14 }],
			[0.72, { wx: -1.45, wz: 0.05, we: 0.05, grip: 1.5, ty: 0.7, pitch: 0.3, hipW: -0.8, kneeW: 0.9, hipO: 0.5, kneeO: 0.1, bob: -0.14 }],
			[1, R]
		]
	},
	/** Both hands overhead and straight down: slow, and it breaks a guard. */
	heavy: {
		dur: 0.78,
		keys: [
			[0, R],
			[0.36, { wx: -2.9, wz: 0.2, we: 0.9, wt: 0.2, grip: -0.6, ox: -2.8, oz: 0.15, oe: 1.0, ot: 0.3, pitch: -0.18, ty: 0, bob: 0.01, hipW: -0.2, kneeW: 0.15, hipO: 0.1, kneeO: 0.1 }],
			[0.48, { wx: -2.95, wz: 0.2, we: 0.95, grip: -0.7, ox: -2.85, oz: 0.15, oe: 1.05, ot: 0.3, pitch: -0.2, bob: 0.015 }],
			[0.6, { wx: -1.1, wz: 0.1, we: 0.2, wt: 0.3, grip: 1.25, ox: -1.0, oz: 0.05, oe: 0.5, ot: 0.6, pitch: 0.45, ty: 0.1, bob: -0.16, hipW: -0.75, kneeW: 0.95, hipO: 0.45, kneeO: 0.25 }],
			[0.82, { wx: -0.8, wz: 0.1, we: 0.2, wt: 0.3, grip: 1.4, ox: -0.75, oe: 0.45, ot: 0.6, pitch: 0.48, bob: -0.17, hipW: -0.75, kneeW: 0.95, hipO: 0.45, kneeO: 0.25 }],
			[1, R]
		]
	},
	/** A wide level sweep with a pole arm or a long blade. */
	sweep: {
		dur: 0.62,
		keys: [
			[0, R],
			[0.3, { wx: -1.35, wy: -0.9, wz: 1.2, we: 0.35, wt: 0, grip: 1.3, ty: -0.95, ox: -1.2, oy: 0.9, oz: 0.3, oe: 0.9, pitch: 0.05 }],
			[0.55, { wx: -1.4, wy: 0.9, wz: 0.9, we: 0.2, wt: 0.2, grip: 1.3, ty: 0.75, ox: -0.6, oz: 0.4, oe: 0.7, pitch: 0.12, hipO: -0.4, kneeO: 0.4 }],
			[0.74, { wx: -1.3, wy: 1.5, wz: 0.6, we: 0.4, wt: 0.5, grip: 1.3, ty: 1.0, pitch: 0.12, hipO: -0.4, kneeO: 0.4 }],
			[1, R]
		]
	},
	/** A front kick to make room. */
	kick: {
		dur: 0.4,
		keys: [
			[0, {}],
			[0.3, { hipW: -0.9, kneeW: 1.5, pitch: -0.12, wx: 0.3, ox: 0.3, oz: 0.4 }],
			[0.5, { hipW: -1.45, kneeW: 0.05, pitch: -0.2, wx: 0.4, ox: 0.4, oz: 0.5 }],
			[0.7, { hipW: -0.9, kneeW: 1.2, pitch: -0.1 }],
			[1, {}]
		]
	},
	/** Draw and loose. */
	shoot: {
		dur: 0.6,
		keys: [
			[0, { ox: -1.45, oz: 0.12, oe: 0.1, wx: -1.45, wz: 0.3, we: 0.9, wt: 0.5, ty: 0.5 }],
			[0.5, STANCES.aim],
			[0.62, { ox: -1.5, oz: 0.12, oe: 0.05, wx: -1.3, wz: 1.15, we: 1.5, wt: 0, ty: 0.6 }],
			[1, { ox: -1.2, oz: 0.15, oe: 0.3, wx: -0.8, wz: 0.5, we: 1.0, ty: 0.3 }]
		]
	},
	/** An overarm throw: a stone, a net, a handful of yut sticks. */
	throw: {
		dur: 0.5,
		keys: [
			[0, {}],
			[0.35, { wx: -2.6, wz: 0.5, we: 1.6, ty: -0.6, pitch: -0.1, ox: -0.9, oz: 0.3, oe: 0.4 }],
			[0.55, { wx: -1.5, wz: 0.2, we: 0.2, ty: 0.5, pitch: 0.2, hipO: -0.4, kneeO: 0.3 }],
			[0.75, { wx: -0.5, wy: 0.4, wz: 0, we: 0.2, ty: 0.6, pitch: 0.2 }],
			[1, {}]
		]
	},
	/** A gentle underarm toss from a seat. */
	toss: {
		dur: 0.7,
		keys: [
			[0, {}],
			[0.3, { wx: 0.35, we: 0.5, wz: 0.15 }],
			[0.6, { wx: -1.6, we: 0.2, wz: 0.2 }],
			[1, {}]
		]
	},
	/** Reach forward and set something down (a stone on a board, a seed in the ground). */
	place: {
		dur: 0.7,
		keys: [
			[0, {}],
			[0.4, { wx: -1.2, we: 0.25, wt: 0.2, wz: 0.05, pitch: 0.22, headX: 0.25 }],
			[0.6, { wx: -1.2, we: 0.25, wt: 0.2, wz: 0.05, pitch: 0.22, headX: 0.25 }],
			[1, {}]
		]
	},
	/** An open hand raised and a power let go. */
	cast: {
		dur: 0.7,
		keys: [
			[0, {}],
			[0.3, { ox: -0.4, oz: 0.5, oe: 1.6, ot: 0.6, ty: 0.4, pitch: -0.05 }],
			[0.5, { ox: -1.55, oz: 0.25, oe: 0.05, ot: 0, ty: -0.35, pitch: 0.12, hipW: -0.3, kneeW: 0.3 }],
			[0.75, { ox: -1.55, oz: 0.25, oe: 0.05, ty: -0.35, pitch: 0.12 }],
			[1, {}]
		]
	},
	/** Struck: the body gives. */
	hit: {
		dur: 0.32,
		keys: [
			[0, {}],
			[0.25, { pitch: -0.3, headX: -0.3, ty: 0.35, wx: 0.2, wz: 0.6, we: 0.6, ox: 0.3, oz: 0.7, oe: 0.5, hipW: 0.25, kneeW: 0.3, kneeO: 0.25, rx: -0.08 }],
			[1, {}]
		]
	},
	/** A blow caught on the blade. */
	blockhit: {
		dur: 0.26,
		keys: [
			[0, STANCES.guard],
			[0.3, { ...STANCES.guard, wx: -0.95, ox: -0.8, pitch: -0.14, rx: -0.05, bob: -0.08 }],
			[1, STANCES.guard]
		]
	},
	/** Guard broken: arms flung wide. */
	stagger: {
		dur: 0.9,
		keys: [
			[0, {}],
			[0.15, { wx: -0.4, wz: 1.3, we: 0.4, ox: -0.4, oz: 1.3, oe: 0.4, pitch: -0.3, headX: -0.3, rx: -0.12, kneeW: 0.4, kneeO: 0.4, hipW: 0.3, grip: 1.2 }],
			[0.7, { wx: -0.2, wz: 1.0, we: 0.6, ox: -0.2, oz: 1.0, oe: 0.6, pitch: -0.2, headX: -0.1, rx: -0.08, kneeW: 0.5, kneeO: 0.5, grip: 1.2 }],
			[1, {}]
		]
	},
	/** Thrown off the feet and onto the back. */
	fall: {
		dur: 0.7,
		hold: true,
		keys: [
			[0, {}],
			[0.25, { rx: -0.5, lift: 0.18, wx: -0.8, wz: 1.2, we: 0.3, ox: -0.8, oz: 1.2, oe: 0.3, hipW: -0.7, hipO: -0.4, kneeW: 0.8, kneeO: 0.6, headX: 0.3, grip: 1.2 }],
			[0.6, { rx: -1.45, lift: 0.2, wx: -0.4, wz: 1.1, we: 0.3, ox: -0.3, oz: 1.0, oe: 0.4, hipW: -0.3, hipO: 0, kneeW: 0.5, kneeO: 0.2, headX: -0.1, grip: 1.2 }],
			[0.75, { rx: -1.56, lift: 0.1 }],
			[1, STANCES.down]
		]
	},
	/** Up from the ground. */
	rise: {
		dur: 0.7,
		keys: [
			[0, STANCES.down],
			[0.45, { rx: -0.5, lift: 0.05, hipW: -1.2, hipO: -1.0, kneeW: 1.6, kneeO: 1.6, bob: -0.3, pitch: 0.5, wx: 0.4, wz: 0.4, we: 0.3, ox: 0.4, oz: 0.4, oe: 0.3 }],
			[0.8, { rx: 0, lift: 0, hipW: -0.5, hipO: -0.3, kneeW: 0.9, kneeO: 0.8, bob: -0.2, pitch: 0.3 }],
			[1, {}]
		]
	},
	/** A quick step out of the line, body low. */
	dodge: {
		dur: 0.36,
		keys: [
			[0, {}],
			[0.3, { bob: -0.22, pitch: 0.3, kneeW: 0.9, kneeO: 0.9, hipW: -0.5, hipO: -0.6, wx: 0.3, wz: 0.4, ox: 0.3, oz: 0.4, tz: 0.2 }],
			[0.7, { bob: -0.16, pitch: 0.2, kneeW: 0.7, kneeO: 0.6, hipW: -0.3, hipO: -0.4, tz: -0.1 }],
			[1, {}]
		]
	},
	/** Arms up: it is won. */
	cheer: {
		dur: 1.6,
		loop: true,
		keys: [
			// the bounce lifts the whole body, so it sits on top of whatever the legs are doing (a seated figure stays seated)
			[0, { wx: -2.8, wz: 0.4, we: 0.2, ox: -2.8, oz: 0.4, oe: 0.2, grip: 0, headX: -0.2, pitch: -0.08, lift: 0 }],
			[0.5, { wx: -2.6, wz: 0.55, we: 0.45, ox: -2.6, oz: 0.55, oe: 0.45, grip: 0, headX: -0.25, pitch: -0.1, lift: 0.03 }],
			[1, { wx: -2.8, wz: 0.4, we: 0.2, ox: -2.8, oz: 0.4, oe: 0.2, grip: 0, headX: -0.2, pitch: -0.08, lift: 0 }]
		]
	},
	/** A deep bow from the waist, hands together. */
	bow: {
		dur: 1.5,
		keys: [
			[0, {}],
			[0.4, { pitch: 0.8, headX: 0.25, wx: -0.6, we: 1.3, wt: 0.6, ox: -0.6, oe: 1.3, ot: 0.6 }],
			[0.65, { pitch: 0.8, headX: 0.25, wx: -0.6, we: 1.3, wt: 0.6, ox: -0.6, oe: 1.3, ot: 0.6 }],
			[1, {}]
		]
	},
	/** Stoop and take something from the ground. */
	pick: {
		dur: 0.7,
		keys: [
			[0, {}],
			[0.45, { pitch: 0.95, bob: -0.3, kneeW: 1.0, kneeO: 1.0, hipW: -0.9, hipO: -0.9, wx: -1.1, we: 0.1, headX: 0.2 }],
			[1, {}]
		]
	},
	/** A hand held out, pointing someone out. */
	point: {
		dur: 0.9,
		keys: [
			[0, {}],
			[0.3, { ox: -1.5, oz: 0.15, oe: 0.05, ty: -0.3 }],
			[0.75, { ox: -1.5, oz: 0.15, oe: 0.05, ty: -0.3 }],
			[1, {}]
		]
	},
	/** A mallet or a stick swung low beside a horse or the legs. */
	swingLow: {
		dur: 0.5,
		keys: [
			[0, { wx: 0.9, wz: 0.5, we: 0.3, grip: 1.3 }],
			[0.35, { wx: 1.6, wz: 0.6, we: 0.5, grip: 0.9, ty: -0.4 }],
			[0.6, { wx: -0.7, wz: 0.45, we: 0.1, grip: 1.6, ty: 0.35, pitch: 0.15 }],
			[0.8, { wx: -1.5, wz: 0.4, we: 0.2, grip: 1.3, ty: 0.5 }],
			[1, {}]
		]
	}
} satisfies Record<string, Clip>;

export type ClipName = keyof typeof CLIPS;

/* ------------------------------------------------------------------ reading a clip */

const smooth = (k: number) => k * k * (3 - 2 * k);

type Track = { t: number[]; v: number[] };
const tracks = new WeakMap<Clip, Partial<Record<Channel, Track>>>();

function tracksOf(clip: Clip): Partial<Record<Channel, Track>> {
	let made = tracks.get(clip);
	if (!made) {
		made = {};
		for (const [t, pose] of clip.keys) {
			for (const ch of Object.keys(pose) as Channel[]) {
				const tr = (made[ch] ??= { t: [], v: [] });
				tr.t.push(t);
				tr.v.push(pose[ch]!);
			}
		}
		tracks.set(clip, made);
	}
	return made;
}

/** The pose a clip asks for at `k` (0 at its start, 1 at its end), written into `out`. */
export function sample(clip: Clip, k: number, out: Pose = {}): Pose {
	const all = tracksOf(clip);
	for (const ch of Object.keys(all) as Channel[]) {
		const tr = all[ch]!;
		const n = tr.t.length;
		if (k <= tr.t[0]) {
			// before a channel's first key it eases in from rest only if that key is not at the start
			out[ch] = tr.v[0];
			continue;
		}
		if (k >= tr.t[n - 1]) {
			out[ch] = tr.v[n - 1];
			continue;
		}
		let i = 0;
		while (i < n - 2 && k > tr.t[i + 1]) i++;
		const u = (k - tr.t[i]) / Math.max(1e-6, tr.t[i + 1] - tr.t[i]);
		out[ch] = tr.v[i] + (tr.v[i + 1] - tr.v[i]) * smooth(u);
	}
	return out;
}
