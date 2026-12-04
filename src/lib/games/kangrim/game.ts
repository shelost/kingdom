import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudOption, type Text } from '../core/types';
import { makeFx } from '../world/fx';
import type { RoadStop } from '$lib/kangrimRoad';
import { parseLevel, type LevelFile } from './level';
import { STEP, floorBelow } from './physics';
import { HEARTS, advance, makeSim, progress, sectionNow, stepSim, travelTo, type Input, type SimEvent } from './sim';
import { makeSideCamera } from '../world/sideon';
import { buildScenery } from './scene';
import { buildThings } from './things';
import { makePilot } from './pilot';
import { LEVELS, ROAD_ORDER } from './levels';

/**
 * Kangrim's Journey: his road west, seventeen levels played side-on, one after another. The rules are in `sim.ts` and the
 * movement in `physics.ts`, neither with a line of three.js; this file reads the player's hands,
 * steps the rules, and has `scene.ts` and `things.ts` draw what they say. A level is a file in
 * `levels/`: the road's next land is one more of those.
 */


const RED = '#e3261c';
const GOLD = '#ffd66b';

/** Metres of level across the screen: wide screens see far ahead, and no screen is so short a hook is off its top. */
/** Metres of road across the screen: enough to read what is coming, and never less than ten metres of height on a wide, low phone. */
const span = (aspect: number) => Math.max(14, Math.min(21, 8 + 7.5 * aspect), 10 * aspect);
/** How far past the ends of the level the view may go: the land runs on there, and he is not left under a thumb at the start. */
const PAST = 14;

/** The people or power that held each stop about 300 BC (the road of the dead after the seventh is the shamans' own), and its icon. */
const NATION: Record<string, { en: string; ko: string; icon: string }> = {
	samhan: { en: 'Jin state', ko: '진국', icon: 'cottage' },
	huaxia: { en: 'State of Yan', ko: '연나라', icon: 'fort' },
	bukjeok: { en: 'Donghu and Xiongnu', ko: '동호·흉노', icon: 'grass' },
	tobun: { en: 'Qiang highlanders', ko: '강족', icon: 'terrain' },
	chunchuk: { en: 'Maurya Empire', ko: '마우리아 제국', icon: 'temple_hindu' },
	pasa: { en: 'Seleucid Persia', ko: '셀레우코스 페르시아', icon: 'local_fire_department' },
	bulim: { en: 'Greek Italy', ko: '이탈리아의 그리스 도시', icon: 'sailing' },
	passes: { en: 'Road of the Dead', ko: '저승길', icon: 'ac_unit' },
	rivers: { en: 'Road of the Dead', ko: '저승길', icon: 'water' },
	threefold: { en: 'Road of the Dead', ko: '저승길', icon: 'alt_route' },
	mujang: { en: 'Western Heaven', ko: '서천', icon: 'spa' },
	ocean: { en: 'Edge of the world', ko: '세상의 끝', icon: 'tsunami' },
	seventy: { en: 'Road of the Dead', ko: '저승길', icon: 'route' },
	flowers: { en: 'Western Heaven', ko: '서천', icon: 'local_florist' },
	pond: { en: 'Land of the Dead', ko: '저승', icon: 'pool' },
	tree: { en: 'Land of the Dead', ko: '저승', icon: 'park' },
	gate: { en: "Yumla's court", ko: '염라국', icon: 'door_front' }
};

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, sound, hud } = ctx;
	const fx = makeFx(scene);
	// he goes on from the stop he last stood at; `?level=` names one, and the furthest he has reached opens the road behind him
	const saved = ctx.save.get<string>('stop', 'samhan');
	let furthest = Math.max(0, ROAD_ORDER.indexOf(ctx.save.get<string>('furthest', 'samhan')));
	let file: LevelFile = LEVELS[ctx.params.level] ?? LEVELS[saved] ?? LEVELS.samhan;
	let level = parseLevel(file);
	let heading = file.heading;
	let sim = makeSim(level);
	let scenery = buildScenery(ctx, level);
	let things = buildThings(ctx, level, sim, fx, scenery.waterY);
	const camFor = () => makeSideCamera(camera, () => ctx.view().aspect, { fov: 36, span, lead: 0.15, eye: 0.2, near: 0.72, far: 4.6, bounds: { x0: -PAST, x1: level.w + PAST, y0: -5, y1: level.h + 8 } });
	let cam = camFor();
	const reach = () => {
		const i = ROAD_ORDER.indexOf(file.stop);
		if (i > furthest) {
			furthest = i;
			ctx.save.set('furthest', file.stop);
		}
		ctx.save.set('stop', file.stop);
	};
	reach();
	// for a look at one stretch while building: `?at=120` sets him down there
	if (ctx.params.at && Number.isFinite(Number(ctx.params.at))) {
		const x = Math.max(1, Math.min(level.w - 1, Number(ctx.params.at)));
		const y = floorBelow(sim.world, x, level.h);
		if (y > -Infinity) {
			sim.body.x = sim.lastX = x;
			sim.body.y = sim.lastY = y;
		}
	}
	cam.jump(sim.body, heading);
	/** Set the next land down round him: the old one is taken away whole, hearts and rice cakes are his again. */
	const load = (id: string) => {
		things.dispose();
		scenery.dispose();
		file = LEVELS[id] ?? LEVELS.samhan;
		level = parseLevel(file);
		heading = file.heading;
		sim = makeSim(level);
		scenery = buildScenery(ctx, level);
		things = buildThings(ctx, level, sim, fx, scenery.waterY);
		cam = camFor();
		cam.jump(sim.body, heading);
		reach();
		shown = '';
		prompted = '';
		strode = 0;
		hud.banner(file.name, 2400);
	};
	const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
	const thumbs = () => coarse || ctx.view().touch;
	const pilot = ctx.params.pilot ? makePilot() : null;

	const pad: Input = { x: 0, jump: false, jumpHeld: false, down: false, cord: false, give: false };
	const v = new THREE.Vector3();
	const dir = new THREE.Vector3();
	let menu = false;
	let over = false;
	let strode = 0;
	let clock = 0;
	const told = { jump: false, ghost: false, raft: false, hook: false, stones: false, cakes: false };

	/* ------------------------------------------------------------ the road, and going back along it */

	let road: RoadStop[] | null = null;
	void import('$lib/kangrimRoad').then((m) => (road = m.KANGRIM_ROAD)).catch(() => (road = null));
	const sectionName = (i: number): Text => file.sections[Math.max(0, Math.min(file.sections.length - 1, i))].name;

	const openRoad = () => {
		if (over || sim.phase !== 'play') return;
		menu = true;
		// the first choice only shuts the road: the shell's menu has no way out by touch, and Esc is not on a phone
		const nat = (id: string): Text => L(NATION[id]?.en ?? '', NATION[id]?.ko ?? '');
		const options: HudOption[] = [{ id: 'stay', label: L('Walk on', '계속 걷는다'), tint: '#8fa3b5', icon: 'directions_walk' }];
		// every land can be played from the road, in any order
		(road ?? []).forEach((s, i) => {
			if (!LEVELS[s.id]) return;
			const here = s.id === file.stop;
			options.push({ id: here ? 'start' : `stop:${s.id}`, label: L(`${i + 1} · ${s.en}`, `${i + 1} · ${s.ko}`), note: nat(s.id), tint: here ? RED : undefined, icon: NATION[s.id]?.icon });
		});
		level.checkpoints.forEach((c, i) => {
			if (!sim.reached[i]) return;
			const name = sectionName(c.section);
			options.push({ id: `cairn:${i}`, label: L(`Cairn · ${name.en}`, `돌무더기 · ${name.ko}`), tint: '#d9a441', icon: 'flag' });
		});
		hud.set({
			prompt: null,
			menu: {
				id: 'road',
				title: L('The road west', '서쪽으로 가는 길'),
				text: L('Seventeen stops from the Three Hans to the Yunchu Gate. Play any of them.', '삼한에서 연추문까지 열일곱 곳. 어디든 골라 걷는다.'),
				options,
				cancel: true
			}
		});
		sound.play('select');
	};
	const closeRoad = () => {
		menu = false;
		hud.set({ menu: null });
	};

	/* ------------------------------------------------------------ the HUD */

	let shown = '';
	let prompted = '';
	const hearts = (n: number) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, HEARTS - n));
	const refresh = () => {
		const sec = sectionNow(sim);
		const sig = `${sim.hearts}|${sim.cakes}|${sim.coins}|${sec}`;
		if (sig !== shown) {
			shown = sig;
			hud.set({
				title: file.name,
				sub: sectionName(sec),
				lines: [
					{ label: L('Hearts', '목숨'), value: hearts(sim.hearts) },
					{ label: L('Rice cakes', '시루떡'), value: '●'.repeat(sim.cakes) + '○'.repeat(Math.max(0, 3 - sim.cakes)) },
					{ label: L('Road money', '노잣돈'), value: `${sim.coins} / ${level.coins.length}` }
				]
			});
		}
		let key = '';
		if (!menu && !over && sim.phase === 'play') {
			if (sim.body.rope) key = 'leap';
			else if (sim.nearKeeper >= 0 && sim.cakes > 0) key = 'give';
			else if (sim.nearHook >= 0) key = 'hook';
		}
		if (key !== prompted) {
			prompted = key;
			const t = thumbs();
			hud.set({
				prompt:
					key === 'give'
						? { key: t ? ctx.t('Give', '주기') : 'E', text: L('Give a rice cake', '시루떡을 건넨다') }
						: key === 'hook'
							? { key: t ? ctx.t('Cord', '줄') : 'J', text: L('Catch the ring', '고리에 줄을 건다') }
							: key === 'leap'
								? { key: t ? ctx.t('Jump', '뛰기') : 'Space', text: L('Leap off', '줄을 놓고 뛴다') }
								: null
			});
		}
	};
	if (!coarse) hud.set({ actions: [{ id: 'road', label: L('Road', '길'), key: 'M' }] });
	hud.banner(file.name, 2400);
	sound.music('kangrim');

	/* ------------------------------------------------------------ what the rules say happened */

	const near = (e: SimEvent, reach = 16) => Math.abs(e.x - sim.body.x) < reach;
	const hear = (e: SimEvent) => {
		things.on(e, sim);
		v.set(e.x, e.y, 0.2);
		switch (e.kind) {
			case 'jump':
				sound.play('jump', 0.7);
				fx.dust(v, 4);
				break;
			case 'leap':
				sound.play('jump', 0.8);
				sound.play('swing', 0.5);
				break;
			case 'land':
				if (e.n > 7) {
					sound.play('land', Math.min(1, e.n / 20));
					fx.dust(v, e.n > 13 ? 10 : 5);
				} else sound.play('step', 0.5);
				break;
			case 'coin':
				sound.play('coin', 0.7);
				fx.sparks(v, 5, GOLD);
				break;
			case 'cord':
			case 'loose':
				sound.play('swing', 0.7);
				break;
			case 'hook':
				sound.play('block', 0.6);
				fx.sparks(v, 6, GOLD);
				break;
			case 'bind':
				sound.play('bell', 0.8);
				fx.sparks(v, 10, RED);
				break;
			case 'hurt':
				sound.play('hit');
				fx.ink(v, dir.set(0, 0.6, 0), 14);
				fx.jolt(0.45);
				break;
			case 'splash':
				sound.play('splash');
				if (scenery.waterY != null) v.y = scenery.waterY;
				fx.ring(v, 1.9, '#e9f7fa');
				fx.ink(v, dir.set(0, 1.4, 0), 18, '#cfeaf2');
				fx.jolt(0.3);
				break;
			case 'pit':
				sound.play('bad');
				break;
			case 'respawn':
				cam.jump(sim.body, heading);
				fx.motes(v, 12, '#f1ede2');
				break;
			case 'cairn':
				sound.play('good');
				fx.motes(v.set(e.x, e.y + 0.6, -0.6), 16, GOLD);
				hud.toast(L('The cairn will remember him. He comes back to it if he falls.', '돌무더기가 그를 기억한다. 쓰러지면 여기로 돌아온다.'), 3200);
				break;
			case 'give':
				sound.play('select');
				break;
			case 'open':
				sound.play('wood');
				sound.play('good', 0.7);
				fx.dust(v, 10);
				break;
			case 'lift':
				sound.play('bell', 0.6);
				fx.motes(v, 12, '#ffffff');
				break;
			case 'warn':
				if (near(e)) sound.play('tick', 0.5);
				fx.ink(v.set(e.x, Math.min(e.y, cam.view.top - 0.3), 0), dir.set(0, -0.2, 0), 7, '#8f8a7e');
				break;
			case 'crack':
				if (near(e)) sound.play('stone', 0.8);
				fx.dust(v, 9, '#b9b3a4');
				fx.sparks(v, 4, '#e2dccb');
				if (near(e, 5)) fx.jolt(0.18);
				break;
			case 'win':
				sound.play('gong', 0.7);
				fx.petals(v.set(e.x, e.y + 1.4, 0.4), 26);
				fx.petals(v.set(e.x - heading * 1.5, e.y + 2.2, -0.6), 18, '#f7efe0');
				break;
		}
	};

	/** A word to the player the first time each thing on the road comes near. */
	const teach = () => {
		const b = sim.body;
		const ahead = (x: number, reach: number) => (x - b.x) * heading > -1 && (x - b.x) * heading < reach;
		if (!told.jump && (clock > 5 || Math.abs(b.x - level.start.x) > 5)) {
			told.jump = true;
			hud.toast(L('Hold the jump longer to leap higher.', '뛰기를 길게 누를수록 높이 뜁니다.'), 3600);
		}
		if (!told.ghost && sim.ghosts.some((g) => g.state === 'drift' && ahead(g.x, 10) && Math.abs(g.y - b.y) < 5)) {
			told.ghost = true;
			hud.toast(L('A road ghost, far from its grave. Bind it with the cord before it touches him.', '제 무덤을 잃은 객귀다. 닿기 전에 붉은 줄로 묶어라.'), 4200);
		}
		if (!told.raft && sim.rafts.some((r) => ahead(r.spot.x, 13))) {
			told.raft = true;
			hud.toast(L('The ferry raft crosses on its rope. Wait for it, then ride.', '뗏목은 줄을 따라 오간다. 기다렸다가 올라타라.'), 4200);
		}
		if (!told.hook && level.hooks.some((k) => ahead(k.x, 10))) {
			told.hook = true;
			hud.toast(L('Leap toward the ring and throw the cord. Swing, then leap off.', '고리 쪽으로 뛰어 줄을 던져라. 흔들려 가다 뛰어내린다.'), 4600);
		}
		if (!told.stones && sim.droppers.some((d) => ahead(d.x, 12) && Math.abs(d.y - b.y) < 14)) {
			told.stones = true;
			hud.toast(L('Stones come down on the pass. Watch for their shadows.', '고개에는 돌이 떨어진다. 그림자를 보라.'), 4200);
		}
	};

	const finish = (won: boolean) => {
		over = true;
		hud.set({ prompt: null, actions: [] });
		const secs = Math.round(clock);
		const time = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
		const score = L(`Road money ${sim.coins}/${level.coins.length} · ghosts bound ${sim.bound} · ${time}`, `노잣돈 ${sim.coins}/${level.coins.length} · 묶은 객귀 ${sim.bound} · ${time}`);
		if (won) {
			const best = ctx.save.get<{ coins: number; secs: number } | null>('best', null);
			if (!best || sim.coins > best.coins || (sim.coins === best.coins && secs < best.secs)) ctx.save.set('best', { coins: sim.coins, secs });
			ctx.end({
				won: true,
				title: file.ending.title,
				text: file.ending.text,
				score
			});
		} else {
			ctx.end({
				won: false,
				title: L('The road ends here', '길이 여기서 끊겼다'),
				text: L('His hearts are spent. The errand still stands: set out again.', '목숨이 다했다. 받은 명은 그대로다. 다시 길을 나서라.'),
				score
			});
		}
	};

	return {
		update(dt, t) {
			/* ---- his hands */
			if (!over && !menu && (input.keyPressed('KeyM') || input.pressed('d'))) openRoad();
			if (!menu && !over) {
				if (pilot) {
					// the pilot presses by the fixed step, so what it planned is what happens
					sim.acc = Math.min(sim.acc + dt, STEP * 8);
					while (sim.acc >= STEP) {
						sim.acc -= STEP;
						stepSim(sim, pilot.next(sim));
					}
				} else {
					const j = input.keyPressed('KeyJ');
					const mx = input.move.x;
					pad.x = Math.abs(mx) < 0.22 ? 0 : Math.max(-1, Math.min(1, mx * 1.3));
					pad.down = input.move.y < -0.6;
					pad.jump = input.keyPressed('Space') || input.keyPressed('KeyW') || input.keyPressed('ArrowUp') || (input.pressed('a') && !j);
					pad.jumpHeld = input.key('Space') || input.key('KeyW') || input.key('ArrowUp') || (input.held('a') && !input.key('KeyJ'));
					pad.cord = input.pressed('b') || j;
					pad.give = input.pressed('c');
					advance(sim, pad, dt);
				}
				if (sim.phase === 'play') clock += dt;
			}
			for (let i = 0; i < sim.events.length; i++) hear(sim.events[i]);
			sim.events.length = 0;

			/* ---- footfalls */
			const b = sim.body;
			if (b.grounded && sim.phase !== 'fallen' && !menu) {
				strode += Math.abs(b.vx) * dt;
				if (strode > 2.1) {
					strode = 0;
					sound.play('step', 0.35);
				}
			}

			/* ---- the picture */
			things.update(dt, t, sim, cam.view);
			// a ring to swing from hangs high: lift the look as he comes up to one, and while he hangs from it
			let rise = b.rope ? 1.2 : 0;
			for (let i = 0; i < level.hooks.length && !rise; i++) {
				const h = level.hooks[i];
				const ahead = (h.x - b.x) * file.heading;
				if (ahead > -2 && ahead < 15 && h.y > b.y && h.y < b.y + 12) rise = 1.8;
			}
			if (sim.phase !== 'fallen' && !sim.sunk) cam.update(dt, things.at, { face: b.face, lean: Math.min(1, Math.abs(b.vx) / sim.tune.run), grounded: b.grounded, zoom: menu ? 1 : input.zoom, rise });
			else cam.update(dt, things.at, { face: 0, grounded: true, zoom: input.zoom });
			fx.update(dt);
			fx.shake(camera);
			scenery.tick(t, dt);
			scenery.sun.follow(v.set(things.at.x, things.at.y, -6));

			if (!over) {
				if (sim.phase === 'play' && !menu) teach();
				refresh();
				if (sim.phase === 'won' && sim.phaseT > 1.7) {
					// on to the next land; only the gate of the dead ends the journey
					const next = ROAD_ORDER[ROAD_ORDER.indexOf(file.stop) + 1];
					if (next && LEVELS[next]) {
						hud.toast(file.ending.text, 4200);
						load(next);
					} else finish(true);
				}
				else if (sim.phase === 'lost' && sim.phaseT > 2.1) finish(false);
			}
		},
		act(id, arg) {
			if (id !== 'road') return;
			if (arg === undefined) {
				if (menu) closeRoad();
				else openRoad();
				return;
			}
			if (typeof arg === 'string') {
				if (arg === 'start') travelTo(sim, -1);
				else if (arg.startsWith('cairn:')) travelTo(sim, Number(arg.slice(6)));
				else if (arg.startsWith('stop:') && LEVELS[arg.slice(5)]) load(arg.slice(5));
				sound.play('select');
			}
			closeRoad();
		},
		debug() {
			const b = sim.body;
			return {
				level: file.id,
				furthest: ROAD_ORDER[furthest],
				phase: sim.phase,
				over,
				menu,
				t: +sim.t.toFixed(2),
				x: +b.x.toFixed(2),
				y: +b.y.toFixed(2),
				vx: +b.vx.toFixed(2),
				vy: +b.vy.toFixed(2),
				face: b.face,
				grounded: b.grounded,
				roped: !!b.rope,
				hearts: sim.hearts,
				cakes: sim.cakes,
				coins: sim.coins,
				coinsInAll: level.coins.length,
				bound: sim.bound,
				checkpoint: sim.checkpoint,
				reached: sim.reached.slice(),
				keepers: sim.keepers.map((k) => k.state),
				section: file.sections[sectionNow(sim)].id,
				progress: +progress(sim).toFixed(3),
				nearKeeper: sim.nearKeeper,
				nearHook: sim.nearHook,
				ghosts: sim.ghosts.filter((g) => g.state === 'drift').length,
				stones: sim.stones.length,
				droppers: sim.droppers.map((d) => [d.x, +d.clock.toFixed(2)]),
				ghostsAt: sim.ghosts.map((g) => (g.state === 'drift' ? +g.x.toFixed(2) : null)),
				rafts: sim.rafts.map((r) => +sim.world.platforms[r.platform].x.toFixed(2)),
				lifts: sim.lifts.map((l) => l.state),
				zoom: +cam.zoom.toFixed(2),
				span: +cam.span.toFixed(1),
				gate: level.gate,
				width: level.w
			};
		},
		dispose() {
			hud.set({ menu: null, prompt: null, actions: [] });
			things.dispose();
			fx.dispose();
			scenery.dispose();
		}
	};
}
