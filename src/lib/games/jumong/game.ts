import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudState, type Text } from '../core/types';
import { daylight } from '../world/kit';
import { makeFx } from '../world/fx';
import { makeActor } from '../cast/actor';
import type { Pose } from '../cast/moves';
import { CALL, HANDS, SHOT_BEHIND } from './archer';
import { RUN, makeCourse, makeRun, pilot, step, stretchAt, type RunEvent, type RunInput, type StretchId } from './run';
import { makeHorse } from './horse';
import { BRIDGE_Y, RIVER_W, RIVER_Z, WATER_Y, buildScenery, laneX } from './scenery';
import { makeChase } from './chase';
import { startStable } from './stable';

/**
 * Jumong's Escape: the ride south out of Buyeo, Prince Deso's horsemen behind, to a river with no
 * bridge. This file is the picture and the telling: it reads the keys, asks `run.ts` what happened,
 * and shows it. The rules are all in `run.ts`; the horse is `horse.ts`; the road is `scenery.ts`;
 * the pursuers are `chase.ts`.
 *
 * For a check from the address bar:
 *   ?seed=37     another road            ?from=1200   start that far along
 *   ?gap=8       start with that lead    ?auto=1      the sure rider holds the reins (`steer`: and leaves the bow alone; `idle`: no one does)
 *   ?stable=1    the horse by itself (`stable.ts`)
 */

const NAMES: Record<StretchId, Text> = {
	road: L('The palace road', '궁궐 길'),
	plain: L('The open plain', '너른 들'),
	pines: L('The pine wood', '솔숲'),
	bank: L('The Amnok', '압록강')
};
const DUST: Record<StretchId, string> = { road: '#d9c7a2', plain: '#b9a57e', pines: '#8f7a5e', bank: '#e2d4ad' };

const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
const smooth = (k: number) => {
	const t = clamp(k, 0, 1);
	return t * t * (3 - 2 * t);
};

export function start(ctx: GameContext): GameHandle {
	if (ctx.params.stable) return startStable(ctx);
	const { scene, camera, input, hud, sound, params } = ctx;
	const num = (k: string, d: number) => (params[k] !== undefined && params[k] !== '' && isFinite(Number(params[k])) ? Number(params[k]) : d);
	const low = ctx.quality() === 'low';

	/* ---------------------------------------------------------- the road and the rules */

	const course = makeCourse(Math.round(num('seed', 37)));
	const s = makeRun(course);
	if (params.from) s.d = clamp(num('from', 0), 0, RUN.length - 5);
	if (params.gap) s.gap = clamp(num('gap', RUN.gapStart), 1, RUN.gapMax);
	const auto = params.auto ?? '';
	const events: RunEvent[] = [];
	const ask: RunInput = {};

	// first light behind and to the left, as it is on a summer morning for a man riding south
	const sun = daylight(ctx, 'dawn', { shadow: 40, fog: [90, 330], tweak: { az: 118, el: 30, sunI: 3.0, hemiI: 1.15, exposure: 1.0 } });
	const scenery = buildScenery(scene, course, low);
	const fx = makeFx(scene);
	const chase = makeChase(scene, course, s.d, s.gap);

	const horse = makeHorse({ coat: 'darkBay', tack: { cloth: '#8a1a16', trim: '#d9b45a' }, seed: 3 });
	const jumong = makeActor('jumong');
	horse.mount(jumong, jumong.sockets.hand);
	scene.add(horse.root);
	const pose: Pose = {};
	const v1 = new THREE.Vector3();
	const v2 = new THREE.Vector3();
	const v3 = new THREE.Vector3();
	let stretch: StretchId = stretchAt(s.d).id;
	horse.onStep = (leg) => {
		if (s.air) return;
		// clods thrown up behind each hoof
		horse.hoof(leg, v1);
		fx.sparks(v1, low ? 1 : 2, DUST[stretch]);
		sound.tone(105 + (leg & 1) * 22, 0.06, leg > 1 ? 0.05 : 0.035, 'noise', 0.5);
	};

	// the arrow: one is enough, since one is on the string at a time
	const arrow = new THREE.Group();
	const arrowGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.86, 5).rotateX(Math.PI / 2);
	const headGeo = new THREE.ConeGeometry(0.03, 0.1, 5).rotateX(Math.PI / 2).translate(0, 0, 0.47);
	const fletchGeo = new THREE.BoxGeometry(0.09, 0.004, 0.16).translate(0, 0, -0.34);
	const arrowMat = new THREE.MeshStandardMaterial({ color: '#d8c8a0', roughness: 0.7 });
	const featherMat = new THREE.MeshStandardMaterial({ color: '#b3201f', roughness: 0.8 });
	arrow.add(new THREE.Mesh(arrowGeo, arrowMat), new THREE.Mesh(headGeo, arrowMat), new THREE.Mesh(fletchGeo, featherMat));
	{
		const cross = new THREE.Mesh(fletchGeo, featherMat);
		cross.rotation.z = Math.PI / 2;
		arrow.add(cross);
	}
	arrow.visible = false;
	scene.add(arrow);
	const shot = { on: false, t: 0, len: 0.1, level: false, from: new THREE.Vector3() };

	/* ---------------------------------------------------------- the telling */

	type Scene = 'ride' | 'caught' | 'bank' | 'over';
	let act: Scene = 'ride';
	let clock = 0;
	let endT = 0;
	let speed = s.speed;
	let px = laneX(s.x);
	let pz = s.d;
	let py = 0;
	let yaw = 0;
	let prevX = s.x;
	let lean = 0;
	let stumbleT = 0;
	let rear = 0;
	let calling = false;
	let said = 0;
	let reach = -1.5;
	let turtlesUp = 0;
	let turtlesDown = 0;
	let crossing = false;
	let packCalled = false;
	let ended = false;
	let rumble = 0;
	let zoom = 1;
	let swipeX = 0;
	let swipeY = 0;
	let swiped = false;
	let stickWas = 0;
	let taught = 0;
	let hudKey = '';
	let hudT = 0;
	let fov = 56;
	const best = ctx.save.get<number>('best', 0);
	const touch = () => ctx.view().touch;

	hud.banner(L('Ride for the river!', '강으로 달려라!'), 1900);
	sound.music('jumong');

	const camPos = new THREE.Vector3();
	const camLook = new THREE.Vector3();
	const wantPos = new THREE.Vector3();
	const wantLook = new THREE.Vector3();
	let camX = px;
	let camSet = false;
	camera.near = 0.3;
	camera.far = 1600;
	camera.updateProjectionMatrix();

	const showHud = (dt: number) => {
		hudT -= dt;
		const left = Math.max(0, Math.ceil(RUN.length - s.d));
		const lead = Math.round(s.gap * 2) / 2;
		const inShot = s.arrows > 0 && s.gap <= RUN.bowshot && s.draw <= 0 && s.flight <= 0;
		// what to tell a new rider, once each: lanes before the first thing on the road, the jump before the first log
		const first = course.rows[0];
		const second = course.rows[1];
		let tip = 0;
		if (act === 'ride') {
			if (first && s.d < first.d - 4 && s.d > first.d - 60) tip = 1;
			else if (second && s.d < second.d - 2 && s.d > second.d - 34) tip = 2;
			else if (s.level && inShot) tip = 3;
			else if (inShot && taught < 3 && s.d > (course.rows[3]?.d ?? 0)) tip = 4;
		}
		const key = `${act}|${stretch}|${Math.ceil(left / 10)}|${lead}|${s.arrows}|${s.grains}|${tip}|${s.level ? 1 : 0}`;
		if (key === hudKey || (hudT > 0 && tip === taught)) return;
		hudKey = key;
		hudT = 0.1;
		if (tip === 3 || tip === 4) taught = Math.max(taught, 3);
		const patch: Partial<HudState> = {
			title: NAMES[stretch],
			sub: act === 'bank' ? L('A river with no bridge', '다리 없는 강') : L(`${left} m to the river`, `강까지 ${left} m`),
			bars: [{ id: 'lead', label: L('Lead over the riders', '기병과의 거리'), value: s.gap, max: RUN.gapMax, color: s.level ? '#d2382c' : s.gap < 18 ? '#e0a23a' : '#6fae5a', side: 'left' }],
			lines: [
				{ label: L('Arrows', '화살'), value: `${s.arrows}` },
				{ label: L('Grain', '곡식'), value: `${s.grains}` }
			],
			prompt:
				tip === 1
					? touch()
						? { text: L('Tap the left or the right of the road to change lane', '길의 왼쪽이나 오른쪽을 눌러 길을 바꿉니다') }
						: { key: 'A D', text: L('Change lane', '길 바꾸기') }
					: tip === 2
						? touch()
							? { text: L('Jump the log', '통나무를 뛰어넘으세요') }
							: { key: 'Space', text: L('Jump the log', '통나무 뛰어넘기') }
						: tip === 3
							? touch()
								? { text: L('A rider is level with you: shoot!', '기병이 나란히 붙었습니다. 쏘세요!') }
								: { key: 'K', text: L('A rider is level with you: shoot!', '기병이 나란히 붙었습니다. 쏘세요!') }
							: tip === 4
								? touch()
									? { text: L('They are in bowshot: shoot behind', '사정거리 안입니다. 뒤로 쏘세요') }
									: { key: 'K', text: L('They are in bowshot: shoot behind', '사정거리 안: 뒤로 쏘기') }
								: null
		};
		hud.set(patch);
	};

	const finish = (won: boolean) => {
		if (ended) return;
		ended = true;
		act = 'over';
		hud.set({ talk: null, prompt: null });
		const left = Math.max(0, Math.ceil(RUN.length - s.d));
		const tally = L(`Grain ${s.grains} of ${course.grains} · stumbles ${s.stumbles} · riders shot ${s.hits}`, `곡식 ${s.grains}/${course.grains} · 비틀거림 ${s.stumbles} · 맞힌 기병 ${s.hits}`);
		if (won) {
			if (s.grains > best) ctx.save.set('best', s.grains);
			ctx.end({
				won: true,
				title: L('Across the river', '강을 건너다'),
				text: L('The turtles sink behind him, and Deso’s riders pull up at the water. South of the river there is a kingdom to found.', '자라들이 등 뒤로 가라앉고, 대소의 기병은 물가에서 고삐를 당깁니다. 강 남쪽에는 세울 나라가 있습니다.'),
				score: tally
			});
		} else {
			ctx.end({
				won: false,
				title: L('Caught on the road', '길 위에서 붙잡히다'),
				text: L(`Deso’s riders closed on him ${left} m short of the river.`, `강을 ${left} m 앞두고 대소의 기병에게 따라잡혔습니다.`),
				score: tally
			});
		}
	};

	/* ---------------------------------------------------------- one frame */

	const readInput = () => {
		ask.left = ask.right = ask.jump = ask.shoot = false;
		if (act !== 'ride') return;
		if (auto) {
			// the sure rider steers; `auto=steer` leaves the bow to whoever is at the keys
			if (auto !== 'idle') pilot(course, s.d, s, s.speed, Infinity, ask);
			if (auto === '1' && s.level && s.arrows > 0) ask.shoot = true;
			if (input.pressed('b')) ask.shoot = true;
			return;
		}
		if (input.keyPressed('KeyA') || input.keyPressed('ArrowLeft')) ask.left = true;
		if (input.keyPressed('KeyD') || input.keyPressed('ArrowRight')) ask.right = true;
		if (input.pressed('a') || input.keyPressed('KeyW') || input.keyPressed('ArrowUp')) ask.jump = true;
		if (input.pressed('b')) ask.shoot = true;
		// a stick: one lane each time it is pushed over
		const keyed = input.key('KeyA') || input.key('KeyD') || input.key('ArrowLeft') || input.key('ArrowRight');
		const stick = keyed ? 0 : input.move.x > 0.6 ? 1 : input.move.x < -0.6 ? -1 : 0;
		if (stick !== stickWas && stick !== 0) (stick > 0 ? (ask.right = true) : (ask.left = true));
		if (!keyed) stickWas = stick;
		// a finger: tap a side of the road, or flick across it; a flick up jumps
		for (const tap of input.taps) (tap.ndc.x < 0 ? (ask.left = true) : (ask.right = true));
		if (input.pointer.down) {
			swipeX += input.look.dx;
			swipeY += input.look.dy;
			if (!swiped) {
				const far = input.pointer.touch ? 46 : 60;
				if (Math.abs(swipeX) > far && Math.abs(swipeX) > Math.abs(swipeY) * 1.2) {
					(swipeX > 0 ? (ask.right = true) : (ask.left = true));
					swiped = true;
				} else if (swipeY < -far && Math.abs(swipeY) > Math.abs(swipeX) * 1.2) {
					ask.jump = true;
					swiped = true;
				}
			}
		} else {
			swipeX = swipeY = 0;
			swiped = false;
		}
	};

	const onEvents = () => {
		for (const e of events) {
			switch (e.type) {
				case 'jump':
					sound.play('jump', 0.8);
					fx.dust(v1.set(px, 0.05, pz - 0.4), 6, DUST[stretch]);
					break;
				case 'land':
					sound.play('land', 1.2);
					fx.dust(v1.set(px, 0.05, pz + 0.3), 10, DUST[stretch]);
					fx.jolt(0.16);
					break;
				case 'stumble': {
					const o = e.obstacle;
					sound.play(o.kind === 'stream' ? 'splash' : o.kind === 'log' ? 'wood' : 'stone', 1.4);
					sound.play('bad', 0.7);
					fx.jolt(0.62);
					stumbleT = 0.75;
					jumong.flash('#ffffff', 0.16);
					scenery.knock(o);
					v1.set(px, 0.5, pz + 0.6);
					if (o.kind === 'stream') fx.motes(v1, 14, '#cfe9f3');
					else fx.dust(v1, 16, o.kind === 'log' ? '#8a6a4a' : '#a8a39a');
					ctx.labels.pop(v2.set(px, 2.6, pz), `−${RUN.stumbleCost} m`, '#ff8a70');
					break;
				}
				case 'grain':
					sound.tone(1180 + (s.grains % 5) * 90, 0.07, 0.05, 'triangle');
					fx.motes(scenery.pickupAt(e.pickup, v1), 3, '#ffe9a0');
					scenery.take(e.pickup);
					break;
				case 'quiver':
					sound.play('good');
					fx.motes(scenery.pickupAt(e.pickup, v1), 10, '#ffd77a');
					scenery.take(e.pickup);
					hud.toast(e.gained ? L('An arrow for the bow', '화살 하나를 얻었습니다') : L('The quiver is full', '화살통이 가득 찼습니다'), 1300);
					break;
				case 'dry':
					sound.play('tick');
					hud.toast(L('No arrows left', '화살이 없습니다'), 1100);
					break;
				case 'far':
					sound.play('tick');
					hud.toast(L('They are out of bowshot', '아직 사정거리 밖입니다'), 1100);
					break;
				case 'draw':
					horse.rein(null);
					jumong.play(SHOT_BEHIND, { onDone: () => horse.rein(jumong.sockets.hand) });
					sound.tone(210, RUN.drawTime, 0.05, 'triangle', 1.7);
					break;
				case 'loose':
					sound.play('arrow', 1.3);
					shot.on = true;
					shot.t = 0;
					shot.len = Math.max(0.08, s.flight);
					shot.level = e.level;
					jumong.sockets.off.getWorldPosition(shot.from);
					arrow.visible = true;
					break;
				case 'hit': {
					sound.play('hit', 1.2);
					const at = chase.strike(e.level, v1);
					if (at) {
						fx.ink(at, v2.set(0, 0.5, -1), 26);
						fx.pool(v2.set(at.x, 0, at.z), 1.3);
						ctx.labels.pop(v3.set(at.x, 2.9, Math.max(at.z, pz - 5)), `+${e.gain} m`, '#bfe6a0');
					}
					hud.toast(e.level ? L('He falls back as ink. The others check.', '먹물이 되어 물러납니다. 나머지도 주춤합니다.') : L('A rider goes down. They fall back.', '기병 하나가 쓰러집니다. 무리가 뒤처집니다.'), 1500);
					break;
				}
				case 'level':
					sound.play('drum', 0.9);
					hud.banner(L('A rider is on you!', '기병이 따라붙었다!'), 1100);
					break;
				case 'shaken':
					hud.toast(L('You pull clear', '따돌렸습니다'), 1100);
					break;
				case 'caught':
					act = 'caught';
					endT = 0;
					sound.play('lose');
					sound.music(null);
					hud.banner(L('Caught!', '붙잡혔다!'), 1600);
					hud.set({ prompt: null });
					chase.close('ring', px, pz + (speed * speed) / 36 + 1);
					break;
				case 'bank':
					act = 'bank';
					endT = 0;
					hud.set({ prompt: null, sub: null });
					break;
			}
		}
		events.length = 0;
	};

	const placeRider = (dt: number) => {
		horse.root.position.set(px, py, pz);
		horse.root.rotation.y = yaw;
		const jump = act === 'ride' && s.air ? clamp((RUN.jumpV - s.vy) / (2 * RUN.jumpV), 0, 1) : null;
		horse.update(dt, { speed, jump, lean, rear, stumble: stumbleT > 0 ? 1 - stumbleT / 0.75 : 0 });
		Object.assign(horse.riderPose(pose), calling ? CALL : HANDS);
		if (stumbleT > 0) pose.pitch = (pose.pitch ?? 0) + Math.sin((1 - stumbleT / 0.75) * Math.PI) * 0.45;
		if (rear > 0) pose.pitch = (pose.pitch ?? 0) + rear * 0.45;
		jumong.stance(pose);
		jumong.update(dt, { speed: 0, look: jumong.playing ? 1 : undefined });
	};

	const flyArrow = (dt: number) => {
		if (!shot.on) return;
		shot.t += dt;
		const k = Math.min(1, shot.t / shot.len);
		chase.aim(shot.level, v1);
		arrow.position.copy(shot.from).lerp(v1, k);
		// a low arc, as an arrow flies
		arrow.position.y += Math.sin(k * Math.PI) * Math.min(1.2, shot.len * 2.2);
		arrow.lookAt(v1);
		if (k >= 1) {
			shot.on = false;
			arrow.visible = false;
		}
	};

	/** The ride: behind and above, looking down the road, pulling back when the riders are close. */
	const rideCamera = (dt: number) => {
		const view = ctx.view();
		const tall = view.aspect < 0.8;
		const near = smooth((16 - s.gap) / 10);
		const pace = clamp((speed - RUN.paceStart) / (RUN.paceEnd - RUN.paceStart), 0, 1);
		zoom = clamp(zoom * input.zoom, 0.7, 2.3);
		const back = (6.6 + near * 3.2 + pace * 0.5) * zoom * (tall ? 1.8 : 1);
		const up = (3.3 + near * 1.3) * Math.pow(zoom, 0.85) * (tall ? 1.85 : 1);
		camX += (px * 0.62 - camX) * Math.min(1, dt * 5.5);
		wantPos.set(camX, up + py * 0.35, pz - back);
		wantLook.set(camX * 0.75 + px * 0.25, 1.25 + py * 0.3, pz + (tall ? 15 : 11));
		const want = (tall ? 68 : 56) + pace * (tall ? 6 : 9);
		fov += (want - fov) * Math.min(1, dt * 3);
		// the opening: a long lens down the road at him, the gate and the riders coming out of it behind; then round his side to the place behind him
		const k = smooth((clock - 0.5) / 2.5);
		if (k < 1 && !params.from) {
			const a = (1 - k) * Math.PI;
			const r = THREE.MathUtils.lerp(tall ? 14 : 9.5, back, k);
			wantPos.set(px + Math.sin(a) * r, THREE.MathUtils.lerp(1.5, up, k), pz - Math.cos(a) * r);
			wantLook.lerp(v2.set(px, 1.6, pz - 3), 1 - k);
			fov = THREE.MathUtils.lerp(tall ? 44 : 30, want, k);
		}
		camPos.copy(wantPos);
		camLook.copy(wantLook);
		// the beat of the gallop under the saddle
		camPos.y += Math.sin(horse.phase * Math.PI * 2) * 0.035 * (speed / RUN.paceEnd);
	};

	/** Caught: he pulls up, the riders ring him. */
	const caught = (dt: number) => {
		endT += dt;
		speed = Math.max(0, speed - 18 * dt);
		pz += speed * dt;
		py = Math.max(0, py - dt * 6);
		rear = speed < 6 && endT < 2 ? Math.sin(clamp((endT - 0.5) / 1.1, 0, 1) * Math.PI) * 0.75 : 0;
		lean = 0;
		const a = 2.5 + endT * 0.32;
		wantPos.set(px + Math.sin(a) * 11, 3.6, pz - Math.cos(a) * 11);
		wantLook.set(px, 1.5, pz + 1);
		camPos.lerp(wantPos, Math.min(1, dt * 2.2));
		camLook.lerp(wantLook, Math.min(1, dt * 4));
		if (endT > 3.2) finish(false);
	};

	/** The river: he reins in at the water and calls to it; the turtles rise; he crosses; they sink behind him. */
	const STOP_Z = RIVER_Z - 4.6;
	const FAR_Z = RIVER_Z + RIVER_W;
	let stopT = -1;
	let overT = -1;
	const bank = (dt: number) => {
		endT += dt;
		const view = ctx.view();
		const tall = view.aspect < 0.8;
		px += (0 - px) * Math.min(1, dt * 3);
		py = Math.max(0, py - dt * 6);
		lean = 0;
		if (stopT < 0) {
			// hard on the reins: the last of the road goes in a slide of sand
			const left = Math.max(0.05, STOP_Z - pz);
			speed = Math.min(speed, Math.sqrt(2 * 15 * left));
			pz += speed * dt;
			if (speed > 4) fx.dust(v1.set(px + (Math.random() - 0.5), 0.05, pz + 0.8), 2, DUST.bank);
			if (left < 0.35 || speed < 0.6) {
				stopT = endT;
				speed = 0;
				sound.play('gong', 0.7);
			}
			wantPos.set(px + 6.5, tall ? 3.4 : 2.6, pz - (tall ? 15 : 9.5));
			wantLook.set(px, 1.6, pz + 8);
		} else {
			const t = endT - stopT;
			rear = Math.sin(clamp(t / 1.0, 0, 1) * Math.PI) * 0.7;
			if (t > 0.5 && said === 0) {
				said = 1;
				calling = true;
				horse.rein(null);
				hud.set({ talk: { name: L('Jumong', '주몽'), line: L('I am the son of the great Haemosu, the lord of the sun!', '나는 태양의 주인, 위대한 해모수의 아들이다!') } });
			}
			if (t > 2.5 && said === 1) {
				said = 2;
				hud.set({ talk: { name: L('Jumong', '주몽'), line: L('Make way for me!', '길을 열어라!') } });
				sound.play('drum');
			}
			if (t > 3.0) {
				// the river answers: the turtles come up shell to shell from this bank to the other
				reach = Math.min(RIVER_W + 6, reach + dt * 30);
				const up = Math.min(scenery.turtles, Math.floor((reach / 1.5) * 2));
				while (turtlesUp < up) {
					const at = scenery.turtleAt(turtlesUp, v1);
					if (at) {
						if (turtlesUp % 2 === 0) fx.ring(at, 2.2, '#eaf6fa');
						if (turtlesUp % 3 === 0) fx.motes(at, 3, '#ffe9a0');
						if (turtlesUp % 5 === 0) sound.play('splash', 0.5);
					}
					turtlesUp++;
				}
			}
			if (t > 4.3 && !crossing) {
				crossing = true;
				calling = false;
				horse.rein(jumong.sockets.hand);
				hud.set({ talk: null });
				sound.music('jumong');
			}
			if (crossing && overT < 0) {
				speed = Math.min(11.5, speed + 9 * dt);
				pz += speed * dt;
				// up onto their backs, and down off them on the other side
				const on = smooth((pz - (RIVER_Z - 2.5)) / 2.5) * (1 - smooth((pz - FAR_Z) / 3));
				py = BRIDGE_Y * on;
				if (pz > RIVER_Z && pz < FAR_Z && Math.random() < dt * 14) fx.ring(v1.set(px + (Math.random() - 0.5) * 3, WATER_Y, pz - 1), 1.3, '#eaf6fa');
				if (pz > FAR_Z + 9) {
					overT = endT;
					sound.play('win');
				}
			}
			if (overT >= 0) {
				// across: he pulls up and turns to look at what he has left
				const t2 = endT - overT;
				speed = Math.max(0, speed - 12 * dt);
				pz += speed * dt;
				yaw += (2.55 - yaw) * Math.min(1, dt * 2.4);
				if (t2 > 3) finish(true);
			}
			// and they sink again behind him, so that no one can follow
			const gone = crossing ? pz - RIVER_Z - 7.5 : -10;
			scenery.bridge(reach, gone);
			const down = Math.min(scenery.turtles, Math.max(0, Math.floor((gone / 1.5) * 2)));
			while (turtlesDown < down) {
				const at = scenery.turtleAt(turtlesDown, v1);
				if (at && turtlesDown % 2 === 0) fx.ring(at, 1.8, '#d5ecf3');
				if (turtlesDown % 6 === 0) sound.play('splash', 0.35);
				turtlesDown++;
			}
			if (crossing && !packCalled && pz > RIVER_Z + 8) {
				packCalled = true;
				chase.close('bank', 0, RIVER_Z - 3.4);
			}
			if (!crossing) {
				// from over the water, looking back at him and at what is coming down the road
				const k = smooth((t - 2.6) / 1.6);
				wantPos.set(THREE.MathUtils.lerp(5.6, 17, k), THREE.MathUtils.lerp(tall ? 2.6 : 2.0, 8.5, k), THREE.MathUtils.lerp(RIVER_Z + (tall ? 11 : 6.5), RIVER_Z - 4, k));
				wantLook.set(0, THREE.MathUtils.lerp(1.75, 0, k), THREE.MathUtils.lerp(pz, RIVER_Z + 16, k));
			} else if (overT < 0) {
				// beside him over the water, the near bank and the riders on it falling behind
				wantPos.set(tall ? 20 : 15, tall ? 8 : 5.2, pz + 7);
				wantLook.set(0, 1.1, pz - 3);
			} else {
				// across: over his shoulder, the river he has crossed and the riders left on the other side of it
				wantPos.set(px - (tall ? 2.2 : 3.6), tall ? 3.4 : 2.5, pz + (tall ? 11 : 7.5));
				wantLook.set(px + (tall ? 0.4 : 1.3), 1.5, pz - 24);
				fov += ((tall ? 56 : 44) - fov) * Math.min(1, dt * 1.6);
			}
		}
		camPos.lerp(wantPos, Math.min(1, dt * (stopT < 0 ? 3.2 : 1.9)));
		camLook.lerp(wantLook, Math.min(1, dt * 3.2));
	};

	return {
		update(dt, t) {
			clock = t;
			readInput();
			if (act === 'ride') {
				step(s, course, ask, dt, events);
				speed = s.speed;
				px = laneX(s.x);
				pz = s.d;
				py = s.y;
				const side = dt > 0 ? (s.x - prevX) / dt : 0;
				prevX = s.x;
				lean += (clamp(-side / 5, -1, 1) - lean) * Math.min(1, dt * 12);
				yaw += (lean * 0.24 - yaw) * Math.min(1, dt * 9);
				const now = stretchAt(s.d).id;
				if (now !== stretch) {
					stretch = now;
					hud.toast(NAMES[now], 1700);
				}
				onEvents();
			}
			stumbleT = Math.max(0, stumbleT - dt);
			if (act === 'ride') rideCamera(dt);
			else if (act === 'caught') caught(dt);
			else if (act === 'bank') bank(dt);
			placeRider(dt);
			// the pack: behind him on the road; at the river they keep coming while he calls to it
			const lead = act === 'bank' && !packCalled ? Math.max(Math.min(s.gap, 9), s.gap - endT * 9) : s.gap;
			// behind the camera they are not drawn, except in the opening and at the end, when it looks back at them
			const behind = act === 'ride' && (clock > 3.2 || !!params.from) ? camPos.z - 7 : -Infinity;
			chase.update(dt, { d: pz, lane: s.lane, speed, gap: lead, level: act === 'ride' && s.level, sightZ: behind });
			// a struck rider comes apart as ink while he fades, and the ink is left behind on the road
			for (const r of chase.riders) {
				if (r.ink <= 0 || r.ink >= 1 || !r.horse.root.visible) continue;
				r.horse.seat.getWorldPosition(v1);
				v1.y += (Math.random() - 0.35) * 1.1;
				v1.z += (Math.random() - 0.5) * 1.8;
				fx.ink(v1, v2.set(0, 0.05, -1), 2);
			}
			flyArrow(dt);
			scenery.update(dt, t, pz);
			fx.update(dt);
			// their hooves, louder as they close
			rumble -= dt;
			if (rumble <= 0 && act !== 'over' && s.gap < 22) {
				rumble = 0.085 + Math.random() * 0.05;
				sound.tone(64 + Math.random() * 34, 0.08, 0.015 + 0.075 * (1 - s.gap / 22), 'noise', 0.5);
			}
			if (!camSet) {
				camSet = true;
				camPos.copy(wantPos);
				camLook.copy(wantLook);
			}
			camera.position.copy(camPos);
			camera.lookAt(camLook);
			fx.shake(camera);
			if (Math.abs(camera.fov - fov) > 0.05) {
				camera.fov = fov;
				camera.updateProjectionMatrix();
			}
			sun.follow(v1.set(0, 0, pz + 16));
			if (act !== 'over') showHud(dt);
		},
		debug() {
			return { act, seed: course.seed, d: Math.round(s.d * 10) / 10, lane: s.lane, y: Math.round(s.y * 100) / 100, speed: Math.round(speed * 10) / 10, gap: Math.round(s.gap * 10) / 10, level: s.level, arrows: s.arrows, grains: s.grains, of: course.grains, stumbles: s.stumbles, hits: s.hits, phase: s.phase, gait: horse.gait, pz: Math.round(pz * 10) / 10, riders: chase.riders.map((r) => Math.round((pz - r.z) * 10) / 10) };
		},
		dispose() {
			sound.music(null);
			horse.onStep = null;
			horse.dismount();
			jumong.dispose();
			horse.dispose();
			chase.dispose();
			scenery.dispose();
			fx.dispose();
			sun.dispose();
			arrow.removeFromParent();
			arrowGeo.dispose();
			headGeo.dispose();
			fletchGeo.dispose();
			arrowMat.dispose();
			featherMat.dispose();
		}
	};
}
