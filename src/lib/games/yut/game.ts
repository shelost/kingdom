import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudAction, type Text } from '../core/types';
import { makeOrbit } from '../core/camera';
import { daylight, painted, rng } from '../world/kit';
import { makeFx } from '../world/fx';
import { makeActor, type Actor } from '../cast/actor';
import { STANCES, type Clip, type Pose } from '../cast/moves';
import type { Label } from '../core/labels';
import { makeTable, type Mark } from './board';
import { BUNDLE_SPOT, HOME_SPOT, MAT, PIECE, RING, SEAT, WAIT_SPOT, bundleXZ, makeCounters, makeMat, spots, stationXZ, traySlot, trayXZ, type Counter } from './mat';
import { makeSticks } from './sticks';
import { FLOOR, makeYard } from './yard';
import { LINES, type LineKey } from './lines';
import { HOME, PIECES, THROW_NAMES, WAITING, afterMove, afterThrow, cast, choose, homeCount, newGame, other, piecesAt, preview, units, type Move, type Outcome, type Side, type State, type Steps } from './rules';

/**
 * Yutnori across a straw mat in the Yeon house: you are Yeon Gesomun, and Yeon Soryu sits opposite.
 * The rules are all in `rules.ts` and the tap picking in `board.ts`; this file is the yard, the two
 * who sit in it, the order things happen in, and the camera.
 *
 * Everything that takes time runs off the frame clock (`after`, `tween`), never a timeout, so a
 * paused game stays paused and a check can step it by hand.
 */

type Mode = 'solo' | 'two' | 'auto';
type Stage = 'menu' | 'play' | 'over';
type ViewKind = 'mat' | 'board';

const NAMES: [Text, Text] = [L('Yeon Gesomun', '연개소문'), L('Yeon Soryu', '연소류')];
const SHORT: [Text, Text] = [L('Gesomun', '개소문'), L('Soryu', '소류')];
const TINT = ['#c8322c', '#d98a3a'] as const;

/** Ring colours, all strong enough to read on pale cloth and on straw. */
const GO = '#ee8500';
const TAKE = '#e0261c';
const JOIN = '#1c9a58';
const MINE = '#2a6fdb';

const SIT_WATCH: Pose = { ...STANCES.sit, headX: 0.3, pitch: 0.1 };
const SIT_UP: Pose = { ...STANCES.sit, headX: 0.04, pitch: 0.04 };

/**
 * How each takes a win without leaving the mat (the kit's `cheer` is for one who stands: it lifts the
 * hips to standing height). Soryu throws both arms up and keeps at it; Gesomun raises one fist, once.
 */
const SIT_CHEER: Clip = {
	dur: 1.6,
	loop: true,
	keys: [
		[0, { wx: -2.8, wz: 0.4, we: 0.2, ox: -2.8, oz: 0.4, oe: 0.2, headX: -0.2, pitch: -0.04 }],
		[0.5, { wx: -2.6, wz: 0.55, we: 0.45, ox: -2.6, oz: 0.55, oe: 0.45, headX: -0.26, pitch: -0.09 }],
		[1, { wx: -2.8, wz: 0.4, we: 0.2, ox: -2.8, oz: 0.4, oe: 0.2, headX: -0.2, pitch: -0.04 }]
	]
};
const SIT_FIST: Clip = {
	dur: 0.9,
	hold: true,
	keys: [
		[0, { wx: -0.6, wz: 0.15, we: 1.2, headX: 0.04, pitch: 0.04 }],
		[0.55, { wx: -2.35, wz: 0.3, we: 1.15, headX: -0.14, pitch: -0.03 }],
		[1, { wx: -2.2, wz: 0.28, we: 1.3, headX: -0.1, pitch: -0.02 }]
	]
};

const HOP = PIECE.h + 0.001;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k: number) => k * k * (3 - 2 * k);

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, sound, hud } = ctx;
	const p = ctx.params;
	const rand = p.seed ? rng(Number(p.seed) || 1) : Math.random;
	/** A check may run the clock faster (`?speed=6`). */
	const rate = Math.max(0.25, Math.min(12, Number(p.speed) || 1));
	const coarse = window.matchMedia('(pointer: coarse)').matches;
	/** The canvas in CSS pixels, kept from `resize` so nothing asks the shell for it every frame. */
	let vw = ctx.view().w;
	let vh = ctx.view().h;

	/* ---------------------------------------------------------- the place */

	// a low winter sun from the east, so the two at the mat throw their shadows off the board
	const sun = daylight(ctx, 'day', { shadow: 9, fog: [70, 460], tweak: { el: 36, az: 68, sunI: 2.8, sun: '#fff0d8', hemiI: 1.05, top: '#5f8fc4', horizon: '#dfe8ee', below: '#c9d2da', fog: '#dde5ec' } });
	const fx = makeFx(scene);
	const yard = makeYard();
	scene.add(yard.group);

	/** The playing surface: the top of the mat. Everything on the mat is in `board`'s space. */
	const SURFACE = FLOOR + MAT.h + 0.006;
	const board = new THREE.Group();
	board.name = 'yut-board';
	board.position.y = SURFACE;
	scene.add(board);
	const mat = makeMat();
	board.add(mat.group);
	const table = makeTable(spots(), { y: 0, reach: 0.105, size: 0.088, lit: GO, hover: '#1d2026', chosen: MINE });
	board.add(table.group);
	const counters = makeCounters(board);
	const sticks = makeSticks(board);

	/* ---------------------------------------------------------- the two who sit */

	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};

	const me = makeActor('gesomun', { weapon: 'none' });
	me.root.position.set(0, SURFACE - 0.004, SEAT);
	me.root.rotation.y = Math.PI;
	me.stance(SIT_WATCH);
	// the hall has no figure for Soryu: a plain one in his portrait's colours, and the feathered cap made here
	const soryu = makeActor({ kind: 'official', robe: '#b4541f', trim: '#1b1a1e', height: 1.74, beard: true, grey: true, hat: false, skin: '#d9a57e' }, { seed: 6 });
	soryu.root.position.set(0, SURFACE - 0.004, -SEAT);
	soryu.stance(SIT_WATCH);
	scene.add(me.root, soryu.root);
	soryu.sockets.head.add(featherCap(keep));
	const seats: [Actor, Actor] = [me, soryu];

	// what each body is told every frame, kept so no frame makes a new one
	const STILL = {};
	const speaking = { talk: false };

	/** Where Soryu's words hang: over his head. */
	const sayAt = new THREE.Object3D();
	sayAt.position.set(0, SURFACE + 1.16, -SEAT);
	scene.add(sayAt);

	/* ---------------------------------------------------------- the frame clock */

	type Timer = { t: number; fn: () => void };
	type Tween = { t: number; dur: number; step: (k: number) => void; done?: () => void };
	let timers: Timer[] = [];
	let tweens: Tween[] = [];
	const due: Timer[] = [];
	const ended: Tween[] = [];
	const after = (seconds: number, fn: () => void) => {
		timers.push({ t: seconds, fn });
	};
	const tween = (dur: number, step: (k: number) => void, done?: () => void) => {
		tweens.push({ t: 0, dur: Math.max(1e-3, dur), step, done });
		step(0);
	};
	const runClock = (g: number) => {
		if (timers.length) {
			due.length = 0;
			for (const t of timers) {
				t.t -= g;
				if (t.t <= 0) due.push(t);
			}
			if (due.length) {
				timers = timers.filter((t) => t.t > 0);
				for (const t of due) t.fn();
			}
		}
		if (tweens.length) {
			ended.length = 0;
			for (const w of tweens) {
				w.t += g;
				const k = Math.min(1, w.t / w.dur);
				w.step(k);
				if (k >= 1) ended.push(w);
			}
			if (ended.length) {
				tweens = tweens.filter((w) => !ended.includes(w));
				for (const w of ended) w.done?.();
			}
		}
	};

	/* ---------------------------------------------------------- the game */

	let state: State = newGame(0);
	let mode: Mode = 'solo';
	let stage: Stage = 'menu';
	/** Something is in the air or on its way: taps wait. It says which, for the line under the title. */
	let busy: false | 'throw' | 'move' = false;
	/** The piece or stack picked up: WAITING, a station, or null for none. */
	let sel: number | null = null;
	/** The banked throw chosen in the HUD, when more than one could be spent. */
	let want: Steps | null = null;
	/** How each counter stands in its stack, bottom first, and the order pieces came home in. */
	const rank: [number[], number[]] = [
		[0, 0, 0, 0],
		[0, 0, 0, 0]
	];
	const homeOrder: [number[], number[]] = [[], []];
	let lastLine = -99;
	let lineTurn = 0;
	let clock = 0;

	const isHuman = (side: Side) => mode === 'two' || (mode === 'solo' && side === 0);
	const myTurn = () => stage === 'play' && !busy && isHuman(state.turn);
	const spotOf = (side: Side, from: number) => (from === WAITING ? WAIT_SPOT[side] : from);

	/** Where a counter belongs, in the board's space, as the state stands. */
	const placeOf = (s: State, side: Side, i: number, out: THREE.Vector3) => {
		const at = s.pos[side][i];
		if (at === WAITING) {
			const [x, z] = traySlot(side, 'wait', i);
			return out.set(x, 0.003, z);
		}
		if (at === HOME) {
			const [x, z] = traySlot(side, 'home', Math.max(0, homeOrder[side].indexOf(i)));
			return out.set(x, 0.003, z);
		}
		const [x, z] = stationXZ(at);
		return out.set(x, rank[side][i] * HOP, z);
	};

	/* ---------------------------------------------------------- counts on stacks */

	const counts = new Map<number, { anchor: THREE.Object3D; label: Label }>();
	const setCounts = () => {
		const tall = new Map<number, number>();
		for (const side of [0, 1] as const) for (const at of state.pos[side]) if (at >= 0 && at !== HOME) tall.set(at, (tall.get(at) ?? 0) + 1);
		for (const [at, n] of tall) {
			table.raise(at, n * HOP);
			if (n < 2) continue;
			let c = counts.get(at);
			if (!c) {
				const anchor = new THREE.Object3D();
				board.add(anchor);
				const label = ctx.labels.add(anchor, '', { kind: 'count' });
				label.el.style.cssText += 'font:800 0.78rem/1 system-ui,sans-serif;color:#fff;padding:0.14rem 0.36rem;border-radius:999px;background:rgba(14,18,16,0.82);pointer-events:none;';
				c = { anchor, label };
				counts.set(at, c);
			}
			const [x, z] = stationXZ(at);
			c.anchor.position.set(x, n * HOP + 0.035, z);
			c.label.set(String(n));
			c.label.show(true);
		}
		for (const [at, c] of counts) {
			if ((tall.get(at) ?? 0) >= 2) continue;
			c.label.show(false);
			if (!tall.has(at)) table.raise(at, 0);
		}
	};

	const v = new THREE.Vector3();
	/** Set every counter where the state says it is. */
	const settle = () => {
		for (const side of [0, 1] as const) for (const c of counters.list[side]) c.group.position.copy(placeOf(state, side, c.index, v));
		setCounts();
	};

	/* ---------------------------------------------------------- what is lit, and what a tap may mean */

	const dests = new Map<number, Move>();
	const unitSpots = new Map<number, number>();
	const pickable = new Set<number>();
	const marks: Mark[] = [];

	const refreshMarks = () => {
		dests.clear();
		unitSpots.clear();
		pickable.clear();
		marks.length = 0;
		table.choose(null);
		if (!myTurn()) {
			table.light(marks);
			return;
		}
		const side = state.turn;
		if (state.phase === 'throw') {
			// the sticks themselves are a button
			marks.push({ id: BUNDLE_SPOT[side], color: GO });
			pickable.add(BUNDLE_SPOT[side]);
			table.light(marks);
			return;
		}
		if (state.phase !== 'move') {
			table.light(marks);
			return;
		}
		const us = units(state, side);
		for (const u of us) unitSpots.set(spotOf(side, u.from), u.from);
		if (sel != null && !us.some((u) => u.from === sel)) sel = null;
		if (sel == null && us.length === 1) sel = us[0].from;
		if (sel == null) {
			for (const id of unitSpots.keys()) marks.push({ id, color: MINE });
		} else {
			// every throw in hand carries the piece along one road: light where each would set it down, and dot the way
			const values = [...new Set(state.bank)].sort((a, b) => a - b).filter((s) => want == null || s === want);
			let longest: number[] = [];
			for (const steps of values) {
				const o = preview(state, { steps, from: sel });
				const spot = o.home ? HOME_SPOT[side] : o.to;
				if (!dests.has(spot)) {
					dests.set(spot, o.move);
					marks.push({ id: spot, color: o.took.length ? TAKE : o.joined ? JOIN : GO });
				}
				if (o.path.length > longest.length) longest = o.path;
			}
			for (const at of longest) if (at !== HOME && !dests.has(at)) marks.push({ id: at, color: GO, kind: 'dot' });
			table.choose(spotOf(side, sel), MINE);
		}
		for (const id of unitSpots.keys()) pickable.add(id);
		for (const id of dests.keys()) pickable.add(id);
		table.light(marks);
	};

	/* ---------------------------------------------------------- the HUD */

	const throwLabel = (s: Steps): Text => L(`${THROW_NAMES[s].en} · ${s}`, `${THROW_NAMES[s].ko} · ${s}`);

	const refreshHud = () => {
		if (stage === 'menu') return;
		const side = state.turn;
		const human = isHuman(side);
		const mine = mode === 'solo' && side === 0;
		let title: Text;
		let sub: Text;
		if (stage === 'over') {
			// short, like every title here: a long one pushes the shell's buttons onto the bars on a phone
			title = L('Game over', '판이 끝났습니다');
			sub = L('', '');
		} else {
			title = mine ? L('Your turn', '내 차례') : L(`${SHORT[side].en}’s turn`, `${SHORT[side].ko} 차례`);
			// a throw stays "a throw" until the sticks are read and taken up, though the rules have moved on to the move
			if (busy === 'throw' || (!busy && state.phase === 'throw')) sub = !human ? L('He throws', '윷을 던집니다') : busy ? L('The sticks are in the air', '윷가락이 떴습니다') : L('Throw the sticks', '윷을 던지세요');
			else if (!human) sub = L('He moves', '말을 옮깁니다');
			else if (busy) sub = L('The piece is on its way', '말이 갑니다');
			else if (sel == null) sub = L('Pick one of your pieces', '옮길 말을 고르세요');
			else if (dests.size === 1 && dests.has(HOME_SPOT[side])) sub = L('Bring it home: pick the lit tray', '말을 냅니다. 빛나는 자리를 고르세요');
			else sub = L('Pick a lit station', '빛나는 밭을 고르세요');
		}
		const actions: HudAction[] = [];
		if (stage === 'play') {
			if (human && state.phase === 'throw') actions.push({ id: 'throw', label: L('Throw', '던지기'), key: coarse ? undefined : 'Space', off: !!busy });
			const canSpend = human && state.phase === 'move' && !busy;
			// what is banked, in the order it fell, one pill for each kind of throw: a tap chooses which to spend
			const kinds = [...new Set(state.bank)];
			for (const s of kinds) {
				const n = state.bank.filter((b) => b === s).length;
				const label = throwLabel(s);
				actions.push({ id: 'spend', arg: s, label: n > 1 ? L(`${label.en} ×${n}`, `${label.ko} ×${n}`) : label, on: canSpend && (want === s || kinds.length === 1) });
			}
			// the shell's row wraps at half the screen's width: on a phone with four kinds in hand the view button gives up its place
			if (!(vw < 520 && kinds.length >= 4)) actions.push({ id: 'view', label: view.kind === 'board' ? L('Mat', '멍석 보기') : L('Board', '판 보기'), key: coarse ? undefined : 'B' });
		}
		hud.set({
			title,
			sub,
			actions,
			bars: [
				{ id: 'me', label: L(`${NAMES[0].en} · home ${homeCount(state, 0)}`, `${NAMES[0].ko} · 난 말 ${homeCount(state, 0)}`), value: homeCount(state, 0), max: PIECES, color: TINT[0], side: 'left' },
				{ id: 'foe', label: L(`home ${homeCount(state, 1)} · ${NAMES[1].en}`, `난 말 ${homeCount(state, 1)} · ${NAMES[1].ko}`), value: homeCount(state, 1), max: PIECES, color: TINT[1], side: 'right' }
			]
		});
	};
	const refresh = () => {
		refreshMarks();
		refreshHud();
	};

	/* ---------------------------------------------------------- Soryu speaks */

	let sayLabel: Label | null = null;
	let sayT = 0;
	/**
	 * Hang the words over his head as the camera now stands. They are a paper slip some 240 pixels
	 * wide, so near an edge of the screen the slip slides inward and none of it is cut off.
	 * False when he is behind the camera.
	 */
	const placeSay = () => {
		const w = vw;
		const h = vh;
		v.set(0, SURFACE + 1.2, -SEAT).project(camera);
		if (v.z >= 1) return false;
		const half = Math.min(132, w / 2 - 6);
		const x = Math.max(half, Math.min(w - half, ((v.x + 1) / 2) * w));
		// with his head up under the HUD or off the top, the slip hangs just below the HUD and over him
		const y = Math.max(safeTop() + 84, Math.min(h - safeFoot() - 8, ((1 - v.y) / 2) * h));
		v.x = (x / w) * 2 - 1;
		v.y = 1 - (2 * y) / h;
		sayAt.position.copy(v.unproject(camera));
		return true;
	};
	const hush = () => {
		sayLabel?.remove();
		sayLabel = null;
		sayT = 0;
		soryu.stance(SIT_WATCH);
	};
	const say = (key: LineKey, force = false, seconds = 4.2) => {
		if (mode !== 'solo') return null;
		// few lines: never two close together unless the moment is the end of the game
		if (!force && clock - lastLine < 9) return null;
		const set = LINES[key];
		const line = set[lineTurn++ % set.length];
		lastLine = clock;
		hush();
		const text = ctx.t(line.en, line.ko);
		// over his head when he is in the picture; as a line under the title when he is not
		if (placeSay()) {
			sayLabel = ctx.labels.add(sayAt, text, { kind: 'say' });
			// Korean breaks between words, not inside them
			sayLabel.el.style.wordBreak = 'keep-all';
		}
		else hud.toast(L(`${SHORT[1].en}: ${line.en}`, `${SHORT[1].ko}: ${line.ko}`), seconds * 1000);
		sayT = seconds;
		soryu.stance(SIT_UP);
		return line;
	};

	/* ---------------------------------------------------------- the camera */

	const orbit = makeOrbit(camera, { yaw: 0, pitch: 0.7, dist: 4, min: 1.25, max: 9.5, low: 0.14, high: 1.5, lift: 0, lag: 0.18 });
	const focus = new THREE.Vector3(0, SURFACE, 0);
	const view: { kind: ViewKind; side: Side } = { kind: 'mat', side: 0 };
	const probe = new THREE.PerspectiveCamera();
	const pv = new THREE.Vector3();
	const dir = new THREE.Vector3();
	const up = new THREE.Vector3();
	const aim = new THREE.Vector3();
	const mustSee: THREE.Vector3[] = [];
	for (let i = 0; i < 48; i++) mustSee.push(new THREE.Vector3());

	/** Pixels the HUD keeps at the top and the foot of the canvas. */
	const safeTop = () => (vh < 480 ? 62 : 104);
	const safeFoot = () => (vh < 480 ? 62 : 74);
	/** A screen wider than it is tall looks at the mat from its open side; a tall one from the seat. */
	const wide = () => vw / vh >= 1.15;
	/** A phone on its side: too little height to show the board and both heads at a size a thumb can use. */
	const short = () => vh < 480;

	type Shot = { yaw: number; pitch: number; dist: number; at: THREE.Vector3 };

	/**
	 * The nearest the camera can stand at a given turn and tilt with the first `n` points of `mustSee`
	 * inside the frame the HUD leaves, and where it must look for them to sit in the middle of it.
	 */
	const fit = (yaw: number, pitch: number, n: number): Shot => {
		const w = vw;
		const h = vh;
		probe.fov = camera.fov;
		probe.aspect = w / h;
		probe.near = 0.05;
		probe.far = 400;
		probe.updateProjectionMatrix();
		const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
		const top = 1 - (2 * safeTop()) / h;
		const foot = -1 + (2 * safeFoot()) / h;
		const edge = 1 - 20 / w;
		dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
		// the way "up the screen" lies in the world: the aim slides along it to centre what must be seen
		up.set(-Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), -Math.cos(yaw) * Math.sin(pitch));
		let lowX = 0;
		let highX = 0;
		let lowY = 0;
		let highY = 0;
		let behind = false;
		const measure = (d: number) => {
			probe.position.copy(aim).addScaledVector(dir, d);
			probe.lookAt(aim);
			probe.updateMatrixWorld();
			lowX = lowY = Infinity;
			highX = highY = -Infinity;
			behind = false;
			for (let i = 0; i < n; i++) {
				pv.copy(mustSee[i]).project(probe);
				if (pv.z > 1) behind = true;
				lowX = Math.min(lowX, pv.x);
				highX = Math.max(highX, pv.x);
				lowY = Math.min(lowY, pv.y);
				highY = Math.max(highY, pv.y);
			}
		};
		const ok = (d: number) => {
			aim.set(0, SURFACE, 0);
			for (let i = 0; i < 5; i++) {
				measure(d);
				if (behind) return false;
				aim.addScaledVector(up, ((lowY + highY) / 2 - (top + foot) / 2) * d * half);
			}
			measure(d);
			return !behind && highX <= edge && lowX >= -edge && highY <= top && lowY >= foot;
		};
		let lo = 0.9;
		let hi = 18;
		for (let i = 0; i < 22; i++) {
			const mid = (lo + hi) / 2;
			if (ok(mid)) hi = mid;
			else lo = mid;
		}
		ok(hi);
		return { yaw, pitch, dist: hi, at: aim.clone() };
	};

	/**
	 * Where the camera stands for a view.
	 * `mat`: the two at the mat. On a wide screen from the open east side, Gesomun at the left and
	 * Soryu at the right, since from behind either of them a head hides the board. On a tall screen
	 * from over the head of whoever is to play, steeply, so the board fills the width. On a wide
	 * screen with no height (a phone on its side) the same east side, nearer and steeper.
	 * `board`: straight down, turned the same way.
	 */
	const shotFor = (kind: ViewKind, side: Side): Shot => {
		const s = side === 0 ? 1 : -1;
		const yaw = wide() ? Math.PI / 2 : side === 0 ? 0 : Math.PI;
		let n = 0;
		for (let i = 0; i < 20; i++) {
			const a = (i / 20) * Math.PI * 2;
			mustSee[n++].set(Math.cos(a) * (RING + 0.1), SURFACE, Math.sin(a) * (RING + 0.1));
		}
		const both = kind === 'board' || wide();
		for (const who of [0, 1] as const) {
			if (!both && who !== side) continue;
			for (const k of ['wait', 'home'] as const) {
				const [x, z] = trayXZ(who, k);
				mustSee[n++].set(x + Math.sign(x) * 0.18, SURFACE + 0.04, z + Math.sign(z) * 0.18);
				mustSee[n++].set(x - Math.sign(x) * 0.18, SURFACE + 0.04, z + Math.sign(z) * 0.18);
			}
		}
		if (kind === 'board') return fit(yaw, 1.5, n);
		// on a phone held sideways the board takes all the height there is, and the two are seen from the chin down
		if (wide() && short()) return fit(yaw, 0.78, n);
		if (wide()) {
			// both heads, their backs, and room over Soryu's head for what he says
			for (const o of [1, -1]) {
				mustSee[n++].set(0, SURFACE + 1.08, SEAT * o);
				mustSee[n++].set(0, SURFACE + 0.5, (SEAT + 0.34) * o);
			}
			mustSee[n++].set(0, SURFACE + 1.5, -SEAT);
			return fit(yaw, 0.6, n);
		}
		// the one opposite, head and all, and room over Soryu's head for what he says
		mustSee[n++].set(0, SURFACE + (s === 1 ? 1.5 : 1.12), -SEAT * s);
		return fit(yaw, 0.88, n);
	};

	let shotFrom: Shot | null = null;
	let shotTo: Shot | null = null;
	let shotT = 0;
	let shotDur = 0.6;
	const glide = (to: Shot, seconds: number) => {
		shotFrom = { yaw: orbit.yaw, pitch: orbit.pitch, dist: orbit.dist, at: focus.clone() };
		shotTo = { ...to, yaw: orbit.yaw + wrap(to.yaw - orbit.yaw) };
		shotT = 0;
		shotDur = seconds;
	};
	const frame = (snap = false, seconds = 0.6) => {
		const to = shotFor(view.kind, view.side);
		if (snap) {
			shotFrom = shotTo = null;
			focus.copy(to.at);
			orbit.jump(focus, to.yaw, to.pitch, to.dist);
			return;
		}
		glide(to, seconds);
	};

	/* ---------------------------------------------------------- a throw */

	const hand = [new THREE.Vector3(), new THREE.Vector3()];
	const world = new THREE.Vector3();

	const throwNow = () => {
		if (stage !== 'play' || busy || state.phase !== 'throw') return;
		busy = 'throw';
		sel = null;
		want = null;
		const side = state.turn;
		const result = cast(rand);
		const actor = seats[side];
		actor.stance(SIT_UP);
		actor.play('toss', { speed: 1.1 });
		sound.play('swing', 0.5);
		refresh();
		let struck = 0;
		sticks.toss({
			hand: (out) => actor.fist(out),
			release: 0.36,
			flats: result.flats,
			rand,
			onLand() {
				sound.play('wood', 0.55 + 0.12 * struck++);
			},
			onSettled() {
				state = afterThrow(state, result.steps);
				const name = THROW_NAMES[result.steps];
				hud.banner(L(`${name.en} · ${result.steps}`, `${name.ko} · ${result.steps}`), 1150);
				if (result.steps >= 4) {
					sound.play('bell', 0.8);
					hud.toast(L(`${name.en}: throw again`, `${name.ko}! 한 번 더 던집니다`), 1900);
					if (result.steps === 5) say(side === 1 ? 'hisMo' : 'yourMo');
				}
				refreshHud();
				// read them, then take them up again
				after(0.9, () => {
					const [bx, bz] = bundleXZ(side);
					actor.stance(SIT_WATCH);
					sticks.gather(bx, bz, 0.36, () => {
						busy = false;
						next();
					});
				});
			}
		});
	};

	/* ---------------------------------------------------------- a move */

	const from = new THREE.Vector3();
	const to = new THREE.Vector3();

	/** Carry counters from where they are to where they should be, in one hop. `targets[i]` is the foot of counter `i`. */
	const hop = (cs: Counter[], targets: THREE.Vector3[], dur: number, arc: number, done: () => void) => {
		const starts = cs.map((c) => c.group.position.clone());
		tween(
			dur,
			(k) => {
				const e = ease(k);
				const up = Math.sin(k * Math.PI) * arc;
				for (let i = 0; i < cs.length; i++) cs[i].group.position.lerpVectors(starts[i], targets[i], e).setY(starts[i].y + (targets[i].y - starts[i].y) * e + up);
			},
			done
		);
	};

	const playMove = (m: Move) => {
		if (stage !== 'play' || busy || state.phase !== 'move') return;
		let made: { state: State; outcome: Outcome };
		try {
			made = afterMove(state, m);
		} catch {
			return;
		}
		busy = 'move';
		const before = state;
		const o = made.outcome;
		const side = o.side;
		const foe = other(side);
		sel = null;
		want = null;
		refresh();
		seats[side].play('place', { speed: 1 });

		// the stack as it stands, bottom first, and what is on each station it passes
		const movers = [...o.pieces].sort((a, b) => rank[side][a] - rank[side][b]).map((i) => counters.list[side][i]);
		const standing = (at: number) => piecesAt(before, 0, at).length + piecesAt(before, 1, at).length;
		const base = o.home || o.took.length ? 0 : piecesAt(before, side, o.to).length;
		for (const c of counts.values()) c.label.show(false);

		const land = () => {
			// the rules have moved on: write down how the stack now stands, then show what happened
			movers.forEach((c, j) => (rank[side][c.index] = base + j));
			if (o.home) for (const c of movers) homeOrder[side].push(c.index);
			for (const i of o.took) rank[foe][i] = 0;
			state = made.state;
			const spot = o.home ? HOME_SPOT[side] : o.to;
			table.place(spot, world, 0.02);
			let wait = 0.22;
			if (o.took.length) {
				sound.play('hit', 0.8);
				fx.ink(world, undefined, 18);
				fx.ring(world, 0.34, TAKE);
				fx.jolt(0.25);
				ctx.labels.pop(world.clone().setY(world.y + 0.12), ctx.t('Taken!', '잡았다!'), TAKE);
				// theirs go back to wait, in a high arc
				const taken = o.took.map((i) => counters.list[foe][i]);
				hop(
					taken,
					taken.map((c) => placeOf(state, foe, c.index, new THREE.Vector3())),
					0.55,
					0.42,
					() => sound.play('stone', 0.5)
				);
				wait = 0.75;
				if (mode === 'solo') sound.play(side === 0 ? 'good' : 'bad', 0.6);
				say(side === 1 ? 'heTakes' : 'heIsTaken');
				if (o.again) hud.toast(L('A piece taken: throw again', '말을 잡았습니다. 한 번 더 던집니다'), 2000);
			} else if (o.home) {
				sound.play('good', 0.8);
				fx.motes(world, 16, '#ffe9a8');
				fx.ring(world, 0.3, '#ffd66b');
				ctx.labels.pop(world.clone().setY(world.y + 0.12), ctx.t('Home!', '났다!'), '#ffd66b');
				wait = 0.45;
			} else {
				sound.play('stone', 0.8);
				if (o.joined) fx.ring(world, 0.26, JOIN);
			}
			after(wait, () => {
				settle();
				finishMove(before);
			});
		};

		// one hop for every station on the road; the last sets the stack down
		const stops = o.path;
		const step = (k: number) => {
			const at = stops[k];
			const last = k === stops.length - 1;
			const targets = movers.map((c, j) => {
				if (at === HOME) {
					const [x, z] = traySlot(side, 'home', homeOrder[side].length + j);
					return new THREE.Vector3(x, 0.003, z);
				}
				const [x, z] = stationXZ(at);
				return new THREE.Vector3(x, ((last ? base : standing(at)) + j) * HOP, z);
			});
			from.copy(movers[0].group.position);
			to.copy(targets[0]);
			const far = Math.hypot(to.x - from.x, to.z - from.z);
			hop(movers, targets, 0.15 + far * 0.3, 0.07 + far * 0.3, () => {
				if (last) land();
				else {
					sound.play('tick', 0.5);
					step(k + 1);
				}
			});
		};
		after(0.16, () => step(0));
	};

	const finishMove = (before: State) => {
		if (state.phase === 'over') {
			busy = false;
			finish();
			return;
		}
		if (state.turn !== before.turn) {
			// the sticks cross the mat to whoever throws next: from here it is their throw
			busy = 'throw';
			const [bx, bz] = bundleXZ(state.turn);
			if (mode === 'two') {
				// on a tall screen the view is from a seat: go round to the other one
				view.side = state.turn;
				if (!wide()) frame(false, 0.9);
			}
			refreshHud();
			sticks.gather(bx, bz, 0.5, () => {
				sound.play('tick', 0.4);
				busy = false;
				next();
			});
			return;
		}
		busy = false;
		next();
	};

	/** Whatever the state now asks for: a throw, a move, or the end. */
	const next = () => {
		refresh();
		if (stage !== 'play') return;
		if (isHuman(state.turn)) return;
		// the other side takes a breath, then plays
		const turn = state.turn;
		after(state.phase === 'throw' ? 0.6 : 0.75, () => {
			if (stage !== 'play' || busy || state.turn !== turn) return;
			if (state.phase === 'throw') throwNow();
			else {
				const m = choose(state);
				if (m) playMove(m);
			}
		});
	};

	/**
	 * Stand back for the last look: the two of them, the mat, the house behind. The result card takes
	 * the middle of the screen, so they sit in the lower third and the house rises behind it.
	 */
	const lastLook = (): Shot => ({ yaw: wide() ? 1.0 : 0.46, pitch: 0.2, dist: wide() ? 7.4 : 10.5, at: new THREE.Vector3(0, SURFACE + (wide() ? 2.5 : 2.9), -0.6) });

	const finish = () => {
		stage = 'over';
		const winner = state.winner ?? 0;
		refresh();
		seats[winner].stance(SIT_UP);
		seats[winner].play(winner === 0 ? SIT_FIST : SIT_CHEER);
		seats[other(winner)].stance(SIT_UP);
		v.set(0, SURFACE + 0.9, winner === 0 ? SEAT : -SEAT);
		fx.petals(v, 36, winner === 0 ? '#f6b6c8' : '#ffe2a8');
		glide(lastLook(), 2.2);
		// his last words hang until the card comes up and carries them
		const line = say(winner === 1 ? 'heWins' : 'youWin', true, 2.3);
		const s0 = state.stats[0];
		const s1 = state.stats[1];
		after(2.4, () => {
			// the card carries his last words now
			sayLabel?.remove();
			sayLabel = null;
			ctx.end({
				won: mode === 'solo' ? winner === 0 : null,
				title: mode === 'solo' ? (winner === 0 ? L('All four home', '네 말이 모두 났습니다') : L('Soryu has the game', '소류가 이겼습니다')) : L(`${NAMES[winner].en} has the game`, `${NAMES[winner].ko}의 승리`),
				text: line ? L(`${SHORT[1].en}: “${line.en}”`, `${SHORT[1].ko}: “${line.ko}”`) : L(`${NAMES[0].en} ${homeCount(state, 0)} : ${homeCount(state, 1)} ${NAMES[1].en}`, `${NAMES[0].ko} ${homeCount(state, 0)} : ${homeCount(state, 1)} ${NAMES[1].ko}`),
				score: L(
					`Home ${homeCount(state, 0)} : ${homeCount(state, 1)} · taken ${s0.taken} : ${s1.taken} · throws ${s0.throws} : ${s1.throws}`,
					`난 말 ${homeCount(state, 0)} : ${homeCount(state, 1)} · 잡은 말 ${s0.taken} : ${s1.taken} · 던진 횟수 ${s0.throws} : ${s1.throws}`
				)
			});
		});
	};

	/* ---------------------------------------------------------- begin */

	const begin = (m: Mode) => {
		mode = m;
		stage = 'play';
		state = newGame(0);
		// a check can start near the end: `?near=me` or `?near=foe` puts three home and the fourth on the last side
		if (p.near === 'me' || p.near === 'foe' || p.near === 'both') {
			for (const side of [0, 1] as const) {
				if (p.near !== 'both' && (p.near === 'me') !== (side === 0)) continue;
				state.pos[side] = [HOME, HOME, HOME, 18];
				homeOrder[side].push(0, 1, 2);
			}
		}
		// and with throws already in hand: `?bank=5,2`
		const banked = String(p.bank ?? '')
			.split(',')
			.map(Number)
			.filter((n): n is Steps => n >= 1 && n <= 5 && Number.isInteger(n));
		if (banked.length) {
			state.bank = banked;
			state.throws = 0;
			state.phase = 'move';
		}
		busy = false;
		hud.set({ menu: null });
		const [bx, bz] = bundleXZ(0);
		sticks.lay(bx, bz);
		settle();
		view.kind = 'mat';
		view.side = 0;
		frame(false, 0.9);
		sound.music('gesomun');
		if (mode === 'solo') after(0.5, () => say('open', true));
		next();
	};

	const askMode = () => {
		hud.set({
			title: L('The Yeon house', '연씨 집'),
			sub: L('Pyongyang, the first month', '평양, 정월'),
			bars: [],
			actions: [],
			menu: {
				id: 'mode',
				dock: 'bottom',
				title: L('Who sits across the mat?', '멍석 맞은편에 누가 앉습니까?'),
				options: [
					{ id: 'solo', label: NAMES[1], note: L('He plays plainly, and talks while he does it', '수는 담백하게 두고, 두는 내내 말이 많습니다'), tint: TINT[1] },
					{ id: 'two', label: L('Two at one mat', '둘이서 한 멍석'), note: L('Pass the device: the second player takes Soryu’s pieces', '기기를 돌려 가며 둡니다. 두 번째 사람이 소류의 말을 씁니다'), tint: '#8fa8ff' }
				]
			}
		});
	};

	{
		const [bx, bz] = bundleXZ(0);
		sticks.lay(bx, bz);
	}
	settle();
	frame(true);
	if (p.mode === 'solo' || p.mode === 'two' || p.mode === 'auto') {
		// a check names the opponent in the address and skips the chooser
		begin(p.mode);
		frame(true);
	} else askMode();

	const onTap = (id: number | null) => {
		if (!myTurn()) return;
		const side = state.turn;
		if (state.phase === 'throw') {
			if (id === BUNDLE_SPOT[side]) throwNow();
			return;
		}
		if (id == null) {
			// a tap on nothing lets go of the piece, when there is another it could have been
			if (sel != null && unitSpots.size > 1) {
				sel = null;
				refresh();
			}
			return;
		}
		const own = unitSpots.get(id);
		if (sel != null && dests.has(id) && !(own !== undefined && own === sel)) {
			sound.play('select', 0.6);
			playMove(dests.get(id)!);
		} else if (own !== undefined) {
			sel = own === sel && unitSpots.size > 1 ? null : own;
			sound.play('tick', 0.7);
			refresh();
		}
	};

	/** Say which banked throw the next move spends; the same one again lets it go. */
	const spend = (s: Steps | undefined) => {
		if (s === undefined || !myTurn() || state.phase !== 'move' || !state.bank.includes(s)) return;
		want = want === s ? null : s;
		sound.play('tick', 0.7);
		refresh();
	};
	const DIGITS = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'] as const;

	let menuT = 0;

	return {
		act(id, arg) {
			if (id === 'mode') {
				if (stage !== 'menu') return;
				sound.play('select');
				begin(arg === 'two' ? 'two' : 'solo');
			} else if (id === 'throw') throwNow();
			else if (id === 'spend') spend(Number(arg) as Steps);
			else if (id === 'view') {
				if (stage !== 'play') return;
				view.kind = view.kind === 'board' ? 'mat' : 'board';
				sound.play('tick', 0.6);
				frame();
				refreshHud();
			}
		},
		resize(w, h) {
			vw = Math.max(1, w);
			vh = Math.max(1, h);
			if (stage === 'play') frame(true);
			else if (stage === 'over') {
				const to = lastLook();
				shotFrom = shotTo = null;
				focus.copy(to.at);
				orbit.jump(focus, to.yaw, to.pitch, to.dist);
			}
		},
		update(dt, t) {
			const g = dt * rate;
			clock += g;
			runClock(g);
			sticks.update(g);
			table.update(dt);
			fx.update(dt);
			yard.tick(t);

			if (sayT > 0) {
				sayT -= g;
				if (sayT <= 0 && stage !== 'over') hush();
			}
			if (sayLabel) placeSay();
			me.update(g, STILL);
			speaking.talk = sayT > 0;
			soryu.update(g, speaking);

			/* ---- keys, the pointer and taps */
			if (stage === 'play') {
				if (input.pressed('a') && isHuman(state.turn)) throwNow();
				if (input.keyPressed('KeyB')) {
					view.kind = view.kind === 'board' ? 'mat' : 'board';
					frame();
					refreshHud();
				}
				// 1 to 5 name a banked throw by what it is worth
				for (let n = 0; n < 5; n++) if (input.keyPressed(DIGITS[n])) spend((n + 1) as Steps);
				if (myTurn() && pickable.size) {
					const ptr = input.pointer;
					table.hover(ptr.over && !ptr.touch && !ptr.down ? table.pick(input.ray(camera).ray, pickable) : null);
					for (const tap of input.taps) onTap(table.pick(input.ray(camera, tap.ndc).ray, pickable));
				} else table.hover(null);
			} else table.hover(null);

			/* ---- the camera */
			if (stage === 'menu') {
				// before the game: stand off to one side and drift, so the yard and the two at the mat are seen
				menuT += dt;
				const tall = vw < vh;
				// the chooser is docked at the foot: look low, so the mat sits above it
				focus.set(0, SURFACE + (tall ? -0.5 : short() ? -0.75 : 0.35), 0);
				orbit.yaw = 0.55 + Math.sin(menuT * 0.2) * 0.22;
				orbit.pitch = tall ? 0.34 : 0.3;
				orbit.dist = tall ? 9 : short() ? 5 : 6.2;
				orbit.update(dt, focus, null);
			} else if (shotTo && shotFrom) {
				shotT += dt;
				const k = Math.min(1, shotT / shotDur);
				const e = ease(k);
				orbit.yaw = shotFrom.yaw + (shotTo.yaw - shotFrom.yaw) * e;
				orbit.pitch = shotFrom.pitch + (shotTo.pitch - shotFrom.pitch) * e;
				orbit.dist = shotFrom.dist + (shotTo.dist - shotFrom.dist) * e;
				focus.lerpVectors(shotFrom.at, shotTo.at, e);
				orbit.update(dt, focus, null);
				if (k >= 1) shotFrom = shotTo = null;
			} else orbit.update(dt, focus, input);
			fx.shake(camera);
			sun.follow(focus);
		},
		debug: () => ({
			stage,
			mode,
			busy,
			turn: state.turn,
			phase: state.phase,
			bank: [...state.bank],
			throws: state.throws,
			pos: [[...state.pos[0]], [...state.pos[1]]],
			home: [homeCount(state, 0), homeCount(state, 1)],
			winner: state.winner,
			stats: state.stats,
			sel,
			want,
			lit: [...table.lit],
			pickable: [...pickable],
			units: [...unitSpots.keys()],
			dests: [...dests.keys()],
			sticks: sticks.faces,
			view: { ...view, yaw: orbit.yaw, pitch: orbit.pitch, dist: orbit.dist },
			timers: timers.length,
			tweens: tweens.length,
			/** For a check: where a place is on the screen, in canvas pixels, so a tap can be aimed at it. */
			screen: (id: number) => {
				table.place(id, world, 0.02).project(camera);
				return { x: ((world.x + 1) / 2) * vw, y: ((1 - world.y) / 2) * vh };
			},
			/** For a check: tap a place as a finger would. */
			tap: (id: number) => onTap(pickable.has(id) ? id : null),
			/** For a check: the move Soryu would make in the place of whoever is to move. */
			hint: () => (state.phase === 'move' ? choose(state) : null)
		}),
		dispose() {
			timers = [];
			tweens = [];
			hush();
			for (const c of counts.values()) {
				c.label.remove();
				c.anchor.removeFromParent();
			}
			counts.clear();
			sayAt.removeFromParent();
			me.dispose();
			soryu.dispose();
			for (const x of own) x.dispose();
			sticks.dispose();
			counters.dispose();
			table.dispose();
			mat.dispose();
			board.removeFromParent();
			yard.dispose();
			fx.dispose();
			sun.dispose();
		}
	};
}

/* ------------------------------------------------------------------ Soryu's cap */

/**
 * The jougwan of a Goguryeo lord: a black peaked cap with two long pheasant feathers standing from
 * its sides. Made for the head socket of a plain figure (the head's top is at about 0.23).
 */
function featherCap(keep: <T extends { dispose(): void }>(x: T) => T): THREE.Group {
	const g = new THREE.Group();
	const black = keep(new THREE.MeshStandardMaterial({ color: '#15131a', roughness: 0.62 }));
	const profile = [
		[0.094, 0.168],
		[0.09, 0.2],
		[0.074, 0.25],
		[0.05, 0.3],
		[0.026, 0.335],
		[0.001, 0.348]
	].map(([r, y]) => new THREE.Vector2(r, y));
	const cap = new THREE.Mesh(keep(new THREE.LatheGeometry(profile, 22)), black);
	cap.scale.set(1, 1, 1.12);
	cap.position.z = -0.008;
	cap.rotation.x = -0.1;
	cap.castShadow = true;
	const band = new THREE.Mesh(keep(new THREE.TorusGeometry(0.093, 0.008, 6, 26).rotateX(Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ color: '#7a2a1c', roughness: 0.6 })));
	band.scale.set(1, 1, 1.12);
	band.position.set(0, 0.174, -0.008);
	band.rotation.x = -0.1;
	g.add(cap, band);

	// a pheasant's tail feather: brown, barred dark, a pale quill up the middle
	const map = keep(
		painted(64, (c, s) => {
			c.clearRect(0, 0, s, s);
			c.beginPath();
			c.moveTo(s * 0.5, s);
			c.bezierCurveTo(s * 0.98, s * 0.8, s * 0.86, s * 0.25, s * 0.5, 0);
			c.bezierCurveTo(s * 0.14, s * 0.25, s * 0.02, s * 0.8, s * 0.5, s);
			c.closePath();
			c.fillStyle = '#9a6a34';
			c.fill();
			c.save();
			c.clip();
			c.strokeStyle = '#3a2412';
			c.lineWidth = 3.2;
			for (let y = 4; y < s; y += 7.5) {
				c.beginPath();
				c.moveTo(0, y + 5);
				c.lineTo(s * 0.5, y);
				c.lineTo(s, y + 5);
				c.stroke();
			}
			c.restore();
			c.strokeStyle = '#e8d6a8';
			c.lineWidth = 2;
			c.beginPath();
			c.moveTo(s * 0.5, s);
			c.lineTo(s * 0.5, 2);
			c.stroke();
		})
	);
	const quill = keep(new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }));
	const blade = keep(new THREE.PlaneGeometry(0.05, 0.46, 1, 6).translate(0, 0.23, 0));
	// a feather bows back a little under its own length
	const pos = blade.attributes.position;
	for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.5 * pos.getY(i) * pos.getY(i));
	blade.computeVertexNormals();
	for (const s of [-1, 1]) {
		const f = new THREE.Mesh(blade, quill);
		f.position.set(s * 0.07, 0.215, -0.012);
		f.rotation.set(-0.16, s * -0.5, s * -0.36);
		f.castShadow = true;
		g.add(f);
	}
	return g;
}
