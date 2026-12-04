import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudOption, type Text } from '../core/types';
import { makeFx } from '../world/fx';
import { parseLevel, type LevelFile } from './level';
import { STEP, floorBelow } from './physics';
import { advance, foeInRange, makeSim, progress, sectionNow, stepSim, travelTo, type Grade, type Input, type SimEvent } from './sim';
import { makeSideCamera } from '../world/sideon';
import { buildScenery } from './scene';
import { buildThings } from './things';
import { makePilot } from './pilot';
import { LEVELS, ROAD_ORDER } from './levels';
import { CHAPTERS, PARTS } from './road';
import { makeWorldMap } from './worldmap';
import type { Minimap } from './minimap.svelte';

/**
 * Kangrim's Journey: his road west, seventeen stops played side-on, one after another: platform levels, a ride, a duel, and the Infinite Pond crossings. The rules are in `sim.ts` and the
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

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, sound, hud } = ctx;
	const fx = makeFx(scene);
	const ko = () => ctx.lang() === 'ko';
	// the game's own layers over the scene: the dive's shade, the corner map, the world map; each lets clicks through but what it draws
	const layer = () => {
		const d = document.createElement('div');
		d.style.cssText = 'position:absolute;inset:0;pointer-events:none';
		ctx.overlay.append(d);
		return d;
	};
	const shadeBox = layer();
	const miniBox = layer();
	const mapBox = layer();
	let gone = false;
	// he goes on from the stop he last stood at; `?level=` names one, and the furthest he has reached opens the road behind him
	const saved = ctx.save.get<string>('stop', 'samhan');
	let furthest = Math.max(0, ROAD_ORDER.indexOf(ctx.save.get<string>('furthest', 'samhan')));
	let file: LevelFile = LEVELS[ctx.params.level] ?? LEVELS[saved] ?? LEVELS.samhan;
	let level = parseLevel(file);
	let heading = file.heading;
	// easy or hard, kept from one visit to the next; `?grade=hard` for a look
	let grade: Grade = ctx.params.grade === 'hard' || ctx.params.grade === 'easy' ? ctx.params.grade : ctx.save.get<Grade>('grade', 'easy');
	let sim = makeSim(level, grade);
	let scenery = buildScenery(ctx, level);
	let things = buildThings(ctx, level, sim, fx, scenery.waterY);
	const camFor = () => makeSideCamera(camera, () => ctx.view().aspect, { fov: 36, span, lead: 0.15, eye: file.eye ?? 0.2, near: 0.72, far: 4.6, bounds: { x0: -PAST, x1: level.w + PAST, y0: -5, y1: level.h + 8 } });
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
		sim = makeSim(level, grade);
		scenery = buildScenery(ctx, level);
		things = buildThings(ctx, level, sim, fx, scenery.waterY);
		cam = camFor();
		cam.jump(sim.body, heading);
		reach();
		shown = '';
		prompted = '';
		strode = 0;
		for (const k of Object.keys(told) as (keyof typeof told)[]) told[k] = false;
		setup();
		hud.banner(file.name, 2400);
		armed();
	};
	/** A land that puts a weapon in his hand says so, and says what it is. */
	const armed = () => {
		const w = file.weapon;
		if (!w) return;
		const t = thumbs();
		const key = t ? ctx.t('Cord', '줄') : 'K';
		const say: Record<string, Text> = {
			dagger: L(`A slender bronze dagger of the Hans, the blade the peninsula made its own. ${key} to strike.`, `한의 세형동검, 반도가 제 것으로 만든 칼날. ${key}로 찌른다.`),
			crossbow: L(`A bronze-triggered crossbow of the Warring States: slow to draw, far to shoot. ${key} to loose a bolt.`, `전국시대의 청동 방아쇠 쇠뇌: 느리게 당기고, 멀리 쏜다. ${key}로 쏜다.`),
			bow: L(`A horn-backed bow of the steppe, shot from the saddle. ${key} to loose an arrow at a rider.`, `초원의 뿔활, 말 위에서 쏜다. ${key}로 달려오는 기수를 쏜다.`),
			sling: L(`A Greek sling with cast lead bullets, the slingers' weapon. ${key} to sling a shot in an arc.`, `납 탄환을 쓰는 그리스의 투석끈. ${key}로 포물선을 그려 던진다.`)
		};
		hud.toast(say[w], 5200);
	};
	/* ------------------------------------------------------------ the Infinite Pond: a crossing, nothing to do */

	type Dive = { t: number; ex: number; fy: number; from: number; to: number; shade: HTMLElement; text: HTMLElement; moved: boolean; splashed: boolean; surfaced: boolean };
	let dive: Dive | null = null;
	const clearShade = () => shadeBox.replaceChildren();
	const setup = () => {
		clearShade();
		dive = null;
		if (file.mode !== 'dive') return;
		// the water's span along the pond: he walks to its near edge, jumps in, and comes up on the far bank
		let lo = Infinity;
		let hi = -Infinity;
		for (let i = 0; i < level.wet.length; i++) if (level.wet[i]) {
			const x = i % level.w;
			lo = Math.min(lo, x);
			hi = Math.max(hi, x + 1);
		}
		const shade = document.createElement('div');
		shade.style.cssText = 'position:absolute;inset:0;background:radial-gradient(circle at 50% 55%,#0d1a22 0%,#04070a 70%);opacity:0;pointer-events:none;display:flex;align-items:center;justify-content:center;text-align:center;padding:2rem;';
		const text = document.createElement('div');
		text.style.cssText = 'color:#cfe6ee;font-size:1.05rem;line-height:1.7;max-width:26rem;opacity:0;transition:opacity .6s;text-shadow:0 0 18px #0af6;';
		text.innerHTML = `<div style="font-size:1.5rem;letter-spacing:.2em;margin-bottom:.6rem">${ctx.t('The Infinite Pond', '헹기못')}</div>${ctx.t('A pond with no bottom. He does not swim: he lets go, and comes up where the road goes on.', '바닥이 없는 못. 헤엄치지 않는다. 몸을 맡기면 길이 이어지는 곳에 떠오른다.')}`;
		shade.append(text);
		shadeBox.append(shade);
		dive = { t: 0, ex: hi + 1.0, fy: level.start.y, from: lo, to: hi, shade, text, moved: false, splashed: false, surfaced: false };
	};
	const stepDive = (d: Dive, dt: number) => {
		d.t += dt;
		const b = sim.body;
		const WALK = 5.2;
		const startX = level.start.x;
		const tWalk = Math.max(0, (startX - d.ex) / WALK);
		const JUMP = 0.8;
		const DARK = 0.7;
		const HOLD = 2.4;
		const t0 = tWalk + 0.3 + JUMP;
		b.face = -1;
		if (d.t < tWalk) {
			b.x = startX - WALK * d.t;
			b.y = d.fy;
			b.vx = -WALK;
			b.grounded = true;
		} else if (d.t < tWalk + 0.3) {
			b.x = d.ex;
			b.vx = 0;
		} else if (d.t < t0) {
			const u = (d.t - tWalk - 0.3) / JUMP;
			b.x = d.ex - 3.0 * u;
			b.y = d.fy + 2.4 * Math.sin(Math.PI * u) - 1.8 * u * u * u;
			b.vx = -3.6;
			b.vy = u < 0.5 ? 1 : -1;
			b.grounded = false;
		} else {
			if (!d.splashed) {
				d.splashed = true;
				sim.sunk = true;
				sound.play('splash');
				v.set(b.x, d.fy - 0.9, 0.2);
				fx.ring(v, 2.2, '#e9f7fa');
				fx.ink(v, dir.set(0, 1.4, 0), 18, '#cfeaf2');
				fx.jolt(0.3);
			}
			const k = d.t - t0;
			d.shade.style.opacity = String(Math.min(1, k / DARK));
			d.text.style.opacity = k > DARK && k < DARK + HOLD - 0.4 ? '1' : '0';
			if (k >= DARK + HOLD * 0.45 && !d.moved) {
				d.moved = true;
				// across the black water, at the other side
				b.x = d.from - 1.6;
				b.y = d.fy - 1.8;
				b.vx = 0;
				sim.lastX = b.x;
				sim.lastY = b.y;
				cam.jump(b, heading);
			}
			if (k >= DARK + HOLD) {
				const u2 = k - DARK - HOLD;
				d.shade.style.opacity = String(Math.max(0, 1 - u2 / 0.9));
				if (!d.surfaced) {
					d.surfaced = true;
					sim.sunk = false;
					sound.play('splash', 0.8);
					v.set(b.x, d.fy - 0.9, 0.2);
					fx.ring(v, 2.2, '#e9f7fa');
					fx.ink(v, dir.set(0, 1.4, 0), 18, '#cfeaf2');
				}
				const u = Math.min(1, u2 / 0.8);
				b.x = d.from - 1.6 - 2.4 * u;
				b.y = d.fy - 1.8 + 1.8 * u + 1.6 * Math.sin(Math.PI * u);
				b.vy = u < 0.5 ? 1 : -1;
				b.grounded = u >= 1;
				b.vx = u < 1 ? -3 : 0;
				if (u2 > 0.8 + 0.4) {
					b.y = d.fy;
					sim.phase = 'won';
					sim.phaseT = 1.2;
					sound.play('good', 0.7);
				}
			}
		}
		sim.lastX = b.x;
		sim.lastY = b.y;
		sim.acc = 0;
	};
	const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
	const thumbs = () => coarse || ctx.view().touch;
	const pilot = ctx.params.pilot ? makePilot() : null;

	const pad: Input = { x: 0, jump: false, jumpHeld: false, down: false, cord: false, give: false, strike: false };
	const v = new THREE.Vector3();
	const dir = new THREE.Vector3();
	const look = new THREE.Vector3();
	let menu = false;
	let traveling = false;
	const wm = makeWorldMap(mapBox);
	const openMap = () => {
		if (over || sim.phase !== 'play' || menu) return;
		menu = true;
		hud.set({ prompt: null });
		wm.choose(file.stop, ko(), (id) => {
			wm.hide();
			menu = false;
			sound.play('select');
			load(id);
		}, closeMap);
		sound.play('select');
	};
	const closeMap = () => {
		wm.hide();
		menu = false;
	};

	/* ---- the cosmos map of the maps page, live in a corner, with a pin where he stands */
	const mini = document.createElement('div');
	mini.style.cssText = 'position:absolute;left:.8rem;bottom:4.4rem;width:clamp(150px,19vw,250px);aspect-ratio:1.5;border-radius:.7rem;overflow:hidden;border:2px solid rgba(255,255,255,.6);box-shadow:0 4px 18px rgba(0,0,0,.55);background:#0b0d14;pointer-events:auto;cursor:pointer';
	mini.title = ko() ? '지도 (N)' : 'World map (N)';
	const miniInner = document.createElement('div');
	miniInner.style.cssText = 'position:absolute;inset:0;pointer-events:none';
	mini.append(miniInner);
	mini.onclick = openMap;
	miniBox.append(mini);
	let mm: Minimap | null = null;
	void import('./minimap.svelte')
		.then((m) => {
			if (gone) return;
			mm = m.mountMinimap(miniInner, ko());
		})
		.catch(() => (mini.style.display = 'none'));
	let over = false;
	let strode = 0;
	let clock = 0;
	const told = { boss: false, jump: false, ghost: false, raft: false, hook: false, stones: false, cakes: false, rider: false, soldier: false, hurdle: false, air: false, vent: false, crumble: false, seat: false };

	/* ------------------------------------------------------------ the road, and going back along it */

	const sectionName = (i: number): Text => file.sections[Math.max(0, Math.min(file.sections.length - 1, i))].name;

	const openRoad = () => {
		if (over || sim.phase !== 'play') return;
		menu = true;
		// the first choice only shuts the road: the shell's menu has no way out by touch, and Esc is not on a phone
		const options: HudOption[] = [
			{ id: 'stay', label: L('Walk on', '계속 걷는다'), tint: '#8fa3b5', icon: 'directions_walk' },
			{ id: 'map', label: L('World map', '지도'), tint: '#d9b36a', icon: 'map' },
			{
				id: 'grade',
				label: grade === 'easy' ? L('Mode: Easy · switch to Hard', '난이도: 쉬움 · 어려움으로') : L('Mode: Hard · switch to Easy', '난이도: 어려움 · 쉬움으로'),
				note: grade === 'easy' ? L('Five hearts; a cairn heals him whole', '목숨 다섯, 돌무더기에서 다 낫는다') : L('Three hearts; quicker foes, shorter breath', '목숨 셋, 더 빠른 적, 더 짧은 숨'),
				tint: grade === 'easy' ? '#7fb06a' : '#c9503a',
				icon: grade === 'easy' ? 'sentiment_satisfied' : 'local_fire_department'
			}
		];
		// every stop can be played from the road, in any order; levels, set pieces and the brief crossings look different
		let part = 0;
		let n = 0;
		for (const ch of CHAPTERS) {
			if (!LEVELS[ch.id]) continue;
			const here = ch.id === file.stop;
			const tag = ch.kind === 'ride' ? L('On horseback', '말을 타고') : ch.kind === 'fight' ? L('A duel', '결투') : ch.kind === 'dive' ? L('A crossing', '건너는 곳') : null;
			if (ch.kind !== 'dive') n++;
			const nation = L(tag ? `${tag.en} · ${ch.nation.en}` : ch.nation.en, tag ? `${tag.ko} · ${ch.nation.ko}` : ch.nation.ko);
			const head = ch.part !== part ? L(PARTS[ch.part - 1].en, PARTS[ch.part - 1].ko) : undefined;
			part = ch.part;
			options.push({
				id: here ? 'start' : `stop:${ch.id}`,
				label: ch.kind === 'dive' ? L(ch.en, ch.ko) : L(`${n} · ${ch.en}`, `${n} · ${ch.ko}`),
				note: nation,
				tint: here ? RED : ch.kind === 'fight' ? '#d9a441' : ch.kind === 'ride' ? '#c9a063' : ch.kind === 'dive' ? '#6fb4c9' : undefined,
				icon: ch.icon,
				group: head,
				kind: ch.kind === 'dive' ? 'passage' : ch.kind === 'level' ? undefined : 'special'
			});
		}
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
				text: L('From the Three Hans to the Yunchu Gate, in three parts. Play any stop.', '삼한에서 연추문까지, 세 부분의 길. 어디든 골라 걷는다.'),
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
	const hearts = (n: number) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, sim.maxHearts - n));
	const refresh = () => {
		const sec = sectionNow(sim);
		const breath = file.thin ? Math.round(sim.air * 20) : -1;
		const sig = `${sim.hearts}|${sim.cakes}|${sim.coins}|${sec}|${sim.boss?.hp ?? ''}|${breath}|${sim.shield > 0}`;
		if (sig !== shown) {
			shown = sig;
			const bs = sim.boss;
			hud.set({
				title: file.name,
				sub: sectionName(sec),
				lines:
					file.mode === 'dive'
						? []
						: [
								{ label: L('Hearts', '목숨'), value: hearts(sim.hearts) },
								...(level.guardians.length ? [{ label: L('Rice cakes', '시루떡'), value: '●'.repeat(sim.cakes) + '○'.repeat(Math.max(0, 3 - sim.cakes)) }] : []),
								{ label: L('Road money', '노잣돈'), value: `${sim.coins} / ${level.coins.length}` }
							],
				bars: [
					...(bs && file.boss ? [{ id: 'boss', label: file.boss.name, value: bs.hp, max: bs.max, color: '#c9503a', side: 'right' as const }] : []),
					...(file.thin ? [{ id: 'air', label: L('Breath', '숨'), value: Math.round(sim.air * 100), max: 100, color: sim.air < 0.45 ? '#e0a040' : '#8fd0f0' }] : []),
					...(sim.shield > 0 ? [{ id: 'sutra', label: L('The sutra keeps him', '경전이 지킨다'), value: 1, max: 1, color: '#f0c860' }] : [])
				]
			});
		}
		let key = '';
		if (!menu && !over && sim.phase === 'play') {
			if (sim.body.rope) key = 'leap';
			else if (sim.nearKeeper >= 0 && sim.cakes > 0) key = 'give';
			else if (sim.nearHook >= 0) key = 'hook';
			else if (seated()) key = 'sit';
			else if (foeInRange(sim)) key = 'shoot';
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
								: key === 'sit'
									? { key: '…', text: L('Be still, and sit', '가만히 앉는다') }
									: key === 'shoot'
										? { key: t ? ctx.t('Cord', '줄') : 'K', text: file.weapon === 'dagger' ? L('Strike', '찌른다') : L('Shoot', '쏜다') }
										: null
			});
		}
	};
	if (!coarse) hud.set({ actions: [{ id: 'road', label: L('Road', '길'), key: 'M' }, { id: 'map', label: L('Map', '지도'), key: 'N' }] });
	setup();
	hud.banner(file.name, 2400);
	armed();
	sound.music('kangrim');

	/** On a seat of meditation not yet sat out. */
	const seated = () => {
		const b = sim.body;
		return level.seats.some((st, i) => !sim.seats[i].lit && Math.abs(b.x - st.x) < 0.9 && Math.abs(b.y - st.y) < 0.4 && b.grounded);
	};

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
			case 'wind':
				sound.play('swing', 0.8);
				break;
			case 'quake':
				sound.play('stone', 1);
				fx.jolt(0.55);
				fx.dust(v.set(e.x, e.y, 0.2), 14, '#b9b3a4');
				break;
			case 'smite':
				sound.play('hit');
				sound.play('bell', 0.6);
				fx.sparks(v.set(e.x, e.y, 0.3), 14, RED);
				fx.jolt(0.4);
				break;
			case 'charge':
				// the whistling arrow of the Xiongnu, loosed as the charge begins
				sound.play('arrow', 0.9);
				sound.play('drum', 0.5);
				break;
			case 'stomp':
				sound.play('hit', 0.8);
				fx.dust(v, 8);
				break;
			case 'shoot':
				sound.play(file.weapon === 'dagger' ? 'swing' : 'arrow', 0.8);
				break;
			case 'fell':
				sound.play('heavy', 0.7);
				fx.dust(v, 10);
				break;
			case 'air':
				sound.play('good', 0.6);
				fx.motes(v, 14, '#dff4ff');
				break;
			case 'flare':
				if (near(e, 14)) sound.play('swing', 0.5);
				fx.sparks(v.set(e.x, e.y + 0.4, 0.2), 8, '#ffb040');
				break;
			case 'crumble':
				if (near(e)) sound.play('stone', 0.6);
				fx.dust(v, 12, '#c8a878');
				break;
			case 'calm':
				sound.play('bell', 0.5);
				break;
			case 'lotus':
				sound.play('gong', 0.6);
				fx.petals(v.set(e.x, e.y + 1.2, 0.3), 30, '#f6b8cc');
				hud.toast(L('Still at last, he sees the way: lotus leaves rise on the water ahead.', '마침내 고요해지자 길이 보인다. 앞의 물 위로 연잎이 떠오른다.'), 3800);
				break;
			case 'sutra':
				sound.play('bell', 0.9);
				fx.motes(v, 22, '#f0c860');
				hud.toast(L('A palm-leaf sutra. While its words hold, no ghost can touch him: those that try are bound.', '패엽경. 그 말씀이 붙드는 동안 어떤 귀신도 그를 건드리지 못한다. 덤비는 것은 묶인다.'), 4200);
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
		if (!told.boss && sim.boss) {
			told.boss = true;
			hud.toast(L('Jump the waves he stamps along the ground. When he kneels, run in and lash him with the cord.', '바닥을 타고 오는 파동은 뛰어넘고, 그가 무릎을 꿇으면 달려가 붉은 줄로 후려쳐라.'), 6000);
		}
		if (!told.stones && sim.droppers.some((d) => ahead(d.x, 12) && Math.abs(d.y - b.y) < 14)) {
			told.stones = true;
			hud.toast(file.id === 'bukjeok' ? L('Arrows rain on the road. Watch for their shadows.', '길에 화살이 쏟아진다. 그림자를 보라.') : L('Stones come down on the pass. Watch for their shadows.', '고개에는 돌이 떨어진다. 그림자를 보라.'), 4200);
		}
		if (!told.rider && sim.foes.some((f) => f.spot.kind === 'rider' && f.state === 'go')) {
			told.rider = true;
			hud.toast(file.weapon ? L('A rider of the chanyu charges. Jump him, or shoot him from the saddle.', '선우의 기병이 달려온다. 뛰어넘거나, 말 위에서 쏘아라.') : L('A rider charges. Jump him.', '기병이 달려온다. 뛰어넘어라.'), 4200);
		}
		if (!told.soldier && sim.foes.some((f) => f.spot.kind === 'soldier' && ahead(f.x, 11))) {
			told.soldier = true;
			hud.toast(L('A soldier on his beat. Jump on him to knock him down, or strike first.', '순찰하는 병사다. 위에서 밟아 쓰러뜨리거나, 먼저 쳐라.'), 4200);
		}
		if (!told.hurdle && level.hurdles.some((h) => ahead(h.x, 12))) {
			told.hurdle = true;
			hud.toast(L('Something lies across the road. Jump it.', '길을 가로막은 것이 있다. 뛰어넘어라.'), 3400);
		}
		if (!told.air && file.thin) {
			told.air = true;
			hud.toast(L('The air is thin up here. His breath runs down and his legs go slow; take the skins of air on the road.', '이 높이에선 숨이 가쁘다. 숨이 다하면 다리가 느려진다. 길에 놓인 공기 주머니를 챙겨라.'), 5200);
		}
		if (!told.vent && level.vents.some((v) => ahead(v.x, 12))) {
			told.vent = true;
			hud.toast(L('The ground burns: fire breathes from the rock by turns. Wait for it to sink.', '땅이 탄다. 바위 틈에서 불길이 번갈아 솟는다. 가라앉을 때를 기다려라.'), 4200);
		}
		if (!told.crumble && level.crumbles.some(([cx]) => ahead(cx, 10))) {
			told.crumble = true;
			hud.toast(L('Old mud brick: it gives way under him. Keep moving.', '오래된 흙벽돌, 밟으면 무너진다. 멈추지 마라.'), 3600);
		}
		if (!told.seat && level.seats.some((st) => ahead(st.x, 10))) {
			told.seat = true;
			hud.toast(L('A seat under the bodhi tree. Stand on it and be still: let go of the stick.', '보리수 아래의 자리. 올라서서 가만히 있어라. 손을 놓아라.'), 4800);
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
			else if (!over && !menu && input.keyPressed('KeyN')) openMap();
			else if (wm.open && (input.keyPressed('KeyN') || input.keyPressed('Escape'))) closeMap();
			mini.style.display = thumbs() || file.mode === 'dive' ? 'none' : '';
			if (!menu && !over && dive) {
				if (sim.phase === 'play') {
					clock += dt;
					stepDive(dive, dt);
				} else if (sim.phase === 'won') sim.phaseT += dt;
			} else if (!menu && !over) {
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
					// on horseback the gallop carries him on by itself; leaning the other way reins in
					if (file.mode === 'ride') pad.x = pad.x * heading < -0.3 ? 0 : heading;
					pad.down = input.move.y < -0.6;
					pad.jump = input.keyPressed('Space') || input.keyPressed('KeyW') || input.keyPressed('ArrowUp') || (input.pressed('a') && !j);
					pad.jumpHeld = input.key('Space') || input.key('KeyW') || input.key('ArrowUp') || (input.held('a') && !input.key('KeyJ'));
					pad.cord = input.pressed('b') || j;
					pad.give = input.pressed('c');
					pad.strike = input.keyPressed('KeyK') || input.keyPressed('KeyF');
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
			// in a duel the view leans toward whom he fights, so the two are on screen together
			look.copy(things.at);
			if (sim.boss) look.x += (sim.boss.x - look.x) * 0.42;
			// a ring to swing from hangs high: lift the look as he comes up to one, and while he hangs from it
			let rise = b.rope ? 1.2 : 0;
			for (let i = 0; i < level.hooks.length && !rise; i++) {
				const h = level.hooks[i];
				const ahead = (h.x - b.x) * file.heading;
				if (ahead > -2 && ahead < 15 && h.y > b.y && h.y < b.y + 12) rise = 1.8;
			}
			if (sim.phase !== 'fallen' && !sim.sunk) cam.update(dt, look, { face: b.face, lean: Math.min(1, Math.abs(b.vx) / sim.tune.run), grounded: b.grounded, zoom: menu ? 1 : input.zoom, rise });
			else cam.update(dt, look, { face: 0, grounded: true, zoom: input.zoom });
			fx.update(dt);
			fx.shake(camera);
			scenery.tick(t, dt);
			scenery.sun.follow(v.set(things.at.x, things.at.y, -6));

			if (!over) {
				if (sim.phase === 'play' && !menu && !dive) teach();
				if (mm) mm.set(Math.max(0, CHAPTERS.findIndex((c) => c.id === file.stop)), file.mode === 'dive' ? 0.5 : progress(sim));
				refresh();
				if (sim.phase === 'won' && sim.phaseT > 1.7) {
					// on to the next land; only the gate of the dead ends the journey
					const next = ROAD_ORDER[ROAD_ORDER.indexOf(file.stop) + 1];
					if (next && LEVELS[next]) {
						// the hop along the map from this stop to the next, then he is set down there
						const text = file.ending.text;
						const go = () => {
							wm.hide();
							traveling = false;
							menu = false;
							hud.toast(text, 4200);
							load(next);
						};
						if (!traveling) {
							traveling = true;
							if (ctx.params.nomap === '1') go();
							else {
								menu = true;
								hud.set({ prompt: null });
								wm.travel(file.stop, next, ko(), go);
							}
						}
					} else finish(true);
				}
				else if (sim.phase === 'lost' && sim.phaseT > 2.1) finish(false);
			}
		},
		act(id, arg) {
			if (id === 'map') {
				if (wm.open) closeMap();
				else openMap();
				return;
			}
			if (id === 'road' && arg === 'grade') {
				// the other grade, from the start of this land
				grade = grade === 'easy' ? 'hard' : 'easy';
				ctx.save.set('grade', grade);
				closeRoad();
				sound.play('select');
				load(file.id);
				hud.toast(grade === 'easy' ? L('Easy: five hearts, and a cairn heals him whole.', '쉬움: 목숨 다섯, 돌무더기에서 다 낫는다.') : L('Hard: three hearts, quicker foes, shorter breath.', '어려움: 목숨 셋, 더 빠른 적, 더 짧은 숨.'), 3600);
				return;
			}
			if (id !== 'road') return;
			if (arg === undefined) {
				if (menu) closeRoad();
				else openRoad();
				return;
			}
			if (typeof arg === 'string') {
				if (arg === 'stay') {
					closeRoad();
					return;
				}
				if (arg === 'map') {
					closeRoad();
					openMap();
					return;
				}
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
				mode: file.mode ?? 'level',
				grade,
				air: +sim.air.toFixed(2),
				shield: +sim.shield.toFixed(2),
				foes: sim.foes.map((f) => `${f.spot.kind}:${f.state}:${f.x.toFixed(1)}`),
				seats: sim.seats.map((c) => c.lit),
				boss: sim.boss ? [sim.boss.state, sim.boss.hp] : null,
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
			gone = true;
			wm.hide();
			mm?.destroy();
			shadeBox.remove();
			miniBox.remove();
			mapBox.remove();
			hud.set({ menu: null, prompt: null, actions: [] });
			things.dispose();
			fx.dispose();
			scenery.dispose();
		}
	};
}
