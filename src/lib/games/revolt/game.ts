import * as THREE from 'three';
import type { GameContext, GameHandle, HudBar } from '../core/types';
import type { Sound } from '../core/audio';
import type { Label, Labels } from '../core/labels';
import { makeOrbit, stickToWorld } from '../core/camera';
import { daylight } from '../world/kit';
import { makeFx } from '../world/fx';
import { makeActor, type Actor } from '../cast/actor';
import type { Clip, Pose } from '../cast/moves';
import { HEAVY_POLE, HEAVY_SWORD, LIGHT_POLE, LIGHT_SWORD, idle, makeFighter, separate, type Arena, type Fighter, type FighterSpec, type Intent, type MoveSpec } from '../combat/fighter';
import { makeDuelAi, type Ai } from '../combat/ai';
import { ALTAR_TOP, AWNING, GATE, INCENSE, buildField } from './field';
import { FIVE_BLADES, makeCrows } from './crows';
import { W, standing } from './words';
import {
	ALTAR,
	BREATH,
	FIVE,
	FIVE_TOTAL,
	GUKMU,
	INNER,
	MARCH,
	RANKS,
	SILENCE,
	YEON,
	chooseTarget,
	closePace,
	crowAt,
	crowFor,
	crowLimit,
	crowYaw,
	guardNumbers,
	keepOffAltar,
	keepOnField,
	makeMeter,
	makePress,
	marchPace,
	offField,
	postFor,
	pressFor,
	rankFormed,
	ringAngles,
	ringRadius,
	roundAltar,
	wouldReach,
	wrap,
	type CrowAt,
	type CrowHit,
	type Phase,
	type PressFoe,
	type Seat
} from './rules';

/**
 * Yeon's Revolt: one man against three ranks on the review ground south of the fortress, 642.
 *
 * Everything that makes a blow land is `combat/fighter.ts`, and each guard thinks with the duel
 * mind of `combat/ai.ts`. What is added here for one against many: whom his cut is turned to, who
 * of the crowd may press him and who must wait (`makePress` in the rules), the Five Crows (a move
 * laid over the fighter), and the blow that stops before the Gukmu. The rules without pictures are
 * in `rules.ts`; the ground is `field.ts`; the five loose blades are `crows.ts`.
 */

const TAU = Math.PI * 2;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
const ease = (k: number) => k * k * (3 - 2 * k);
/** Seconds for a rank to rise out of the ink at its posts, and for the fallen to go back into it. */
const RISE = 1.1;
const FADE = 2.7;
/** One that has risen but not yet stepped on to the ground is this much ink: dark, and not to be touched. */
const SHADE = 0.62;
/** The sheen of each of the five, for the arc behind a cut: a string of blows runs through them in turn. */
const SHEEN = ['#ffe08a', '#8fbcff', '#ff8478', '#ffffff', '#c3bfe2'];

/* ------------------------------------------------------------------ his blows */

const quick = (m: MoveSpec, q: number, more: Partial<MoveSpec>): MoveSpec => ({
	...m,
	speed: q,
	start: m.start / q,
	end: m.end / q,
	recover: m.recover / q,
	cancel: m.cancel === undefined ? undefined : m.cancel / q,
	...more
});
/** Three cuts in a string: two wide ones that take whoever stands before him, and a thrust that throws one man back. */
const CUTS: MoveSpec[] = [
	quick(LIGHT_SWORD[0], 1.2, { dmg: 8, arc: 1.25, reach: 0.15 }),
	quick(LIGHT_SWORD[1], 1.2, { dmg: 9, arc: 1.25, reach: 0.15 }),
	quick(LIGHT_SWORD[2], 1.15, { dmg: 13, arc: 0.75, reach: 0.45, knock: 5.2 })
];
/** The heavy blow: slow, and no guard on this ground holds against it. */
const HEAVY: MoveSpec = { ...HEAVY_SWORD, dmg: 24, arc: 1.0, reach: 0.3, knock: 6 };
/**
 * The Five Crows, as the fighter kit sees it: a heavy blow that is never live by itself, so the kit
 * holds him in place for its length and strikes nobody; the ring is struck from here.
 */
const CROWS: MoveSpec = { clip: 'heavy', start: 99, end: 99, recover: FIVE_TOTAL, dmg: FIVE.dmg, guardDmg: 999, knock: 6.4, down: true, heavy: true };

/** The throw: gathered low, arms flung wide while the five cut the ring, a hand out to take them back. */
const THROW: Clip = {
	dur: FIVE_TOTAL,
	keys: [
		[0, { wx: -0.45, wz: 0.15, we: 1.0, wt: 0.25, ox: -0.25, oz: 0.25, oe: 1.15, ot: 0.5, pitch: 0.06, bob: -0.045 }],
		[0.15, { wx: -0.6, wz: 0.05, we: 1.9, wt: 1.0, ox: -0.6, oz: 0.05, oe: 1.9, ot: 1.0, pitch: 0.24, bob: -0.15, hipW: -0.5, kneeW: 0.85, hipO: -0.3, kneeO: 0.75, ty: 0, headX: 0.1 }],
		[0.3, { wx: -0.3, wz: 1.45, we: 0.08, wt: 0, ox: -0.3, oz: 1.45, oe: 0.08, ot: 0, pitch: -0.12, bob: 0.02, hipW: -0.4, kneeW: 0.4, hipO: 0.32, kneeO: 0.2, ty: 0, headX: -0.12 }],
		[0.72, { wx: -0.2, wz: 1.35, we: 0.12, wt: 0, ox: -0.2, oz: 1.35, oe: 0.12, ot: 0, pitch: -0.08, bob: 0, hipW: -0.4, kneeW: 0.4, hipO: 0.32, kneeO: 0.2, ty: 0, headX: -0.08 }],
		[0.92, { wx: -1.25, wz: 0.3, we: 0.7, wt: 0.2, ox: -0.5, oz: 0.4, oe: 1.0, ot: 0.4, pitch: 0.08, bob: -0.05, hipW: -0.42, kneeW: 0.55, hipO: 0.2, kneeO: 0.3, ty: 0.2, headX: 0 }],
		[1, { wx: -0.45, wz: 0.15, we: 1.0, wt: 0.25, ox: -0.25, oz: 0.25, oe: 1.15, ot: 0.5, pitch: 0.06, bob: -0.045 }]
	]
};

/** How the Gukmu stands at her altar: hands raised before her, the rite not broken off. */
const VIGIL: Pose = { wx: -0.8, wz: 0.14, we: 1.3, wt: 0.5, ox: -0.8, oz: 0.14, oe: 1.3, ot: 0.5 };

/* ------------------------------------------------------------------ the guards */

type Mode = 'made' | 'post' | 'rise' | 'come' | 'fight' | 'fell';

type Guard = {
	id: number;
	seat: Seat;
	f: Fighter;
	ai: Ai;
	mode: Mode;
	/** Seconds in this mode. */
	t: number;
	/** Its own walking pace: those far off run on, and slow to this when they are near. */
	base: number;
	/** How much of it is ink still: 1 unrisen, `SHADE` while it walks on, 0 once it stands on the ground. */
	shade: number;
	/** What it does when it is not thinking for itself. */
	own: Intent;
	pf: PressFoe;
	/** Where it waits: a bearing from him and how far out. */
	slot: number;
	ring: number;
	label: Label | null;
	crest: THREE.Object3D | null;
};

const guardSpec = (seat: Seat): FighterSpec => {
	const n = guardNumbers(seat.kind, seat.captain);
	const spear = seat.kind === 'spear';
	return {
		id: `${seat.kind}${seat.captain ? '-captain' : ''}`,
		name: seat.captain ? W.captain : spear ? W.glaive : W.sword,
		health: n.health,
		power: n.power,
		speed: n.speed,
		guard: n.guard,
		light: spear ? LIGHT_POLE : LIGHT_SWORD,
		heavy: spear ? HEAVY_POLE : HEAVY_SWORD,
		stance: spear ? 'level' : 'ready',
		tint: '#f2d9b4'
	};
};

/** Where the view can be thrown: the place looked at, the bearing of the eye from it, its tilt and how far back. */
const VIEWS: Record<string, { x: number; y: number; z: number; yaw: number; pitch: number; dist: number }> = {
	awnings: { x: 0, y: 1.2, z: AWNING.z - 1.2, yaw: Math.PI + 0.5, pitch: 0.2, dist: 17 },
	altar: { x: ALTAR.x + 0.4, y: 1.5, z: 0, yaw: 1.02, pitch: 0.13, dist: 8.6 },
	gate: { x: 0, y: 3.4, z: GATE.z + 6.5, yaw: 0.22, pitch: 0.12, dist: 22 },
	whole: { x: 0, y: 0, z: -1.5, yaw: 0.3, pitch: 0.92, dist: 46 }
};

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, hud } = ctx;
	// the low sun of early winter: the golden hour, a little paler and cooler than high summer's
	const sun = daylight(ctx, 'golden', { shadow: 31, fog: [90, 420], tweak: { sun: '#ffd6a6', sunI: 3.0, hemiSky: '#e4ddd0', hemiGround: '#6b5e4d', hemiI: 0.92, exposure: 1.0 } });
	sun.follow(new THREE.Vector3(0, 0, -1));
	const fx = makeFx(scene);
	const field = buildField(scene);
	const crows = makeCrows(scene);
	const meter = makeMeter();
	let pressOpts = pressFor(0);
	let press = makePress(pressOpts);
	const v = new THREE.Vector3();
	const w = new THREE.Vector3();
	const slotAt = new THREE.Vector3();
	const incense = new THREE.Vector3(INCENSE.x, INCENSE.y, INCENSE.z);

	let clock = 0;
	let knell = -9;
	/** The kit rings a gong for every one who falls. Here it is one soft knell for those who fall together. */
	const sound: Sound = {
		tone: ctx.sound.tone,
		music: ctx.sound.music,
		setMuted: ctx.sound.setMuted,
		dispose() {},
		get muted() {
			return ctx.sound.muted;
		},
		play(name, power) {
			if (name === 'gong') {
				if (clock - knell < 0.4) return;
				knell = clock;
				ctx.sound.play('gong', 0.5);
			} else ctx.sound.play(name, power);
		}
	};

	/** No numbers rise from the struck: a blow here is ink and a sound, and nothing is counted. The kit's words (turned, slipped, guard broken) stay. */
	const labels: Labels = {
		add: ctx.labels.add,
		update: ctx.labels.update,
		clear: ctx.labels.clear,
		pop(at, text, color) {
			if (!/^\d+$/.test(text)) ctx.labels.pop(at, text, color);
		}
	};

	/**
	 * `actor.dispose()` frees the figure and what the actor itself made, but leaves the shapes of what
	 * the hall hangs on it (helmet, armour, blades) on the card, so every guard that faded left forty
	 * behind. Some shapes are shared between figures: count who uses each, and free it with its last user.
	 */
	const uses = new Map<THREE.BufferGeometry, number>();
	const claim = (root: THREE.Object3D) =>
		root.traverse((o) => {
			const g = (o as THREE.Mesh).geometry;
			if (g) uses.set(g, (uses.get(g) ?? 0) + 1);
		});
	const release = (root: THREE.Object3D) =>
		root.traverse((o) => {
			const g = (o as THREE.Mesh).geometry;
			if (!g) return;
			const n = (uses.get(g) ?? 1) - 1;
			if (n > 0) uses.set(g, n);
			else {
				uses.delete(g);
				g.dispose();
			}
		});

	/* ---------------------------------------------------------- Yeon, and the Gukmu */

	const yeonSpec: FighterSpec = { id: 'gesomun', name: W.yeon, health: YEON.health, power: YEON.power, speed: YEON.speed, guard: YEON.guard, light: CUTS, heavy: HEAVY, tint: SHEEN[0] };
	const yeonActor = makeActor('gesomun');
	claim(yeonActor.root);
	scene.add(yeonActor.root);
	const me = makeFighter(yeonSpec, yeonActor, 0);
	me.reset(0, 6.6, Math.PI);
	const worn = (on: boolean) => {
		yeonActor.sockets.back.visible = on;
		if (yeonActor.weapon) yeonActor.weapon.visible = on;
	};

	const gukmu = makeActor('gukmu');
	claim(gukmu.root);
	gukmu.root.position.set(GUKMU.x, ALTAR_TOP, GUKMU.z);
	gukmu.root.rotation.y = GUKMU.yaw;
	gukmu.stance(VIGIL);
	scene.add(gukmu.root);
	const gukmuLabel = ctx.labels.add(gukmu.root, ctx.t(W.gukmu.en, W.gukmu.ko), { lift: gukmu.height + 0.28, color: '#ffffff', far: 30 });
	let gukmuLook = 0;

	/* ---------------------------------------------------------- the ranks */

	const guards: Guard[] = [];
	/**
	 * Those not yet on the ground. They are ink still: the edge does not hold them, his blades pass
	 * through them, they pass through him, and they cannot strike. One becomes a man when it steps on.
	 */
	const loose = new Set<THREE.Vector3>();
	const crestMat = new THREE.MeshStandardMaterial({ color: '#f4f0e6', roughness: 0.95 });
	const crestStalk = new THREE.CylinderGeometry(0.012, 0.018, 0.2, 6).translate(0, 0.1, 0);
	const crestPlume = new THREE.SphereGeometry(0.07, 10, 8).scale(1, 3.1, 1).translate(0, 0.38, -0.02);
	let nextId = 1;

	const makeGuard = (seat: Seat, mode: Mode) => {
		const id = nextId++;
		const actor: Actor = makeActor(seat.kind === 'spear' ? 'goguryeo-guard' : 'goguryeo-infantry', { seed: 11 + id * 7, scale: seat.captain ? 1.08 : undefined });
		claim(actor.root);
		let crest: THREE.Object3D | null = null;
		if (seat.captain) {
			// a captain is known from across the ground by the white plume standing on his helmet
			crest = new THREE.Group();
			const stalk = new THREE.Mesh(crestStalk, crestMat);
			const plume = new THREE.Mesh(crestPlume, crestMat);
			stalk.castShadow = plume.castShadow = true;
			crest.add(stalk, plume);
			crest.position.y = 0.3;
			actor.sockets.head.add(crest);
		}
		scene.add(actor.root);
		const spec = guardSpec(seat);
		const f = makeFighter(spec, actor, 1);
		f.reset(seat.post.x, seat.post.z, Math.atan2(-seat.post.x, -seat.post.z));
		f.target = me;
		if (mode === 'made') {
			loose.add(f.pos);
			actor.root.visible = false;
		}
		guards.push({ id, seat, f, ai: makeDuelAi(seat.captain ? 'normal' : 'easy'), mode, t: 0, base: spec.speed, shade: mode === 'made' ? 1 : 0, own: idle(), pf: { id, dist: 99, ready: false, captain: seat.captain }, slot: 0, ring: 5, label: null, crest });
	};

	const freeGuard = (g: Guard) => {
		g.label?.remove();
		loose.delete(g.f.pos);
		// the plume's shapes are shared by the three captains and freed at the end
		g.crest?.removeFromParent();
		release(g.f.actor.root);
		g.f.dispose();
	};

	/* ---------------------------------------------------------- the day */

	let phase: Phase = 'open';
	let phaseT = 0;
	let rank = clamp((Number(ctx.params.rank) || 1) - 1, 0, RANKS.length - 1);
	let outcome: 'playing' | 'won' | 'lost' = 'playing';
	let freeze = 0;
	let slow = 0;
	let talkT = 0;
	let smokeT = 0;
	let landed = 0;
	let taken = 0;
	let fallen = 0;
	let spared = 0;
	/** The rank has enough on the ground to press: until then it only closes its ring. */
	let formed = false;
	/** Seconds since a rank was called. */
	let callT = 99;
	const toMake: Seat[] = [];

	/* his blows */
	let held: Fighter | null = null;
	let sticky: Fighter | null = null;
	let lastMove: MoveSpec | null = null;
	let checked = false;
	let blows = 0;
	let wasFull = false;
	/** Seconds since he fell, as the fight counts them. */
	let fallT = 0;

	/* the Five Crows */
	let crowsOn = false;
	let crowT = 0;
	let thrown = false;
	let throwYaw = 0;
	let yawFrom = 0;
	let halted = -1;
	let haltSaid = false;
	const limits = [1, 1, 1, 1, 1];
	const reached = new Set<Guard>();
	const hit: CrowHit = { blade: 0, at: 0 };
	const where: CrowAt = { angle: 0, k: 0, swept: 0 };

	/* scratch lists, kept so a frame makes nothing */
	const targets: Fighter[] = [];
	const spots: THREE.Vector3[] = [];
	const pressList: PressFoe[] = [];
	const waiting: Guard[] = [];
	const angles: number[] = [];
	const slots: number[] = [];
	const NONE: Fighter[] = [];
	const MEONLY: Fighter[] = [me];
	const aim = { x: 0, z: 0, yaw: 0 };

	const guardOf = (f: Fighter) => guards.find((g) => g.f === f) ?? null;
	const standingNow = () => {
		let n = 0;
		for (const g of guards) if (g.mode !== 'fell') n++;
		return n;
	};

	const arena: Arena = {
		fx,
		sound,
		labels,
		t: ctx.t,
		bound(p) {
			if (!loose.has(p)) keepOnField(p);
			keepOffAltar(p, 0.45);
		},
		// nobody reaches him while the five are out, and nobody strikes a man already down
		foes: (f) => (f === me ? targets : crowsOn || phase !== 'fight' ? NONE : MEONLY),
		onHit(info) {
			const { kind, from, to, move } = info;
			if (from === me) {
				formed = true;
				if (kind === 'hit' || kind === 'out') {
					// the frame holds on every blow that lands: longest on the heavy one, and a breath more on one that ends a man
					freeze = Math.max(freeze, (move === CROWS ? 0.05 : move.heavy ? 0.14 : move === CUTS[2] ? 0.1 : 0.07) + (kind === 'out' && move !== CROWS ? 0.04 : 0));
					landed++;
					// the ring does not feed itself
					if (move !== CROWS) meter.gain(move.heavy ? 'heavy' : move === CUTS[2] ? 'third' : 'cut');
				} else if (kind === 'block') meter.gain('blocked');
				else if (kind === 'break') freeze = Math.max(freeze, 0.09);
				if (kind === 'out') {
					const g = guardOf(to);
					if (g) {
						g.mode = 'fell';
						g.t = 0;
						g.label?.remove();
						g.label = null;
						loose.delete(to.pos);
						fallen++;
						// white for the dead: a few petals where each one falls
						fx.petals(v.set(to.pos.x, 1.3, to.pos.z), 9, '#efe9dc');
						if (standingNow() === 0) slow = 1.0;
					}
				}
			} else if (to === me) {
				if (kind === 'parry') {
					meter.gain('turned');
					freeze = Math.max(freeze, 0.09);
				} else if (kind === 'hit') {
					freeze = Math.max(freeze, move.heavy ? 0.1 : 0.05);
					taken++;
				} else if (kind === 'out') {
					taken++;
					phase = 'fallen';
					phaseT = 0;
					slow = 1.3;
					ctx.sound.music(null);
					talkT = 0;
					hud.set({ prompt: null });
				}
			}
		}
	};

	const callRank = () => {
		phase = 'fight';
		phaseT = 0;
		pressOpts = pressFor(rank);
		press = makePress(pressOpts);
		formed = false;
		callT = 0;
		for (const g of guards) {
			if (g.mode === 'post') {
				g.mode = 'come';
				g.t = 0;
			} else if (g.mode === 'made') {
				// nobody rises at his elbow: a post he stands near is moved round the edge, away from him
				postFor(g.seat.post, me.pos, slotAt);
				g.f.reset(slotAt.x, slotAt.z, Math.atan2(me.pos.x - slotAt.x, me.pos.z - slotAt.z));
				g.mode = 'rise';
				g.t = 0;
				g.f.actor.root.visible = true;
				g.f.actor.ink(1);
				if (g.crest) g.crest.visible = false;
				fx.pool(v.set(g.f.pos.x, 0, g.f.pos.z), 1.0);
				fx.ink(v.set(g.f.pos.x, 0.2, g.f.pos.z), w.set(0, 1.2, 0), 10);
			}
		}
		for (const g of guards) {
			if (g.seat.captain && !g.label) g.label = ctx.labels.add(g.f.actor.root, ctx.t(W.captain.en, W.captain.ko), { lift: g.f.actor.height + 0.5, color: '#f4f0e6', far: 34 });
		}
		ctx.sound.play('drum');
		ctx.sound.music('gesomun');
		hud.banner(W.ranks[rank], 1500);
	};

	const endRank = () => {
		ctx.sound.music(null);
		phaseT = 0;
		if (rank >= RANKS.length - 1) {
			phase = 'gate';
			return;
		}
		phase = 'silence';
		for (const s of RANKS[rank + 1].seats) toMake.push(s);
	};

	const finish = (won: boolean) => {
		if (phase === 'done') return;
		phase = 'done';
		outcome = won ? 'won' : 'lost';
		talkT = 0;
		said = 'none';
		slip.style.display = 'none';
		button.style.display = 'none';
		button.dataset.on = 'false';
		hud.set({ prompt: null, talk: null, actions: [], menu: null });
		// no fanfare and no gold for this: the card says what the record says
		ctx.end(won ? { won: null, title: W.wonTitle, text: W.wonText } : { won: false, title: W.lostTitle, text: W.lostText });
	};

	/* ---------------------------------------------------------- his hand */

	const bearingTo = (f: Fighter) => Math.atan2(f.pos.x - me.pos.x, f.pos.z - me.pos.z);
	const distTo = (f: Fighter) => Math.hypot(f.pos.x - me.pos.x, f.pos.z - me.pos.z);

	/** Whom a cut would go to now: the nearest one in front of where the stick points. */
	const pick = (sx: number, sz: number): Fighter | null => {
		aim.x = me.pos.x;
		aim.z = me.pos.z;
		aim.yaw = me.yaw;
		const i = chooseTarget(aim, sx, sz, spots, sticky ? targets.indexOf(sticky) : -1);
		return i < 0 ? null : targets[i];
	};

	/** The one of them whose blow is coming, for a guard to face. */
	const threat = (): Fighter | null => {
		let best: Fighter | null = null;
		let bd = 4.2;
		for (const f of targets) {
			if (f.state !== 'attack') continue;
			const d = distTo(f);
			if (d < bd) {
				bd = d;
				best = f;
			}
		}
		return best;
	};

	/** The blade checks before the Gukmu, and he is open for a beat. */
	const spare = () => {
		spared++;
		me.stagger(0.62);
		ctx.sound.play('bell');
		hud.toast(W.spared, 2800);
		fx.ring(v.set(GUKMU.x, ALTAR_TOP + 0.03, GUKMU.z), 1.5, '#ffffff');
		fx.motes(v.set(GUKMU.x, ALTAR_TOP + 0.5, GUKMU.z), 12, '#ffffff');
		gukmu.flash('#ffffff', 0.5);
	};

	const beginCrows = () => {
		crowsOn = true;
		crowT = 0;
		thrown = false;
		haltSaid = false;
		meter.spend();
		reached.clear();
		me.target = null;
		held = null;
		yeonActor.trail(false);
		yeonActor.play(THROW);
		yawFrom = me.yaw;
		// if she stands inside the ring, the throw is turned so that no blade leaves along her bearing, and one stops short of her
		const dG = Math.hypot(GUKMU.x - me.pos.x, GUKMU.z - me.pos.z);
		const bG = Math.atan2(GUKMU.x - me.pos.x, GUKMU.z - me.pos.z);
		const near = dG < FIVE.radius + 1.3;
		throwYaw = near ? crowYaw(me.yaw, bG) : me.yaw;
		halted = near ? crowFor(bG, throwYaw, hit).blade : -1;
		for (let i = 0; i < 5; i++) limits[i] = near ? crowLimit(i, throwYaw, bG) : 1;
		crows.begin(me.pos.x, me.pos.z, throwYaw, limits);
		ctx.sound.play('swing', 1.3);
		ctx.labels.pop(v.set(me.pos.x, 2.35, me.pos.z), ctx.t(W.crows.en, W.crows.ko), '#ffe08a');
	};

	const stepCrows = (g: number) => {
		crowT += g;
		if (!thrown && crowT >= FIVE.wind) {
			thrown = true;
			worn(false);
			ctx.sound.play('clash', 0.7);
			fx.jolt(0.3);
			fx.ring(v.set(me.pos.x, 0, me.pos.z), FIVE.radius, '#ffe08a');
			fx.dust(v.set(me.pos.x, 0.1, me.pos.z), 10);
		}
		// he turns once on his heel as they cut the ring
		me.yaw = yawFrom + ease(clamp((crowT - FIVE.wind) / (FIVE.out + FIVE.sweep), 0, 1)) * TAU;
		if (crowT >= FIVE.wind + FIVE.out) {
			for (const gd of guards) {
				if ((gd.mode !== 'fight' && gd.mode !== 'come') || reached.has(gd) || !gd.f.alive || loose.has(gd.f.pos)) continue;
				const d = distTo(gd.f);
				if (d > FIVE.radius) continue;
				crowFor(bearingTo(gd.f), throwYaw, hit);
				const lim = limits[hit.blade];
				if (lim < 1 && hit.at >= lim) continue;
				if (crowAt(hit.blade, crowT, throwYaw, lim, where).swept < hit.at) continue;
				reached.add(gd);
				// the ring passes over one who is already on the ground
				if (gd.f.state === 'down') continue;
				// nothing turns this: a raised guard or a slip is thrown open first
				gd.f.stagger(0.01);
				gd.f.take(me, CROWS, arena);
				fx.sparks(v.set(gd.f.pos.x, 1.2, gd.f.pos.z), 10, FIVE_BLADES[hit.blade].color);
			}
			if (halted >= 0 && !haltSaid && crowT >= FIVE.wind + FIVE.out + limits[halted] * FIVE.sweep) {
				haltSaid = true;
				spared++;
				ctx.sound.play('bell');
				hud.toast(W.spared, 2800);
				fx.sparks(crows.at(halted, v), 14, '#ffffff');
				fx.ring(v.set(GUKMU.x, ALTAR_TOP + 0.03, GUKMU.z), 1.5, '#ffffff');
				gukmu.flash('#ffffff', 0.5);
			}
		}
		if (crowT >= FIVE_TOTAL) {
			crowsOn = false;
			worn(true);
			me.yaw = yawFrom;
			ctx.sound.play('block', 0.7);
		}
	};

	/* ---------------------------------------------------------- the crowd */

	const stepGuards = (g: number) => {
		pressList.length = 0;
		let farthest = 0;
		let nearest = 99;
		for (const gd of guards) {
			if (gd.mode === 'fell') continue;
			const d = distTo(gd.f);
			gd.pf.dist = d;
			if (d > farthest) farthest = d;
			if ((gd.mode === 'fight' || gd.mode === 'come') && d < nearest) nearest = d;
			if (gd.mode !== 'fight') continue;
			// one he is only cutting at keeps its place at him; one thrown on its back loses it
			const s = gd.f.state;
			gd.pf.ready = s !== 'down' && s !== 'rise' && s !== 'out';
			pressList.push(gd.pf);
		}
		press.update(g, pressList);
		// the rank closes its ring before anyone strikes; if he goes at it first, it presses at once
		if (!formed && phase === 'fight') formed = rankFormed(farthest, phaseT, nearest);

		// those who wait stand evenly round him and walk the ring slowly, each rank the other way
		waiting.length = 0;
		angles.length = 0;
		for (const gd of guards) {
			if (gd.mode !== 'fight' || (formed && press.pressing(gd.id))) continue;
			waiting.push(gd);
			angles.push(bearingTo(gd.f));
		}
		ringAngles(angles, rank % 2 ? -0.2 : 0.2, slots);
		for (let i = 0; i < waiting.length; i++) {
			waiting[i].slot = slots[i];
			waiting[i].ring = ringRadius(i);
		}

		const calm = phase !== 'fight' || !me.alive;
		for (const gd of guards) {
			const f = gd.f;
			const own = gd.own;
			own.mx = own.mz = 0;
			gd.t += g;
			if (gd.mode === 'rise') {
				const k = Math.min(1, gd.t / RISE);
				gd.shade = 1 - k * (1 - SHADE);
				f.actor.ink(gd.shade);
				if (k >= 1) {
					gd.mode = 'come';
					gd.t = 0;
				}
				f.intent = own;
			} else if (gd.mode === 'come') {
				// closing on him with the rest of the rank; one he goes out to meet stops and fights where it stands
				const d = gd.pf.dist || 1e-3;
				const pace = formed ? marchPace(d) : closePace(d, farthest);
				f.spec.speed = gd.base * Math.max(pace, 0.01);
				if (pace > 0) {
					// it makes for him, or for the ground just inside the line when he stands on its edge, so it always steps on
					slotAt.set(me.pos.x, 0, me.pos.z);
					keepOnField(slotAt, INNER);
					const gx = slotAt.x - f.pos.x;
					const gz = slotAt.z - f.pos.z;
					const gl = Math.hypot(gx, gz) || 1e-3;
					own.mx = (gx / gl) * 0.9;
					own.mz = (gz / gl) * 0.9;
				}
				// a step inside the line and the ground holds it: from here it can be struck, and strike
				const on = offField(f.pos.x, f.pos.z) < -0.5;
				if (on) loose.delete(f.pos);
				if (on && (formed || d < MARCH.meet)) {
					gd.mode = 'fight';
					gd.t = 0;
					f.spec.speed = gd.base;
				}
				f.intent = calm ? idleNow(own) : own;
			} else if (gd.mode === 'fight' && !calm) {
				const it = gd.ai.think(g, f, me);
				const d = gd.pf.dist || 1e-3;
				if (formed && press.pressing(gd.id)) {
					// a blow may begin only when no other began one a moment ago; its own string runs on
					if (crowsOn) it.light = it.heavy = false;
					else if ((it.light || it.heavy) && f.state !== 'attack' && !press.strike(gd.id)) it.light = it.heavy = false;
					// far from him it comes straight in instead of pacing
					if (d > f.actor.reach + 2.2 && !it.guard && !it.dodge) {
						it.mx = (me.pos.x - f.pos.x) / d;
						it.mz = (me.pos.z - f.pos.z) / d;
					}
				} else {
					it.light = it.heavy = false;
					if (!it.dodge && !(it.guard && d < 3)) {
						it.guard = false;
						// its place in the ring, kept on the ground and off the altar's stone
						slotAt.set(me.pos.x + Math.sin(gd.slot) * gd.ring, 0, me.pos.z + Math.cos(gd.slot) * gd.ring);
						keepOnField(slotAt);
						keepOffAltar(slotAt, 0.7);
						const tx = slotAt.x - f.pos.x;
						const tz = slotAt.z - f.pos.z;
						const l = Math.hypot(tx, tz);
						const k = l > 0.3 ? Math.min(0.85, l * 0.6) / l : 0;
						it.mx = tx * k;
						it.mz = tz * k;
					}
				}
				f.intent = it;
			} else f.intent = idleNow(own);

			// ink until it stands on the ground, then a man: the colour comes into it in a breath
			if (gd.mode === 'come' || gd.mode === 'fight') {
				const want = loose.has(f.pos) ? SHADE : 0;
				if (gd.shade !== want) {
					gd.shade = want > gd.shade ? Math.min(want, gd.shade + g * 2) : Math.max(want, gd.shade - g * 1.5);
					f.actor.ink(gd.shade);
				}
				if (gd.crest) gd.crest.visible = gd.shade < 0.2;
			}

			// a way that lies through the altar's stone is bent round it
			const go = f.intent;
			if (go.mx !== 0 || go.mz !== 0) {
				roundAltar(f.pos.x, f.pos.z, go.mx, go.mz, slotAt);
				go.mx = slotAt.x;
				go.mz = slotAt.z;
			}
		}
	};
	const idleNow = (it: Intent) => {
		it.mx = it.mz = 0;
		it.light = it.heavy = it.guard = it.dodge = false;
		return it;
	};

	/* ---------------------------------------------------------- the camera, and looking over the ground */

	const orbit = makeOrbit(camera, { yaw: 0, pitch: 0.34, dist: 7.4, min: 1.6, max: 120, lift: 0.3, lag: 0.1, low: 0.05, high: 1.4, blocked: field.solid, floor: () => 0 });
	const focus = new THREE.Vector3(me.pos.x, 1.1, me.pos.z);
	let userDist = 7.4;
	/** A phone held upright sees a narrow strip of the ground: the eye stands this much further back, so the ring round him is in it. */
	const TALL = 1.6;
	let pitch = 0.34;
	let dragT = 0;
	/** How far the eye has drawn back of itself: for the ring of the five, and for a breath when a rank is called. */
	let pull = 0;
	/** The place being looked at, or null while the view follows him. */
	let view: string | null = null;
	const viewAt = new THREE.Vector3();
	let menuOpen = false;
	const tall = () => ctx.view().aspect < 1;

	const placesMenu = () => {
		hud.set({
			prompt: null,
			menu: {
				id: 'places',
				dock: 'bottom',
				cancel: true,
				title: W.placesTitle,
				text: W.placesText,
				options: [
					{ id: 'back', label: W.back, note: W.backNote, tint: '#b3261f' },
					{ id: 'awnings', label: W.awnings, note: W.awningsNote, tint: '#d8cdb4' },
					{ id: 'altar', label: W.altar, note: W.altarNote, tint: '#ffffff' },
					{ id: 'gate', label: W.gate, note: W.gateNote, tint: '#a8382b' },
					{ id: 'whole', label: W.whole, note: W.wholeNote, tint: '#c9b48c' }
				]
			}
		});
	};
	const openPlaces = () => {
		if (phase === 'done' || menuOpen) return;
		menuOpen = true;
		ctx.sound.play('select');
		placesMenu();
	};
	const closePlaces = () => {
		if (!menuOpen) return;
		menuOpen = false;
		hud.set({ menu: null });
		// the menu took the prompt away: have the next frame put back whatever belongs there
		shown.h = -1;
		if (view) {
			// cut back to his shoulder as it was
			view = null;
			orbit.jump(focus, lastYaw, pitch, userDist * (tall() ? TALL : 1));
		}
	};
	const lookAt = (id: string) => {
		const p = VIEWS[id];
		if (!p) return;
		if (!view) lastYaw = orbit.yaw;
		view = id;
		viewAt.set(p.x, p.y, p.z);
		orbit.jump(viewAt, p.yaw, p.pitch, p.dist * (tall() ? 1.45 : 1));
		ctx.sound.play('select');
	};
	let lastYaw = 0;

	/* a button of its own for fingers: the shell's row of actions would sit under the right thumb on a narrow screen */
	const button = document.createElement('button');
	button.type = 'button';
	button.style.cssText =
		'position:absolute;left:0.7rem;top:7.3rem;display:none;pointer-events:auto;font:inherit;font-size:0.8rem;line-height:1;padding:0.5rem 0.85rem;border-radius:999px;border:1px solid rgba(255,255,255,0.3);background:rgba(20,14,12,0.6);color:#f3ead8;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);';
	button.addEventListener('click', () => (menuOpen ? closePlaces() : openPlaces()));
	ctx.overlay.appendChild(button);
	/* his one line, for fingers: the shell's talk box lies under the right thumb's buttons on a phone held upright and across
	   the man himself on one held sideways, so it is drawn here: under the bars when upright, at the left foot when sideways */
	const slip = document.createElement('div');
	slip.style.cssText =
		'position:absolute;left:0.7rem;max-width:34rem;display:none;pointer-events:none;padding:0.7rem 0.9rem;border-radius:0.9rem;border:1px solid rgba(255,255,255,0.12);background:rgba(14,18,16,0.88);color:#f4efe4;font-size:0.92rem;line-height:1.5;';
	const slipWho = document.createElement('div');
	slipWho.style.cssText = 'margin-bottom:0.25rem;font-size:0.74rem;color:#c9bfa8;';
	const slipLine = document.createElement('div');
	slip.append(slipWho, slipLine);
	ctx.overlay.appendChild(slip);
	let said: 'none' | 'box' | 'slip' = 'none';
	let uprightWas: boolean | null = null;
	/* a phone is a phone before the first finger lands: the shell shows its thumbs by the same test */
	const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
	const fingers = () => coarse || ctx.view().touch;
	let touchWas: boolean | null = null;
	let langWas = '';
	const chrome = () => {
		const touch = fingers();
		const lang = ctx.lang();
		if (lang !== langWas) {
			langWas = lang;
			button.textContent = ctx.t(W.places.en, W.places.ko);
			gukmuLabel.set(ctx.t(W.gukmu.en, W.gukmu.ko));
			slipWho.textContent = `${ctx.t(W.yeon.en, W.yeon.ko)} · ${ctx.t(W.yeonRole.en, W.yeonRole.ko)}`;
			slipLine.textContent = ctx.t(W.opening.en, W.opening.ko);
		}
		const upright = tall();
		if (upright !== uprightWas) {
			uprightWas = upright;
			slip.style.top = upright ? '10.2rem' : 'auto';
			slip.style.bottom = upright ? 'auto' : '0.8rem';
			slip.style.right = upright ? '0.7rem' : '12.8rem';
		}
		// it steps aside while he looks over the ground
		const say = talkT <= 0 || phase === 'done' || menuOpen ? 'none' : touch ? 'slip' : 'box';
		if (say !== said) {
			said = say;
			slip.style.display = say === 'slip' ? 'block' : 'none';
			hud.set({ talk: say === 'box' ? { name: W.yeon, role: W.yeonRole, line: W.opening } : null });
		}
		const show = phase !== 'done';
		if (touch !== touchWas || button.dataset.on !== String(show)) {
			touchWas = touch;
			button.dataset.on = String(show);
			button.style.display = touch && show ? 'block' : 'none';
			hud.set({ actions: touch || !show ? [] : [{ id: 'places', label: W.places, arg: 'open', key: 'M' }] });
		}
	};

	/* ---------------------------------------------------------- what the shell draws */

	const shown = { h: -1, g: -1, m: -1, n: -1, r: -1, p: '' as string, full: false, touch: false, narrow: false, menu: false };
	const showHud = () => {
		const h = Math.max(0, Math.ceil(me.health));
		const gd = Math.round(me.guard);
		const n = standingNow();
		const full = meter.full;
		const touch = fingers();
		// the shell's row of tools needs the room on a phone held upright
		const narrow = ctx.view().w < 520;
		if (h === shown.h && gd === shown.g && meter.value === shown.m && n === shown.n && rank === shown.r && phase === shown.p && full === shown.full && touch === shown.touch && narrow === shown.narrow && menuOpen === shown.menu) return;
		shown.h = h;
		shown.g = gd;
		shown.m = meter.value;
		shown.n = n;
		shown.r = rank;
		shown.p = phase;
		shown.full = full;
		shown.touch = touch;
		shown.narrow = narrow;
		shown.menu = menuOpen;
		const bars: HudBar[] = [
			{ id: 'yeon', label: W.yeon, value: h, max: yeonSpec.health, color: '#c0392b', side: 'left', sub: { value: gd, max: yeonSpec.guard } },
			{ id: 'crows', label: W.crows, value: meter.value, max: meter.max, color: full ? '#ffe08a' : '#b98a2a', side: 'right', pips: meter.pips }
		];
		hud.set({
			title: narrow ? W.placeShort : W.place,
			sub: phase === 'fight' ? standing(rank, n) : phase === 'silence' ? W.silence : phase === 'gate' ? W.gateOpens : W.year,
			bars,
			// on a phone the foot of the screen belongs to the thumbs: the toast has already said it
			prompt: full && !touch && !menuOpen && phase === 'fight' ? { key: 'K', text: W.readyKey } : null
		});
	};

	/* ---------------------------------------------------------- begin */

	for (const s of RANKS[rank].seats) makeGuard(s, RANKS[rank].posted ? 'post' : 'made');
	if (ctx.params.meter === '1') while (!meter.full) meter.gain('heavy');
	hud.set({ title: W.place, sub: W.year, bars: [], lines: [], menu: null, prompt: null, actions: [], talk: null });
	talkT = 5.2;
	chrome();
	showHud();

	return {
		act(id, arg) {
			if (id !== 'places') return;
			if (arg === 'open') openPlaces();
			else if (arg == null || arg === 'back') closePlaces();
			else lookAt(String(arg));
		},
		update(dt) {
			clock += dt;
			if (talkT > 0) talkT -= dt;
			chrome();
			if (input.keyPressed('KeyM')) {
				if (menuOpen) closePlaces();
				else openPlaces();
			}

			fx.update(dt);
			field.tick(clock, camera.position, me.pos);
			smokeT -= dt;
			if (smokeT <= 0) {
				smokeT = 0.3;
				fx.dust(incense, 1, '#e8e1d3');
			}

			if (menuOpen) {
				// the fight holds as it stands while the ground is looked over
				if (view) orbit.update(dt, viewAt, input);
				else {
					orbit.yaw -= input.look.dx * 0.0042;
					pitch = clamp(pitch + input.look.dy * 0.0034, 0.05, 1.4);
					userDist = clamp(userDist * input.zoom, 2.2, 48);
					orbit.pitch = pitch;
					orbit.dist = userDist * (tall() ? TALL : 1);
					orbit.update(dt, focus, null);
				}
				return;
			}

			// a blow that lands holds the frame for an instant; the last of a rank falls slowly
			if (freeze > 0) freeze -= dt;
			if (slow > 0) slow -= dt;
			const g = dt * (freeze > 0 ? 0.04 : slow > 0 ? 0.32 : 1);
			phaseT += dt;

			/* ---- the day turns */
			if (phase === 'open') {
				if (phaseT > 2.6 || me.pos.z < -2.5) callRank();
			} else if (phase === 'fight') {
				if (standingNow() === 0 && !crowsOn) endRank();
			} else if (phase === 'silence') {
				// the next rank is made one a frame while nothing moves, and his breath comes back
				const s = toMake.shift();
				if (s) makeGuard(s, 'made');
				if (me.alive) me.health = Math.min(yeonSpec.health, me.health + (BREATH * yeonSpec.health * dt) / SILENCE);
				if (phaseT >= SILENCE && toMake.length === 0) {
					rank++;
					callRank();
				}
			} else if (phase === 'gate') {
				const k = clamp((phaseT - 1.6) / 2.8, 0, 1);
				field.gate(ease(k));
				if (phaseT - dt < 1.6 && phaseT >= 1.6) {
					ctx.sound.play('gong', 0.9);
					ctx.sound.play('wood', 0.9);
				}
				if (phaseT > 5.6) finish(true);
			} else if (phase === 'fallen') {
				if (phaseT > 3.7) finish(false);
			}

			/* ---- whom he can strike */
			targets.length = 0;
			spots.length = 0;
			for (const gd of guards) {
				if ((gd.mode !== 'fight' && gd.mode !== 'come') || !gd.f.alive || loose.has(gd.f.pos)) continue;
				targets.push(gd.f);
				spots.push(gd.f.pos);
			}
			if (sticky && !targets.includes(sticky)) sticky = null;
			if (held && !targets.includes(held)) held = null;

			/* ---- his hand */
			const playing = phase !== 'fallen' && phase !== 'done' && me.alive;
			const it = me.intent;
			if (playing) {
				stickToWorld(input.move.x, input.move.y, orbit.yaw, w);
				it.mx = w.x;
				it.mz = w.z;
				it.light = input.pressed('a');
				it.heavy = input.pressed('b');
				it.guard = input.held('c');
				it.dodge = input.pressed('d');
			} else idleNow(it);
			yeonSpec.heavy = meter.full ? CROWS : HEAVY;

			if (!crowsOn) {
				// he turns to no one while he runs; a cut goes to the nearest in front of the stick; a guard faces the blow that is coming
				const front = pick(it.mx, it.mz);
				let want: Fighter | null = null;
				if (me.state === 'attack') want = held;
				else if (me.state === 'guard' || it.guard) want = threat() ?? front;
				else if (it.light || it.heavy) want = front;
				else if (Math.hypot(it.mx, it.mz) < 0.25 && front && distTo(front) < 3.4) want = front;
				me.target = want;

				// the blow he will not strike: checked as it is about to go live, and stopped
				const mv = me.move;
				if (mv && mv !== CROWS && !checked && me.time + g >= mv.start - 0.02) {
					checked = true;
					if (wouldReach(me.pos.x, me.pos.z, me.yaw, yeonActor.reach + (mv.reach ?? 0), mv.arc ?? 1, GUKMU.x, GUKMU.z)) spare();
				}
			}

			stepGuards(g);

			/* ---- everybody moves */
			me.update(g, arena);
			if (!me.alive) {
				// he goes into the ink as they did, the five with him: nothing is left lying on the ground
				fallT += g;
				if (fallT > 1.8) worn(false);
				if (fallT > 2.5) yeonActor.root.visible = false;
			}
			for (const gd of guards) gd.f.update(g, arena);
			for (let i = 0; i < guards.length; i++) {
				const a = guards[i];
				if (a.mode !== 'fight' && a.mode !== 'come') continue;
				if (!loose.has(a.f.pos)) separate(me, a.f, 1.0);
				for (let j = i + 1; j < guards.length; j++) {
					const b = guards[j];
					if (b.mode === 'fight' || b.mode === 'come') separate(a.f, b.f, 0.95);
				}
			}
			for (let i = guards.length - 1; i >= 0; i--) {
				const gd = guards[i];
				if (gd.mode !== 'fell') continue;
				if (gd.crest && gd.t > 1.2) gd.crest.visible = false;
				if (gd.t > FADE) {
					freeGuard(gd);
					guards.splice(i, 1);
				}
			}

			/* ---- a blow has begun: choose whom it goes to, and turn him half the way at once */
			const now = me.move;
			if (now && now !== lastMove) {
				checked = false;
				if (now === CROWS) beginCrows();
				else {
					held = pick(it.mx, it.mz);
					sticky = held;
					me.target = held;
					if (held) me.yaw += wrap(bearingTo(held) - me.yaw) * 0.55;
					blows++;
					yeonSpec.tint = SHEEN[blows % 5];
				}
			}
			lastMove = now;
			if (crowsOn) stepCrows(g);
			crows.update(crowsOn ? crowT : FIVE_TOTAL, g);

			if (meter.full && !wasFull) {
				hud.toast(W.ready, 2600);
				ctx.sound.play('bell', 0.7);
				yeonActor.flash('#ffe08a', 0.5);
			}
			wasFull = meter.full;

			/* ---- the Gukmu does not leave her altar, and does not look away */
			const toHim = wrap(Math.atan2(me.pos.x - GUKMU.x, me.pos.z - GUKMU.z) - GUKMU.yaw);
			gukmuLook += (clamp(toHim, -1.0, 1.0) - gukmuLook) * Math.min(1, dt * 3);
			gukmu.update(dt, { look: gukmuLook });

			/* ---- the camera: behind him, swinging in as he runs across the view, pulling out to the whole ground */
			const dragging = input.look.dx !== 0 || input.look.dy !== 0;
			if (dragging) dragT = 1.4;
			else dragT = Math.max(0, dragT - dt);
			orbit.yaw -= input.look.dx * 0.0042;
			pitch = clamp(pitch + input.look.dy * 0.0034, 0.05, 1.4);
			userDist = clamp(userDist * input.zoom, 2.2, 48);
			if (playing && dragT <= 0 && !crowsOn) orbit.yaw -= input.move.x * 0.85 * dt;
			let px = me.pos.x;
			let pz = me.pos.z;
			if (phase === 'gate') {
				// the last picture: the gate over his shoulder
				const k = ease(clamp(phaseT / 2.2, 0, 1)) * Math.min(1, dt * 1.6);
				orbit.yaw += wrap(-orbit.yaw) * k;
				pitch += (0.2 - pitch) * k;
				userDist += (11 - userDist) * k;
				px *= 0.6;
				pz = pz * 0.6 + (GATE.z + 9) * 0.4;
			}
			// far out the eye rests on the middle of the ground instead of on him
			const wide = ease(clamp((userDist - 16) / 26, 0, 1));
			focus.set(px * (1 - wide), 1.1 * (1 - wide), pz * (1 - wide) + -1.5 * wide);
			// close behind him it draws back and up of itself while the five are out, so the whole ring is seen, and when a rank is called
			callT += dt;
			const wantPull = crowsOn ? 0.62 : phase === 'fight' && callT < 3.4 ? 0.36 * (1 - ease(clamp((callT - 2) / 1.4, 0, 1))) : 0;
			pull += (wantPull - pull) * Math.min(1, dt * (wantPull > pull ? 6.5 : 2.2));
			const near = pull * (1 - wide) * clamp((13 - userDist) / 5, 0, 1);
			// upright, it also looks down a little more: the strip of ground it sees is long, not broad
			orbit.pitch = Math.min(1.4, pitch + near * 0.34 + (tall() ? 0.12 * (1 - wide) : 0));
			orbit.dist = userDist * (tall() ? TALL : 1) * (1 + near);
			orbit.update(dt, focus, null);
			fx.shake(camera);

			showHud();
		},
		debug: () => ({
			phase,
			phaseT,
			rank: rank + 1,
			outcome,
			standing: standingNow(),
			fallen,
			landed,
			taken,
			spared,
			meter: meter.value,
			full: meter.full,
			crows: crowsOn,
			pressing: formed ? press.count : 0,
			formed,
			quiet: press.quiet,
			view,
			menuOpen,
			freeze,
			slow,
			yeon: { state: me.state, health: me.health, guard: me.guard, x: me.pos.x, z: me.pos.z, yaw: me.yaw, target: me.target ? (guardOf(me.target)?.id ?? null) : null, move: me.move?.clip ?? null },
			guards: guards.map((gd) => ({
				id: gd.id,
				kind: gd.seat.kind,
				captain: gd.seat.captain,
				mode: gd.mode,
				state: gd.f.state,
				health: gd.f.health,
				x: gd.f.pos.x,
				z: gd.f.pos.z,
				pressing: formed && press.pressing(gd.id)
			})),
			camera: { yaw: orbit.yaw, pitch, dist: userDist, lastYaw },
			draw: { calls: ctx.renderer.info.render.calls, triangles: ctx.renderer.info.render.triangles, geometries: ctx.renderer.info.memory.geometries, textures: ctx.renderer.info.memory.textures }
		}),
		dispose() {
			ctx.sound.music(null);
			button.remove();
			slip.remove();
			gukmuLabel.remove();
			for (const gd of guards) freeGuard(gd);
			guards.length = 0;
			loose.clear();
			crestMat.dispose();
			crestStalk.dispose();
			crestPlume.dispose();
			release(yeonActor.root);
			me.dispose();
			release(gukmu.root);
			gukmu.dispose();
			uses.clear();
			crows.dispose();
			field.dispose();
			fx.dispose();
			sun.dispose();
		}
	};
}
