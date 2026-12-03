import * as THREE from 'three';
import { makeActor, type Actor } from '../cast/actor';
import type { Label } from '../core/labels';
import type { Pad as InputPad } from '../core/input';
import { L, type GameContext, type GameHandle, type Text } from '../core/types';
import { makeFx } from '../world/fx';
import { makeSideCamera } from '../world/sideon';
import { botPad, makeBot, type Bot } from './bot';
import { makeFigures, type Figures } from './figures';
import { ROSTER, SPECS, type FighterId } from './fighters';
import { makePlates, type Plates } from './hud';
import { buildWall } from './scene';
import { BLAST, RETURNS } from './stage';
import { HALF, IDLE, LAUNCH, LIVES, STEP, TALL, makeBout, stepBout, type Bout, type Ev, type Pad } from './rules';

/**
 * Samhan Brawl · 삼한 난투. Choose a fighter, choose who stands against you, and throw each other
 * off the top of a fortress wall: the more a fighter has been hit, the further the next blow sends
 * him, and a fighter thrown past the edge of the screen loses one of three lives.
 *
 * The rules (`rules.ts`) run at a fixed 120 steps a second and know nothing of three.js; this file
 * reads the pads into them, draws between their steps, and turns what they report into ink, sparks,
 * sound and the camera's framing.
 *
 * For checks: `?who=yushin&vs=gyebek` skips the choosing, `&level=easy|normal|hard`, `&p2=1` for
 * two at one keyboard, `&auto=1` puts the computer on both sides, `&seed=` and `&lives=` as wanted.
 */

type Level = 'easy' | 'normal' | 'hard';
const SKILL: Record<Level, number> = { easy: 0.25, normal: 0.6, hard: 0.95 };
const LINE_X = [-6.6, -2.2, 2.2, 6.6];
/** Metres across the screen that the camera's zoom of 1 stands for. */
const UNIT = 20;

const isFighter = (s: string | undefined): s is FighterId => !!s && (ROSTER as readonly string[]).includes(s);
const nameOf = (id: FighterId): Text => L(SPECS[id].en, SPECS[id].ko);
/** A Korean name with its particle: 이 or 가, 을 or 를, by whether its last syllable ends on a consonant. */
const josa = (word: string, closed: string, open: string): string => {
	const c = word.charCodeAt(word.length - 1) - 0xac00;
	return word + (c >= 0 && c < 11172 && c % 28 !== 0 ? closed : open);
};

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, sound, hud } = ctx;
	const params = ctx.params;
	const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

	const wall = buildWall(ctx);
	const fx = makeFx(scene);
	const cam = makeSideCamera(camera, () => ctx.view().aspect, {
		fov: 30,
		span: () => UNIT,
		lead: 0,
		eye: 0,
		bounds: { x0: BLAST.left + 0.5, x1: BLAST.right - 0.5, y0: -9.2, y1: BLAST.top }
	});

	// a ring that opens toward the camera where a blow throws a man, or where he leaves the screen
	const ringGeo = new THREE.RingGeometry(0.82, 1, 48);
	const rings = [0, 1, 2, 3].map(() => {
		const mat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
		const mesh = new THREE.Mesh(ringGeo, mat);
		mesh.visible = false;
		mesh.renderOrder = 6;
		scene.add(mesh);
		return { mesh, mat, t: 0, life: 0.35, size: 2.4 };
	});
	let ringNext = 0;
	const burst = (x: number, y: number, color: string, size: number, life = 0.35) => {
		const r = rings[ringNext++ % rings.length];
		r.mesh.position.set(x, y, 0.4);
		r.mat.color.set(color);
		r.t = 0;
		r.life = life;
		r.size = size;
		r.mesh.visible = true;
	};

	const v = new THREE.Vector3();
	const dir = new THREE.Vector3();
	const at = (x: number, y: number, z = 0) => v.set(x, y, z);

	/* ---------------------------------------------------------------- the choosing */

	let phase: 'pick' | 'bout' | 'end' = 'pick';
	let who: FighterId | null = isFighter(params.who) ? params.who : null;
	let vs: FighterId | null = isFighter(params.vs) ? params.vs : null;
	let level: Level = (['easy', 'normal', 'hard'] as const).find((l) => l === params.level) ?? 'normal';
	const auto = params.auto === '1';
	let twoPlayers = params.p2 === '1' && !auto;
	const seed = Number(params.seed) || Math.floor(Math.random() * 1e6);
	const lives = Math.max(1, Math.min(9, Number(params.lives) || LIVES));

	// the four stand in a line on the wall while you choose
	let line: { id: FighterId; actor: Actor; label: Label }[] = ROSTER.map((id, i) => {
		const actor = makeActor(id);
		actor.root.position.set(LINE_X[i], 0, 0);
		actor.root.rotation.y = (i < 2 ? 1 : -1) * 0.35;
		actor.stance('ready');
		scene.add(actor.root);
		const label = ctx.labels.add(actor.root, ctx.t(SPECS[id].en, SPECS[id].ko), { lift: actor.height + 0.3, color: SPECS[id].tint, kind: 'name' });
		return { id, actor, label };
	});
	const clearLine = () => {
		for (const s of line) {
			s.label.remove();
			s.actor.dispose();
		}
		line = [];
	};
	const hail = (id: FighterId) => {
		for (const s of line) if (s.id === id) s.actor.play('cheer', { speed: 1.4 });
	};

	const pickSelf = () => {
		hud.set({
			title: L('Samhan Brawl', '삼한 난투'),
			sub: L('Choose who you are', '누가 될지 고르세요'),
			menu: {
				id: 'who',
				dock: 'bottom',
				title: L('Choose your fighter', '싸울 사람을 고르세요'),
				options: ROSTER.map((id) => ({ id, label: nameOf(id), note: SPECS[id].note, tint: SPECS[id].tint }))
			}
		});
	};
	const pickFoe = () => {
		hud.set({
			sub: L('Choose who stands against you', '맞설 사람을 고르세요'),
			menu: {
				id: 'vs',
				dock: 'bottom',
				title: L('Choose your opponent', '상대를 고르세요'),
				options: [
					...ROSTER.filter((id) => id !== who).map((id) => ({ id, label: nameOf(id), note: SPECS[id].note, tint: SPECS[id].tint })),
					{ id: 'any', label: L('Whoever steps up', '아무나'), note: L('Drawn by lot', '제비뽑기'), tint: '#8a8f98' }
				]
			}
		});
	};
	const pickLevel = () => {
		hud.set({
			sub: L('How hard a bout?', '어느 정도로 겨룰까요?'),
			menu: {
				id: 'level',
				dock: 'bottom',
				title: L('Who throws for them?', '상대는 누가 맡을까요?'),
				options: [
					{ id: 'easy', label: L('Sparring', '연습'), note: L('The computer, slow to answer', '느리게 받는 컴퓨터'), tint: '#7fbf8a' },
					{ id: 'normal', label: L('A fair bout', '맞수'), note: L('The computer, guarding now and then', '가끔 막는 컴퓨터'), tint: '#e3b23c' },
					{ id: 'hard', label: L('For the kingdom', '결전'), note: L('The computer, quick and sure', '빠르고 정확한 컴퓨터'), tint: '#d9534a' },
					{ id: 'p2', label: L('A second player', '두 사람이서'), note: L('One keyboard: W A S D with F G H R, arrows with , . / M', '한 자판: W A S D와 F G H R, 방향키와 , . / M'), tint: '#8fa8ff' }
				].filter((o) => !coarse || o.id !== 'p2')
			}
		});
	};

	/* ---------------------------------------------------------------- the bout */

	let bout: Bout | null = null;
	let figures: Figures | null = null;
	let plates: Plates | null = null;
	const bots: [Bot | null, Bot | null] = [null, null];
	let acc = 0;
	let endT = 0;
	let ended = false;
	let userZoom = 1;
	let camX = 0;
	let camY = 1.6;
	let tags: [Text, Text] = [L('P1', '1P'), L('CPU', '컴퓨터')];
	let spoken = ctx.lang();

	const pads: [Pad, Pad] = [{ ...IDLE }, { ...IDLE }];
	const latch = [
		{ a: false, b: false, c: false },
		{ a: false, b: false, c: false }
	];

	const beginBout = () => {
		const me: FighterId = who ?? ROSTER[seed % 4];
		let foe: FighterId = vs ?? ROSTER[(seed + 1 + (seed % 3)) % 4];
		if (foe === me) foe = ROSTER[(ROSTER.indexOf(me) + 1) % 4];
		who = me;
		vs = foe;
		clearLine();
		bout = makeBout([me, foe], { lives });
		bots[0] = auto ? makeBot(0, seed, 0.75) : null;
		bots[1] = twoPlayers ? null : makeBot(1, seed + 1, auto ? 0.75 : SKILL[level]);
		const cpu = L('CPU', '컴퓨터');
		tags = [auto ? cpu : L('P1', '1P'), twoPlayers ? L('P2', '2P') : cpu];
		const tints: [string, string] = [SPECS[me].tint, SPECS[foe].tint];
		figures = makeFigures(scene, bout, tints, tags, ctx.labels, (x) => ctx.t(x.en, x.ko), () => ctx.lang());
		plates = makePlates(ctx, [nameOf(me), nameOf(foe)], tints, tags);
		phase = 'bout';
		acc = 0;
		camX = 0;
		camY = 1.6;
		hud.set({
			title: L('Samhan Brawl', '삼한 난투'),
			sub: L(`${SPECS[me].en} against ${SPECS[foe].en}`, `${SPECS[me].ko} 대 ${SPECS[foe].ko}`),
			menu: null,
			bars: [],
			lines: []
		});
		hud.banner(L('Ready', '준비'), 1100);
		sound.music(SPECS[me].motif);
	};

	if (auto || (who && vs)) beginBout();
	else pickSelf();

	/** One player's keys (or thumbs) into a pad. A press is kept until a step has taken it. */
	const read = (i: 0 | 1, p: InputPad) => {
		const pad = pads[i];
		pad.x = p.move.x;
		pad.y = p.move.y;
		pad.d = p.held('d');
		const l = latch[i];
		if (p.pressed('a')) l.a = true;
		if (p.pressed('b')) l.b = true;
		if (p.pressed('c')) l.c = true;
	};
	const take = (i: 0 | 1): Pad => {
		const pad = pads[i];
		const l = latch[i];
		pad.a = l.a;
		pad.b = l.b;
		pad.c = l.c;
		l.a = l.b = l.c = false;
		return pad;
	};

	const onEvent = (b: Bout, e: Ev) => {
		const figs = figures!;
		switch (e.k) {
			case 'go':
				hud.banner(L('Begin!', '시작!'), 700);
				sound.play('gong', 0.7);
				break;
			case 'jump': {
				const f = b.f[e.who];
				sound.play('jump', e.air ? 0.3 : 0.45);
				if (e.air) fx.dust(at(f.x, f.y), 5, '#d8c7b0');
				break;
			}
			case 'land': {
				const f = b.f[e.who];
				if (e.hard) {
					sound.play('land', 0.6);
					fx.dust(at(f.x, f.y), 9, '#cdb89c');
				} else sound.play('step', 0.25);
				break;
			}
			case 'swing': {
				const m = b.f[e.who].spec.moves[e.move];
				if (!m.shot) sound.play('swing', m.strong ? 0.75 : 0.4);
				break;
			}
			case 'rise':
				sound.play('jump', 0.8);
				break;
			case 'loose':
				sound.play(b.shots[e.shot].kind === 'arrow' ? 'arrow' : 'swing', 0.7);
				break;
			case 'catch':
				sound.play('clash', 0.3);
				break;
			case 'stick':
				fx.dust(at(e.x, e.y), 4, '#bfb3a0');
				sound.play('stone', 0.35);
				break;
			case 'hit': {
				plates?.hit(e.who);
				figs.list[e.who].actor.flash('#ffffff', 0.09);
				if (e.how === 'armour') {
					fx.sparks(at(e.x, e.y), 14, '#ffd27a');
					sound.play('clash', 0.8);
					break;
				}
				if (!e.shot && b.f[e.by].id !== 'jumong') fx.sparks(at(e.x, e.y), 5 + e.dmg, '#fff2c8');
				dir.set(e.dx, e.dy, 0);
				fx.ink(at(e.x, e.y), dir, 6 + Math.round(e.speed * 0.5));
				if (e.speed > LAUNCH) {
					burst(e.x, e.y, figs.list[e.by].tint, 1.6 + e.speed * 0.05);
					figs.launch(e.who);
					fx.jolt(Math.min(0.9, 0.2 + e.speed / 70));
					sound.play('heavy', Math.min(1, 0.5 + e.speed / 60));
				} else sound.play('hit', 0.45 + e.dmg * 0.02);
				break;
			}
			case 'block':
				fx.sparks(at(e.x, e.y), 9, '#ffe39a');
				sound.play('block', 0.6);
				figs.ward(e.who);
				break;
			case 'break': {
				const f = b.f[e.who];
				fx.motes(at(f.x, f.y + TALL + 0.2), 14, '#ffe39a');
				sound.play('bad', 0.7);
				break;
			}
			case 'bounce':
				fx.dust(at(e.x, e.y), 8, '#cdb89c');
				sound.play('land', 0.8);
				break;
			case 'ko': {
				// where he left the screen, brought inside it so the burst is seen
				const view = cam.view;
				const x = Math.max(view.left + 1.2, Math.min(view.right - 1.2, e.x));
				const y = Math.max(view.bottom + 1.2, Math.min(view.top - 1.2, e.y));
				dir.set(e.side === 'left' ? 1 : e.side === 'right' ? -1 : 0, e.side === 'bottom' ? 1 : e.side === 'top' ? -1 : 0, 0);
				fx.ink(at(x, y), dir, 34);
				fx.petals(at(x, y), 18, figs.list[e.who].tint);
				burst(x, y, figs.list[e.who].tint, 4.5, 0.55);
				fx.jolt(0.9);
				sound.play('drum', 1);
				sound.play('heavy', 0.9);
				if (e.lives > 0) hud.toast(L(`${SPECS[b.f[e.who].id].en} is off the wall: ${e.lives} left`, `${SPECS[b.f[e.who].id].ko}, 성벽 밖으로! 남은 목숨 ${e.lives}`), 1500);
				break;
			}
			case 'back': {
				const r = RETURNS[e.who];
				fx.motes(at(r.x, r.y + 1), 16, '#ffe9b0');
				sound.play('bell', 0.4);
				break;
			}
			case 'over': {
				figs.cheer(e.who);
				phase = 'end';
				endT = 0;
				const playerWon = !auto && !twoPlayers ? e.who === 0 : null;
				sound.play(playerWon === false ? 'lose' : 'win', 0.9);
				hud.banner(L(`${SPECS[b.f[e.who].id].en} holds the wall`, `${SPECS[b.f[e.who].id].ko}, 성벽을 지키다`), 2000);
				break;
			}
		}
	};

	const step = (b: Bout) => {
		const p0 = bots[0] ? botPad(bots[0], b) : take(0);
		const p1 = bots[1] ? botPad(bots[1], b) : take(1);
		stepBout(b, [p0, p1]);
		for (const e of b.events) onEvent(b, e);
		b.events.length = 0;
	};

	const finish = (b: Bout) => {
		if (ended) return;
		ended = true;
		plates?.show(false);
		const w = b.winner as 0 | 1;
		const win = b.f[w];
		const lose = b.f[1 - w];
		const playerWon = !auto && !twoPlayers ? w === 0 : null;
		const m = Math.floor(b.time / 60);
		const s = Math.floor(b.time % 60);
		const title =
			playerWon === true
				? L('You hold the wall', '성벽을 지켰습니다')
				: playerWon === false
					? L('Thrown from the wall', '성벽에서 떨어졌습니다')
					: L(`${SPECS[win.id].en} holds the wall`, `${SPECS[win.id].ko}, 성벽을 지키다`);
		const times = win.kos === 1 ? 'once' : win.kos === 2 ? 'twice' : `${win.kos} times`;
		ctx.end({
			won: playerWon,
			title,
			text: L(
				`${SPECS[win.id].en} threw ${SPECS[lose.id].en} from the wall ${times} and kept ${win.lives} of ${lives} ${lives === 1 ? 'life' : 'lives'}. Blows dealt: ${win.dealt}% against ${lose.dealt}%.`,
				`${josa(SPECS[win.id].ko, '이', '가')} ${josa(SPECS[lose.id].ko, '을', '를')} ${win.kos}번 성벽 밖으로 날리고, 목숨 ${lives}개 중 ${win.lives}개를 지켰습니다. 입힌 피해 ${win.dealt}% 대 ${lose.dealt}%.`
			),
			score: `${m}:${String(s).padStart(2, '0')}`
		});
	};

	/* ---------------------------------------------------------------- the camera */

	const frame = (dt: number) => {
		const a = ctx.view().aspect;
		let x0 = Infinity;
		let x1 = -Infinity;
		let y0 = Infinity;
		let y1 = -Infinity;
		if (bout) {
			for (const f of bout.f) {
				if (f.state === 'dead' || f.state === 'out') continue;
				x0 = Math.min(x0, f.x - HALF);
				x1 = Math.max(x1, f.x + HALF);
				y0 = Math.min(y0, f.y);
				y1 = Math.max(y1, f.y + TALL);
			}
		}
		let span: number;
		let cx: number;
		let cy: number;
		if (!bout) {
			// the line of four; on a tall screen the chooser covers the lower half, so the line stands high
			span = a >= 1 ? 17 : 15.5;
			cx = 0;
			cy = a >= 1 ? 1.8 : -5;
		} else {
			if (x0 === Infinity) {
				x0 = camX - 4;
				x1 = camX + 4;
				y0 = camY - 2;
				y1 = camY + 2;
			}
			const wide = x1 - x0 + 7;
			const tall = y1 - y0 + 4.6;
			span = Math.max(wide, tall * a, a >= 1 ? 13 : 9) * userZoom;
			span = Math.min(span, a >= 1 ? 54 : 30);
			cx = (x0 + x1) / 2;
			cy = (y0 + y1) / 2 + 0.7;
		}
		camX += (cx - camX) * Math.min(1, dt * 3.2);
		camY = cy;
		cam.zoom = span / UNIT;
		cam.update(dt, { x: camX, y: camY }, { grounded: true });
	};

	/* ---------------------------------------------------------------- the frame */

	return {
		act(id, arg) {
			if (phase !== 'pick') return;
			if (id === 'who') {
				who = isFighter(String(arg)) ? (arg as FighterId) : 'yushin';
				sound.play('select');
				sound.music(SPECS[who].motif);
				hail(who);
				pickFoe();
			} else if (id === 'vs') {
				const others = ROSTER.filter((x) => x !== who);
				vs = arg === 'any' ? others[Math.floor(Math.random() * others.length)] : isFighter(String(arg)) ? (arg as FighterId) : others[0];
				sound.play('select');
				hail(vs);
				pickLevel();
			} else if (id === 'level') {
				twoPlayers = arg === 'p2';
				if (!twoPlayers) level = (['easy', 'normal', 'hard'] as const).find((l) => l === arg) ?? 'normal';
				sound.play('select');
				beginBout();
			}
		},
		update(dt, t) {
			fx.update(dt);
			userZoom = Math.max(0.6, Math.min(1.8, userZoom * input.zoom));

			if (phase === 'pick') {
				if (ctx.lang() !== spoken) {
					spoken = ctx.lang();
					for (const s of line) s.label.set(ctx.t(SPECS[s.id].en, SPECS[s.id].ko));
				}
				for (const s of line) s.actor.update(dt, {});
			} else if (bout && figures) {
				if (twoPlayers) {
					read(0, input.player(1));
					read(1, input.player(2));
				} else read(0, input);
				acc += dt;
				let n = 0;
				while (acc >= STEP && n < 12) {
					step(bout);
					acc -= STEP;
					n++;
				}
				figures.update(bout, acc / STEP, dt, t);
				if (phase === 'end') {
					endT += dt;
					if (endT > 2.6) finish(bout);
				}
			}

			for (const r of rings) {
				if (!r.mesh.visible) continue;
				r.t += dt;
				const k = r.t / r.life;
				if (k >= 1) {
					r.mesh.visible = false;
					continue;
				}
				r.mesh.scale.setScalar(0.25 + r.size * (1 - (1 - k) * (1 - k)));
				r.mat.opacity = 0.9 * (1 - k);
			}

			frame(dt);
			fx.shake(camera);
			wall.tick(dt, t, camX);
			if (Math.random() < dt * 3) fx.motes(wall.fire, 1, '#ffb066');
			if (bout && plates) {
				const w = ctx.view();
				plates.update(bout, cam.view, w.w, w.h, dt);
			}
		},
		debug() {
			const b = bout;
			return {
				phase,
				mode: auto ? 'auto' : twoPlayers ? 'two players' : `computer (${level})`,
				who,
				vs,
				seed,
				bout: b
					? {
							phase: b.phase,
							time: Math.round(b.time * 100) / 100,
							steps: b.steps,
							winner: b.winner,
							fighters: b.f.map((f) => ({
								id: f.id,
								state: f.state,
								move: f.move,
								x: Math.round(f.x * 100) / 100,
								y: Math.round(f.y * 100) / 100,
								damage: f.damage,
								lives: f.lives,
								guard: Math.round(f.guard * 100) / 100,
								kos: f.kos
							})),
							shots: b.shots.filter((s) => s.live).map((s) => ({ kind: s.kind, by: s.by, x: Math.round(s.x * 10) / 10, y: Math.round(s.y * 10) / 10 }))
						}
					: null,
				camera: { span: Math.round(cam.span * 10) / 10, x: Math.round(camX * 10) / 10, zoom: Math.round(userZoom * 100) / 100 }
			};
		},
		dispose() {
			clearLine();
			figures?.dispose();
			plates?.dispose();
			for (const r of rings) {
				r.mesh.removeFromParent();
				r.mat.dispose();
			}
			ringGeo.dispose();
			fx.dispose();
			wall.dispose();
			bout = null;
			figures = null;
			plates = null;
		}
	};
}
