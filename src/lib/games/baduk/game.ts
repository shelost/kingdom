import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudAction, type Text } from '../core/types';
import { fitShot, makeOrbit, type Shot } from '../core/camera';
import { daylight, rng } from '../world/kit';
import { makeFx } from '../world/fx';
import { makeActor } from '../cast/actor';
import { STANCES, type Pose } from '../cast/moves';
import type { Label } from '../core/labels';
import { makeTable } from '../world/tabletop';
import { STONE_R, SURFACE, half, makeBoard, pointXZ } from './board';
import { makeRoom } from './room';
import { LINES, type LineKey } from './lines';
import { BLACK, EMPTY, Go, KOMI, PASS, WHITE, type Stone, type Verdict } from './rules';
import { Mind, decide, passWins, type Choice } from './search';

/**
 * Baduk in Chang'an, 648: Kim Chunchu, envoy of Silla, plays Black against the emperor Li Shimin
 * across a low table in a corner of the Tang court. The rules are in `rules.ts`, the emperor's
 * reading in `search.ts`, the picking of a point in the shared `world/tabletop.ts`; this file is the
 * room, the two men, the order things happen in, and the camera.
 *
 * Everything that takes time runs off the frame clock, never a timeout, so a paused game stays
 * paused and a check can step it by hand. The emperor thinks a few milliseconds of each frame.
 */

const N = 9;
/** How far each man sits from the middle of the board. */
const SEAT = 0.5;

type Stage = 'menu' | 'play' | 'count' | 'over';
/** Whose move it is and what is happening: yours to make, yours in the air, his thinking, his in the air, or a question. */
type Phase = 'you' | 'yours' | 'think' | 'his' | 'pass?' | 'resign?';
type ViewKind = 'table' | 'board';

type Strength = { id: string; label: Text; note: Text; playouts: number; seconds: number };
const STRENGTHS: Strength[] = [
	{ id: 'ease', label: L('At his ease', '느긋하게'), note: L('He hardly thinks and plays fast. Good for learning the game.', '거의 생각하지 않고 빨리 둡니다. 바둑을 익히기에 좋습니다.'), playouts: 400, seconds: 1.5 },
	{ id: 'earnest', label: L('In earnest', '진지하게'), note: L('He reads a few thousand games ahead before every move.', '한 수마다 몇천 판을 앞서 읽어 봅니다.'), playouts: 2500, seconds: 4 },
	{ id: 'war', label: L('As if at war', '전쟁처럼'), note: L('He takes his time, and then he takes your corners.', '오래 생각하고, 그다음엔 귀를 가져갑니다.'), playouts: 10000, seconds: 9 }
];

const ME = L('Kim Chunchu', '김춘추');
const HIM = L('Li Shimin', '이세민');

/** Seated, looking down at the board. */
const WATCH: Pose = { ...STANCES.sit, headX: 0.3, pitch: 0.12 };
/** Seated upright, to speak. */
const UP: Pose = { ...STANCES.sit, headX: 0.1, pitch: 0.04 };
/** A hand at the chin over a hard move. */
const THINK: Pose = { ...STANCES.sit, wx: -1.2, wz: 0.3, we: 2.4, wt: 1.0, headX: 0.16, pitch: 0.1 };
/** Arms folded into the sleeves while the other man thinks. */
const FOLDED: Pose = { ...STANCES.sit, wx: -0.55, wz: 0.12, we: 1.9, wt: 1.3, ox: -0.55, oz: 0.12, oe: 1.9, ot: 1.3, headX: 0.12, pitch: 0.04 };
/** The emperor's open hands: a game won, or one lost with grace. */
const OPEN: Pose = { ...STANCES.sit, wx: -0.75, wz: 0.8, we: 0.55, ox: -0.75, oz: 0.8, oe: 0.55, headX: -0.08, pitch: -0.05 };
/** Chunchu's bow from where he sits, hands together. */
const BOW: Pose = { ...STANCES.sit, pitch: 0.48, headX: 0.38, wx: -0.75, we: 1.65, wt: 1.0, ox: -0.75, oe: 1.65, ot: 1.0 };

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (k: number) => k * k * (3 - 2 * k);
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

const WHY: Record<Exclude<Verdict, 'ok'>, Text> = {
	occupied: L('A stone is already there', '이미 돌이 있습니다'),
	ko: L('Ko: you may not take back at once. Play elsewhere first.', '패입니다. 바로 되따낼 수 없으니 다른 곳에 먼저 두세요.'),
	suicide: L('A stone there would have no liberty', '그곳에 두면 돌이 숨을 쉴 곳이 없습니다'),
	over: L('The game is over', '대국이 끝났습니다')
};

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, sound, hud } = ctx;
	const p = ctx.params;
	const rand = p.seed ? rng(Number(p.seed) || 1) : Math.random;
	/** A check may run the clock faster (`?speed=6`). */
	const rate = Math.max(0.25, Math.min(12, Number(p.speed) || 1));
	/** `?auto=1` lets a quick search play your side (`&pilot=3000` games a move makes it strong enough to win); `?auto=random` plays at random (and loses). */
	const auto = p.auto === 'random' ? 'random' : p.auto ? 'search' : null;
	const pilotGames = Math.max(50, Math.min(20000, Number(p.pilot) || 300));
	let vw = ctx.view().w;
	let vh = ctx.view().h;
	const coarse = () => ctx.view().coarse;

	/* ---------------------------------------------------------- the place */

	// warm afternoon light from the lattice windows on the emperor's right
	const sun = daylight(ctx, 'golden', {
		shadow: 2.2,
		tweak: { el: 50, az: -62, sun: '#ffe1b0', sunI: 2.1, hemiSky: '#ffe8cc', hemiGround: '#5d3a26', hemiI: 0.95, env: 0.55, exposure: 1.02, top: '#3b2619', horizon: '#8a5b37', below: '#2a1a12' }
	});
	const fx = makeFx(scene);
	const room = makeRoom({ lamps: ctx.quality() !== 'low' });
	scene.add(room.group);
	const board = makeBoard(N);
	scene.add(board.group);

	const go = new Go(N);
	const spots = Array.from(go.points, (id) => {
		const [x, z] = pointXZ(N, go.x(id), go.y(id));
		return { id, x, z };
	});
	const table = makeTable(spots, { y: SURFACE + 0.001, reach: 0.029, size: STONE_R * 1.02, hover: '#fff4d8', chosen: '#e2452f' });
	scene.add(table.group);

	/* ---------------------------------------------------------- the two men */

	const me = makeActor('chunchu', { weapon: 'none' });
	// a little to the left of the board's middle, turned in to it, so the eye goes over his right shoulder
	me.root.position.set(-0.22, 0.004, SEAT);
	me.root.rotation.y = Math.PI - 0.2;
	me.stance(WATCH);
	const him = makeActor('taizong', { weapon: 'hip' });
	him.root.position.set(0, 0.004, -SEAT);
	him.stance(WATCH);
	scene.add(me.root, him.root);
	const STILL = {};
	const speaking = { talk: false };

	/** Where his words hang: over his head. */
	const sayAt = new THREE.Object3D();
	scene.add(sayAt);

	/* ---------------------------------------------------------- the frame clock */

	type Timer = { t: number; fn: () => void };
	let timers: Timer[] = [];
	const due: Timer[] = [];
	const after = (seconds: number, fn: () => void) => {
		timers.push({ t: seconds, fn });
	};
	const runClock = (g: number) => {
		if (!timers.length) return;
		due.length = 0;
		for (const t of timers) {
			t.t -= g;
			if (t.t <= 0) due.push(t);
		}
		if (due.length) {
			timers = timers.filter((t) => t.t > 0);
			for (const t of due) t.fn();
		}
	};

	/* ---------------------------------------------------------- the game */

	let stage: Stage = 'menu';
	let phase: Phase = 'you';
	let strength = STRENGTHS[1];
	const mind = new Mind(N, rand);
	/** A second, quicker mind for `?auto=1`. */
	const pilot = auto === 'search' ? new Mind(N, rand, { edges: 60_000 }) : null;
	let clock = 0;
	let lastLine = -99;
	const lineTurn: Partial<Record<LineKey, number>> = {};
	let armed: number | null = null;
	let hovered: number | null = null;
	let lastChoice: Choice | null = null;

	const stones = new Uint8Array(N * N);
	const owner = new Uint8Array(go.cells.length);
	const ownerPts = new Uint8Array(N * N);
	const showStones = () => {
		for (let k = 0; k < go.points.length; k++) stones[k] = go.cells[go.points[k]];
		board.show(stones, N);
		const l = go.last;
		board.mark(l >= 0 ? go.x(l) : 0, l >= 0 ? go.y(l) : 0, l >= 0 && go.cells[l] !== EMPTY);
	};
	/** The area as it stands, laid on the board; `upto` points in reading order. */
	const showArea = (upto = Infinity) => {
		go.area(owner);
		for (let k = 0; k < go.points.length; k++) {
			const c = go.points[k];
			ownerPts[k] = go.cells[c] === EMPTY ? owner[c] : 0;
		}
		board.tint(ownerPts, upto);
	};

	/* ---------------------------------------------------------- he speaks */

	let sayLabel: Label | null = null;
	let sayT = 0;
	/** The slip's height in pixels, measured once when it first stands on the page. */
	let sayTall = 0;
	const v = new THREE.Vector3();
	const safeTop = () => (vh < 480 ? 56 : 96);
	const safeFoot = () => (vh < 480 ? 58 : coarse() ? 104 : 86);
	/**
	 * Hang the words over his head as the camera now stands, slid inward near an edge so none of the
	 * slip is cut off. When his head is near the top of the frame there is no room over it: then the
	 * slip goes beside his face on a wide screen and under his chin on a tall one, never across the
	 * face. (The slip hangs from its anchor: the anchor is its lower middle.) False when he is behind the camera.
	 */
	const placeSay = () => {
		v.set(0, 1.2, -SEAT).project(camera);
		if (v.z >= 1) return false;
		const halfW = Math.min(140, vw / 2 - 6);
		if (sayLabel && !sayTall) sayTall = sayLabel.el.offsetHeight;
		const tall = sayTall || 64;
		let x = ((v.x + 1) / 2) * vw;
		let y = ((1 - v.y) / 2) * vh;
		if (y - tall < safeTop()) {
			v.set(0, 0.92, -SEAT).project(camera);
			const fx = ((v.x + 1) / 2) * vw;
			const fy = ((1 - v.y) / 2) * vh;
			if (Math.max(fx, vw - fx) - 64 >= 2 * halfW + 8) {
				x = fx < vw / 2 ? fx + 64 + halfW : fx - 64 - halfW;
				y = fy + tall / 2;
			} else {
				v.set(0, 0.8, -SEAT).project(camera);
				x = ((v.x + 1) / 2) * vw;
				y = ((1 - v.y) / 2) * vh + tall;
			}
		}
		x = Math.max(halfW, Math.min(vw - halfW, x));
		y = Math.max(safeTop() + tall, Math.min(vh - safeFoot() - 8, y));
		v.x = (x / vw) * 2 - 1;
		v.y = 1 - (2 * y) / vh;
		sayAt.position.copy(v.unproject(camera));
		return true;
	};
	const hush = () => {
		sayLabel?.remove();
		sayLabel = null;
		sayT = 0;
		sayTall = 0;
	};
	const say = (key: LineKey, force = false, seconds = 4.6) => {
		// few words: never two close together unless the moment is the end of the game
		if (!force && clock - lastLine < 14) return null;
		const set = LINES[key];
		const turn = lineTurn[key] ?? 0;
		lineTurn[key] = turn + 1;
		const line = set[turn % set.length];
		lastLine = clock;
		hush();
		if (placeSay()) {
			sayLabel = ctx.labels.add(sayAt, ctx.t(line.en, line.ko), { kind: 'say' });
			sayLabel.el.style.wordBreak = 'keep-all';
		} else hud.toast(L(`${HIM.en}: ${line.en}`, `${HIM.ko}: ${line.ko}`), seconds * 1000);
		sayT = seconds;
		return line;
	};

	/* ---------------------------------------------------------- the camera */

	const orbit = makeOrbit(camera, { yaw: 0.3, pitch: 0.7, dist: 1.6, min: 0.3, max: 4.2, low: 0.12, high: 1.54, lift: 0, lag: 0.12 });
	const focus = new THREE.Vector3(0, SURFACE, 0);
	const view: { kind: ViewKind } = { kind: 'table' };
	const centre = new THREE.Vector3(0, SURFACE, 0);
	const mustSee: THREE.Vector3[] = [];
	for (let i = 0; i < 12; i++) mustSee.push(new THREE.Vector3());
	const wide = () => vw / vh >= 1.15;
	const short = () => vh < 480;

	const fit = (yaw: number, pitch: number, n: number, top = safeTop()): Shot =>
		fitShot(mustSee, { fov: camera.fov, w: vw, h: vh, yaw, pitch, around: centre, top, foot: safeFoot(), side: 8, min: 0.3, max: 6, n });

	/**
	 * `table`: from over Chunchu's right shoulder, the board and the emperor across it, with room
	 * over his head for what he says; steeper on a tall screen so the board takes the width.
	 * `board`: straight down, the near side at the foot of the screen.
	 */
	const shotFor = (kind: ViewKind): Shot => {
		const H = half(N) + 0.004;
		let n = 0;
		for (const [sx, sz] of [
			[-1, -1],
			[1, -1],
			[-1, 1],
			[1, 1]
		])
			mustSee[n++].set(sx * H, SURFACE, sz * H);
		// straight down the board sits in the middle, clear of the title and the tools in the corners
		if (kind === 'board') return fit(0, 1.54, n, wide() ? 24 : safeTop());
		// his face across the board; the slip of what he says is kept inside the frame wherever his head falls
		// on a wide screen the title and the tools keep to the corners, so his face may come up near the top edge
		if (wide() && short()) {
			mustSee[n++].set(0, 0.86, -SEAT);
			return fit(0.28, 1.04, n, 30);
		}
		if (wide()) {
			mustSee[n++].set(0, 0.9, -SEAT);
			return fit(0.28, 1.06, n, 40);
		}
		mustSee[n++].set(0, 0.96, -SEAT);
		return fit(0.2, 1.02, n);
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
	const frame = (snap = false, seconds = 0.7) => {
		const to = shotFor(view.kind);
		if (snap) {
			shotFrom = shotTo = null;
			focus.copy(to.at);
			orbit.jump(focus, to.yaw, to.pitch, to.dist);
			return;
		}
		glide(to, seconds);
	};
	/** The last look: both men and the board, the room behind; the result card takes the middle of the screen. */
	const lastLook = (): Shot => ({ yaw: wide() ? 0.8 : 0.42, pitch: 0.3, dist: wide() ? 2.5 : 2.7, at: new THREE.Vector3(0, wide() ? 0.95 : 1.2, -0.1) });

	/* ---------------------------------------------------------- the HUD */

	const taken = () => L(`Taken ${go.taken[BLACK]} : ${go.taken[WHITE]}`, `잡은 돌 ${go.taken[BLACK]} : ${go.taken[WHITE]}`);
	const refreshHud = () => {
		if (stage === 'menu') return;
		let title: Text;
		let sub: Text = taken();
		let prompt: { key?: string; text: Text } | null = null;
		const actions: HudAction[] = [];
		const viewAction: HudAction = { id: 'view', label: view.kind === 'board' ? L('Table', '상 보기') : L('Board', '판 보기'), key: coarse() ? undefined : 'B' };
		if (stage === 'count') {
			title = L('The count', '계가');
			sub = L('Every stone on the board, and the ground each side holds', '판 위의 돌과 각자 둘러싼 집을 셉니다');
		} else if (stage === 'over') {
			title = L('The game is over', '대국이 끝났습니다');
		} else if (phase === 'pass?') {
			const c = go.count();
			title = L('Pass?', '한 수 쉬겠습니까?');
			sub = L(`If he passes too: Black ${c.black}, White ${c.white} + ${KOMI}`, `황제도 쉬면 계가: 흑 ${c.black}, 백 ${c.white} + ${KOMI}`);
			prompt = { text: L('Dead stones count as alive: take them off before you pass', '죽은 돌도 산 돌로 셉니다. 따낸 뒤에 쉬세요') };
			actions.push({ id: 'pass', arg: 'yes', label: L('Pass', '쉬기'), on: true }, { id: 'pass', arg: 'no', label: L('Play on', '계속 두기') });
		} else if (phase === 'resign?') {
			title = L('Resign the game?', '돌을 던지겠습니까?');
			actions.push({ id: 'resign', arg: 'yes', label: L('Resign', '기권'), on: true }, { id: 'resign', arg: 'no', label: L('Play on', '계속 두기') });
		} else if (phase === 'you' || phase === 'yours') {
			title = go.passes === 1 ? L('He passed: your move', '황제가 쉬었습니다. 내 차례') : L('Your move', '내 차례');
			if (phase === 'you') {
				if (armed != null && coarse()) prompt = { text: L('Tap the stone again to set it', '한 번 더 누르면 돌을 놓습니다') };
				actions.push({ id: 'pass', label: L('Pass', '쉬기') }, { id: 'resign', label: L('Resign', '기권') }, viewAction);
			} else actions.push(viewAction);
		} else {
			title = phase === 'think' ? L('The emperor is thinking', '황제가 생각합니다') : L('The emperor plays', '황제가 둡니다');
			actions.push(viewAction);
		}
		hud.set({ title, sub, prompt, actions, bars: [], lines: [] });
	};

	/* ---------------------------------------------------------- a stone set down */

	type Flight = { colour: Stone; cell: number; t: number; from: THREE.Vector3; actor: typeof me; done: () => void; landed: boolean };
	let flight: Flight | null = null;
	const fist = new THREE.Vector3();
	const dest = new THREE.Vector3();

	/** The hand reaches, takes a stone from the bowl, and sets it on the point; then the rules see the move. */
	const setDown = (colour: Stone, cell: number, done: () => void) => {
		const actor = colour === BLACK ? me : him;
		actor.stance(WATCH);
		actor.play('place', { speed: 1 });
		flight = { colour, cell, t: 0, from: new THREE.Vector3(), actor, done, landed: false };
		sound.play('tick', 0.25);
	};
	/** In hand until the arm is out, then a short arc to the point and the click of stone on wood. */
	const flyStep = (g: number) => {
		if (!flight) return;
		const f = flight;
		f.t += g;
		const mesh = board.flier(f.t >= 0.1 ? f.colour : 0);
		if (!mesh) return;
		const HOLD = 0.3;
		const FLY = 0.17;
		if (f.t < HOLD) {
			f.actor.fist(fist);
			mesh.position.copy(fist);
			f.from.copy(fist);
			return;
		}
		const k = Math.min(1, (f.t - HOLD) / FLY);
		const [x, z] = pointXZ(N, go.x(f.cell), go.y(f.cell));
		dest.set(x, SURFACE + 0.0052, z);
		mesh.position.lerpVectors(f.from, dest, ease(k));
		mesh.position.y += Math.sin(k * Math.PI) * 0.03;
		if (k >= 1 && !f.landed) {
			f.landed = true;
			board.flier(0);
			flight = null;
			f.done();
		}
	};

	/** The move is on the board: show it, take what it took, and say something if it was worth saying. */
	const landed = (mover: Stone) => {
		const tookN = go.tookCount;
		if (tookN) {
			const pts: [number, number][] = [];
			for (let i = 0; i < tookN; i++) pts.push([go.x(go.took[i]), go.y(go.took[i])]);
			board.lift(pts, mover === BLACK ? WHITE : BLACK);
			for (let i = 0; i < Math.min(tookN, 4); i++) after(0.05 + i * 0.06, () => sound.play('stone', 0.35));
		}
		sound.play('stone', 0.9);
		sound.play('wood', 0.25);
		showStones();
		if (tookN && mover === WHITE) {
			say('heTakes', tookN >= 3);
			him.stance(UP);
			after(1.2, () => him.stance(WATCH));
		} else if (tookN && mover === BLACK) {
			if (tookN >= 4) {
				say('bigTake', true);
				him.stance(UP);
			} else if (say('youTake')) him.stance(UP);
		}
	};

	/* ---------------------------------------------------------- your move */

	const yours = (cell: number) => {
		if (stage !== 'play' || phase !== 'you') return;
		const why = go.check(cell);
		if (why !== 'ok') {
			if (why !== 'occupied') {
				hud.toast(WHY[why], 2400);
				sound.play('bad', 0.4);
			}
			return;
		}
		armed = null;
		table.choose(null);
		board.ghost(0, 0, 0);
		phase = 'yours';
		refreshHud();
		setDown(BLACK, cell, () => {
			go.play(cell);
			landed(BLACK);
			next();
		});
	};

	const onTap = (cell: number | null) => {
		if (stage !== 'play' || phase !== 'you') return;
		if (cell == null || go.cells[cell] !== EMPTY) {
			if (armed != null) {
				armed = null;
				table.choose(null);
				board.ghost(0, 0, 0);
				refreshHud();
			}
			return;
		}
		// on a phone the first tap shows the stone and the second sets it: a slip of the thumb must not lose a game
		if (coarse() && armed !== cell) {
			const why = go.check(cell);
			if (why !== 'ok') {
				hud.toast(WHY[why], 2400);
				return;
			}
			armed = cell;
			table.choose(cell);
			board.ghost(go.x(cell), go.y(cell), BLACK, true);
			sound.play('tick', 0.5);
			refreshHud();
			return;
		}
		yours(cell);
	};

	/* ---------------------------------------------------------- his move */

	let thinkT = 0;
	/** Real seconds spent thinking: a slow phone stops at the strength's limit whatever he has read. */
	let thinkReal = 0;
	let minThink = 0.8;
	let lingered = false;
	let lingerT = 0;

	const hisTurn = () => {
		phase = 'think';
		thinkT = 0;
		thinkReal = 0;
		lingered = false;
		lingerT = 0;
		minThink = 0.7 + rand() * 0.6;
		lastChoice = null;
		him.stance(WATCH);
		me.stance(FOLDED);
		refreshHud();
		if (passWins(go)) return;
		mind.begin(go);
	};

	const hisPlay = (c: Choice) => {
		lastChoice = c;
		him.stance(WATCH);
		if (c.move === PASS) {
			go.play(PASS);
			showStones();
			hud.banner(L('The emperor passes', '황제가 쉽니다'), 1500);
			sound.play('tick', 0.6);
			him.stance(UP);
			say('hePasses', true);
			after(1.0, () => him.stance(WATCH));
			next();
			return;
		}
		phase = 'his';
		refreshHud();
		setDown(WHITE, c.move, () => {
			go.play(c.move);
			landed(WHITE);
			next();
		});
	};

	/** Each frame of his turn: read for a few milliseconds, then decide when he has read enough and sat long enough. */
	const thinkStep = (dt: number, g: number) => {
		thinkT += g;
		thinkReal += dt;
		if (passWins(go)) {
			if (thinkT >= minThink) hisPlay({ move: PASS, why: 'wins', rate: 1, hard: false });
			return;
		}
		const budget = ctx.quality() === 'low' ? 3 : ctx.quality() === 'high' ? 6 : 5;
		const cap = lingered ? Math.round(strength.playouts * 1.5) : strength.playouts;
		const full = mind.run(budget, cap) || thinkReal >= strength.seconds;
		if (lingered) {
			lingerT -= g;
			if (lingerT > 0) return;
			hisPlay(decide(go, mind));
			return;
		}
		if (!full || thinkT < minThink) return;
		const c = decide(go, mind);
		// a close choice in a close game: he puts a hand to his chin and reads on a while
		if (c.hard && c.move !== PASS) {
			lingered = true;
			lingerT = 1.0 + rand() * 0.6;
			him.stance(THINK);
			return;
		}
		hisPlay(c);
	};

	/* ---------------------------------------------------------- whose move next, and the end */

	const next = () => {
		if (go.over) {
			count();
			return;
		}
		if (go.turn === WHITE) {
			after(0.25, hisTurn);
			return;
		}
		phase = 'you';
		me.stance(WATCH);
		him.stance(FOLDED);
		refreshHud();
		if (auto) after(0.3, autoMove);
	};

	/** `?auto`: your side plays itself, through the same taps a player makes. */
	const autoMove = () => {
		if (stage !== 'play' || phase !== 'you') return;
		if (auto === 'random') {
			const options = Array.from(go.points).filter((c) => go.cells[c] === EMPTY && !go.isEye(c, BLACK) && go.check(c) === 'ok');
			if (!options.length) {
				act('pass', 'yes');
				return;
			}
			yours(options[Math.floor(rand() * options.length)]);
			return;
		}
		if (!pilot) return;
		pilot.begin(go);
		pilot.run(1500, pilotGames);
		const c = decide(go, pilot);
		if (c.move === PASS) act('pass', 'yes');
		else yours(c.move);
	};

	let result: { won: boolean; margin: number; black: number; white: number } | null = null;
	let sweep = -1;

	/** Two passes: lay each side's area on the board, point by point, then the result. */
	const count = () => {
		stage = 'count';
		phase = 'you';
		armed = null;
		table.choose(null);
		board.ghost(0, 0, 0);
		hush();
		const c = go.count();
		result = { won: c.winner === BLACK, margin: Math.abs(c.margin), black: c.black, white: c.white };
		view.kind = 'board';
		glide({ ...shotFor('board'), pitch: 1.2 }, 1.0);
		sweep = 0;
		refreshHud();
		me.stance(UP);
		him.stance(UP);
	};

	const sweepStep = (g: number) => {
		if (sweep < 0 || !result) return;
		const before = Math.floor(sweep);
		sweep += g * 70;
		const now = Math.min(N * N, Math.floor(sweep));
		if (now !== before && now % 9 === 0) sound.play('tick', 0.3);
		showArea(now);
		if (sweep < N * N) return;
		sweep = -1;
		const r = result;
		sound.play('bell', 0.7);
		hud.banner(L(`Black ${r.black} · White ${r.white} + ${KOMI}`, `흑 ${r.black} · 백 ${r.white} + ${KOMI}`), 2600);
		after(1.5, () => finish(r.won ? 'youWin' : 'heWins'));
	};

	const finish = (how: 'youWin' | 'heWins' | 'youResign') => {
		stage = 'over';
		phase = 'you';
		refreshHud();
		const won = how === 'youWin';
		him.stance(OPEN);
		me.stance(won ? BOW : UP);
		// shorter than the wait for the result card, so a line shown as a toast is gone before the card comes
		const line = say(how, true, 2.2);
		v.set(0, 0.95, won ? SEAT : -SEAT);
		fx.petals(v, 30, won ? '#ffe2a8' : '#f6c6b0');
		glide(lastLook(), 2.2);
		sound.play(won ? 'win' : 'lose', 0.7);
		const r = result;
		after(2.4, () => {
			hush();
			const margin = r ? fmt(r.margin) : '';
			ctx.end({
				won,
				title:
					how === 'youResign'
						? L('You resigned', '돌을 던졌습니다')
						: won
							? L(`You win by ${margin}`, `${margin}집 승리`)
							: L(`The emperor wins by ${margin}`, `황제의 ${margin}집 승리`),
				text: line ? L(`${HIM.en}: “${line.en}”`, `${HIM.ko}: “${line.ko}”`) : undefined,
				score: r
					? L(`Black ${r.black} : White ${r.white} + ${KOMI} · ${go.moves} moves`, `흑 ${r.black} : 백 ${r.white} + ${KOMI} · ${go.moves}수`)
					: L(`${go.moves} moves · taken ${go.taken[BLACK]} : ${go.taken[WHITE]}`, `${go.moves}수 · 잡은 돌 ${go.taken[BLACK]} : ${go.taken[WHITE]}`)
			});
		});
	};

	/* ---------------------------------------------------------- begin */

	const begin = (s: Strength) => {
		strength = s;
		stage = 'play';
		hud.set({ menu: null });
		showStones();
		// a phone held sideways has no height to spare for him and the board at once: it plays from above, his face a button away
		view.kind = short() ? 'board' : 'table';
		frame(false, 1.0);
		sound.music('taizong');
		after(0.6, () => {
			him.stance(UP);
			say('open', true, 5.5);
			after(2.0, () => {
				if (phase === 'you') him.stance(FOLDED);
			});
		});
		next();
	};

	const askStrength = () => {
		hud.set({
			title: L('Chang’an, 648', '장안, 648년'),
			sub: L('The emperor’s board', '황제의 바둑판'),
			bars: [],
			actions: [],
			menu: {
				id: 'strength',
				dock: 'bottom',
				title: L('How long will the emperor think?', '황제가 얼마나 오래 생각할까요?'),
				options: STRENGTHS.map((s) => ({ id: s.id, label: s.label, note: s.note, tint: s.id === 'ease' ? '#c9a24a' : s.id === 'earnest' ? '#b5301d' : '#3a3f8f' }))
			}
		});
	};

	showStones();
	frame(true);
	const named = STRENGTHS.find((s) => s.id === p.strength);
	if (named) {
		begin(named);
		frame(true);
	} else askStrength();

	let menuT = 0;

	const act = (id: string, arg?: unknown) => {
		if (id === 'strength') {
			if (stage !== 'menu') return;
			const s = STRENGTHS.find((x) => x.id === arg);
			if (!s) return;
			sound.play('select');
			begin(s);
		} else if (id === 'view') {
			if (stage !== 'play') return;
			view.kind = view.kind === 'board' ? 'table' : 'board';
			sound.play('tick', 0.6);
			frame();
			refreshHud();
		} else if (id === 'pass') {
			if (stage !== 'play') return;
			if (arg === 'yes' && (phase === 'pass?' || (phase === 'you' && auto))) {
				board.tint(null);
				armed = null;
				table.choose(null);
				board.ghost(0, 0, 0);
				go.play(PASS);
				showStones();
				sound.play('tick', 0.6);
				hud.toast(L('You pass', '한 수 쉽니다'), 1400);
				next();
			} else if (arg === 'no' && phase === 'pass?') {
				board.tint(null);
				phase = 'you';
				refreshHud();
			} else if (arg === undefined && phase === 'you') {
				// first show what the count would be, and ask
				phase = 'pass?';
				armed = null;
				table.choose(null);
				board.ghost(0, 0, 0);
				showArea();
				sound.play('tick', 0.5);
				refreshHud();
			}
		} else if (id === 'resign') {
			if (stage !== 'play') return;
			if (arg === 'yes' && phase === 'resign?') {
				result = null;
				finish('youResign');
			} else if (arg === 'no' && phase === 'resign?') {
				phase = 'you';
				refreshHud();
			} else if (arg === undefined && phase === 'you') {
				phase = 'resign?';
				armed = null;
				table.choose(null);
				board.ghost(0, 0, 0);
				sound.play('tick', 0.5);
				refreshHud();
			}
		}
	};

	const world = new THREE.Vector3();

	return {
		act,
		resize(w, h) {
			const was = short();
			vw = Math.max(1, w);
			vh = Math.max(1, h);
			if (stage === 'play' && short() && !was && view.kind === 'table') {
				view.kind = 'board';
				refreshHud();
			}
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
			flyStep(g);
			sweepStep(g);
			if (stage === 'play' && phase === 'think') thinkStep(dt, g);
			board.update(g);
			table.update(dt);
			fx.update(dt);
			room.tick(t);

			if (sayT > 0) {
				sayT -= g;
				if (sayT <= 0 && stage !== 'over') hush();
			}
			if (sayLabel) placeSay();
			me.update(g, STILL);
			speaking.talk = sayT > 0;
			him.update(g, speaking);

			/* ---- keys, the pointer and taps */
			if (stage === 'play') {
				if (input.keyPressed('KeyB')) act('view');
				if (phase === 'you' && !auto) {
					const ptr = input.pointer;
					const over = ptr.over && !ptr.touch && !ptr.down ? table.pick(input.ray(camera).ray) : null;
					const legal = over != null && go.check(over) === 'ok' ? over : null;
					if (!coarse() && legal !== hovered) {
						hovered = legal;
						table.hover(legal);
						if (legal != null) board.ghost(go.x(legal), go.y(legal), BLACK);
						else if (armed == null) board.ghost(0, 0, 0);
					}
					for (const tap of input.taps) onTap(table.pick(input.ray(camera, tap.ndc).ray));
				} else if (hovered != null) {
					hovered = null;
					table.hover(null);
				}
			} else if (hovered != null) {
				hovered = null;
				table.hover(null);
			}

			/* ---- the camera */
			if (stage === 'menu') {
				// before the game: drift round the two men and the board, the room behind
				menuT += dt;
				focus.set(0, wide() ? 0.55 : 0.1, -0.2);
				orbit.yaw = 0.7 + Math.sin(menuT * 0.18) * 0.25;
				orbit.pitch = 0.32;
				orbit.dist = wide() ? 3.0 : 4.4;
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
			} else orbit.update(dt, focus, stage === 'play' ? input : null);
			fx.shake(camera);
			sun.follow(centre);
		},
		debug: () => ({
			stage,
			phase,
			strength: strength.id,
			turn: go.turn,
			moves: go.moves,
			passes: go.passes,
			over: go.over,
			ko: go.ko,
			last: go.last,
			taken: [go.taken[BLACK], go.taken[WHITE]],
			board: go.toString(),
			count: go.count(),
			result,
			playouts: mind.playouts,
			thinkT,
			choice: lastChoice,
			armed,
			view: { ...view, yaw: orbit.yaw, pitch: orbit.pitch, dist: orbit.dist },
			timers: timers.length,
			flight: !!flight,
			/** For a check: where the point at column x, row y is on the screen, in canvas pixels. */
			screen: (x: number, y: number) => {
				table.place(go.at(x, y), world, 0.01).project(camera);
				return { x: ((world.x + 1) / 2) * vw, y: ((1 - world.y) / 2) * vh };
			},
			/** For a check: tap the point at column x, row y, as a finger or the mouse would. */
			tap: (x: number, y: number) => onTap(go.at(x, y)),
			/** For a check: the board as text. */
			text: () => go.toString()
		}),
		dispose() {
			timers = [];
			flight = null;
			hush();
			sayAt.removeFromParent();
			me.dispose();
			him.dispose();
			table.dispose();
			board.dispose();
			room.dispose();
			fx.dispose();
			sun.dispose();
		}
	};
}
