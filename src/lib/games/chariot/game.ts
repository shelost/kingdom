import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudState, type Text } from '../core/types';
import { daylight } from '../world/kit';
import { loadSite } from '../world/site';
import { makeActor } from '../cast/actor';
import type { Clip, Pose } from '../cast/moves';
import { BOLT, FLY, LIGHT, clearDid, heading, makeAir, makeStick, pilot, setDown, step, tilt, turnTo, type Pose as Spot } from './air';
import { CLOUD, COURSE, ISLES, PLACES, STORMS, YARD, aimAt, type Hoop } from './sky';
import { makeChariot } from './chariot';
import { hideSketch, makeSolid } from './solid';
import { makeBolts, makeHelps, makeHoops, makeSparks, makeStorms } from './show';
import { makeChart, type ChartState } from './chart';

/**
 * Haemosu's Chariot: the open world by air. The sun god's gold chariot, drawn by five dragons, flown
 * among the isles of the stage's Sky Palace. Free flight from the first frame; rings of light over
 * the palaces to find; and one errand, the Sun's Round, begun at the gold ring before Haemosu's gate.
 *
 * The flight and the rules are in `air.ts`, the layout of the sky in `sky.ts`, the model in
 * `chariot.ts`. This file is the scene: it reads the input, steps the rules, and shows what happened.
 */

/** The chariot is drawn larger than life: it is a god's, and it has to read from forty metres behind. */
const SCALE = 1.4;
/** Where a game begins: low over Haemosu's yard, flying east past the gold ring, the palace on the left hand. */
const START: Spot = { x: YARD.x - 70, y: YARD.y + 16, z: YARD.z + 36, yaw: Math.PI / 2 };
const HOME = PLACES[0].arrive;
/** Metres from the car to the camera. Far out is the whole archipelago, which a tall screen needs more room to hold. */
const ZOOM = { near: 16, far: 2600, farTall: 4600, start: 40 };

/** Standing in the car, a rein in each hand. */
const DRIVE: Pose = { wx: -0.82, wz: 0.1, we: 0.7, wt: 0.25, ox: -0.82, oz: 0.1, oe: 0.7, ot: 0.25, pitch: 0.07, hipW: -0.16, kneeW: 0.3, hipO: -0.16, kneeO: 0.3, bob: -0.03 };
/** The right hand flung forward: a sun-bolt loosed. */
const CAST: Clip = {
	dur: 0.26,
	keys: [
		[0, { wx: -0.82, we: 0.7, wz: 0.1 }],
		[0.35, { wx: -1.62, we: 0.05, wz: 0.2 }],
		[1, { wx: -0.82, we: 0.7, wz: 0.1 }]
	]
};

const GOLD = '#ffc23a';
/** The notes the rings ring, climbing as the round goes on: a five-note scale over two octaves and a half. */
const SCALE_NOTES = [0, 2, 4, 7, 9];
const note = (i: number): number => 392 * Math.pow(2, (SCALE_NOTES[i % 5] + 12 * Math.floor(i / 5)) / 12);

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const secs = (s: number): string => s.toFixed(1);

/** Free the texture maps of everything under a node (the shapes and the materials are left to their owner). */
function freeMaps(root: THREE.Object3D): void {
	root.traverse((o) => {
		const m = (o as THREE.Mesh).material;
		if (!m) return;
		for (const x of Array.isArray(m) ? m : [m]) for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose();
	});
}

const FWD = new THREE.Vector3();
const RIGHT = new THREE.Vector3();
const UPV = new THREE.Vector3(0, 1, 0);
const AT = new THREE.Vector3();
const V = new THREE.Vector3();
const AIM = { d: 0, off: 0, x: 0, y: 0, z: 0 };

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, hud, sound } = ctx;
	const quality = ctx.quality();

	/* ---- the sky: heaven's light, then the stage's Sky Palace under it */
	const sun = daylight(ctx, 'heaven', { shadow: quality === 'low' ? 90 : 170, fog: [900, 7000] });
	const site = await loadSite(ctx, 'skypalace', { year: 600, light: 'day' });
	const hidden = hideSketch(site.site.root);
	const solid = makeSolid(site.site.root, site.height);
	camera.far = 16000;
	camera.near = 0.5;
	camera.updateProjectionMatrix();

	/* ---- the chariot, and Haemosu in it */
	const chariot = makeChariot({ segments: quality === 'low' ? 22 : quality === 'high' ? 40 : 32, sides: quality === 'low' ? 6 : 8, shadows: quality !== 'low' });
	chariot.root.scale.setScalar(SCALE);
	chariot.root.rotation.order = 'YXZ';
	scene.add(chariot.root);
	const rider = makeActor('haemosu', { weapon: 'hip' });
	chariot.seat.add(rider.root);
	rider.stance(DRIVE);

	/* ---- what the rules look like */
	const hoops = makeHoops(scene);
	const storms = makeStorms(scene);
	const bolts = makeBolts(scene, BOLT.count);
	const helps = makeHelps(scene, quality === 'low' ? 18 : 34);
	const sparks = makeSparks(scene);

	/* ---- the state of play */
	const params = ctx.params;
	const from = PLACES.find((p) => p.id === params.at);
	const air = makeAir(from ? from.arrive : START);
	const stick = makeStick();
	const known = new Set(ctx.save.get<string[]>('found', []));
	PLACES.forEach((p, i) => {
		if (known.has(p.id)) air.found[i] = true;
	});
	let inverted = ctx.save.get('invert', false);
	let best = ctx.save.get('best', 0);
	/** A hand that flies by itself, for checks: `?pilot=1` flies the round, `?pilot=2` at a gallop. */
	const auto = params.pilot === '1' || params.pilot === '2';
	let ended = false;
	let trauma = 0;
	let windIn = 0;
	let sprayIn = 0;
	let tickAt = 99;
	let wasTurned = false;
	let greeted = false;
	let said = { struck: false, burned: false, missedAt: -9, shrugged: false };
	const struckBy = STORMS.map(() => false);

	/* ---- names over the places: a question mark until found */
	const placeText = (i: number): string => (air.found[i] ? ctx.t(PLACES[i].name.en, PLACES[i].name.ko) : '?');
	const names = PLACES.map((p, i) => {
		const h = p.hoop ?? COURSE.rings[0];
		return ctx.labels.add(new THREE.Vector3(h.x, h.y + h.r + 5, h.z), placeText(i), { kind: 'name', far: 6000 });
	});
	let lang = ctx.lang();

	/* ---- the camera: close behind the car, or far above the whole sky */
	const cam = { yaw: air.yaw, pitch: 0, dist: ZOOM.start, want: ZOOM.start, lookYaw: 0, lookPitch: 0, idle: 9, fov: 55, roll: 0 };
	const focus = new THREE.Vector3(air.x, air.y, air.z);
	// the size of the screen, asked for once a frame
	let screen = ctx.view();
	/** Small screens and fingers: the minimap goes up out of the thumbs' way, and the chart holds what the foot of the screen cannot. */
	let compact = false;
	const tall = (): boolean => screen.aspect < 1;
	if (tall()) cam.dist = cam.want = ZOOM.start * 1.35;
	const snap = (): void => {
		cam.yaw = air.yaw;
		cam.pitch = air.pitch;
		cam.lookYaw = cam.lookPitch = 0;
		focus.set(air.x, air.y, air.z);
	};
	const farthest = (): number => (tall() ? ZOOM.farTall : ZOOM.far);
	const zoomBy = (stepBy: number): void => {
		cam.want = clamp(cam.want * (stepBy > 0 ? 0.55 : 1.8), ZOOM.near, farthest());
	};

	/* ---- the chart */
	const jump = (id: string): void => {
		const i = PLACES.findIndex((p) => p.id === id);
		if (i < 0 || !air.found[i] || air.result !== '') return;
		if (air.on) {
			hud.toast(L('No jumps while the Sun’s Round is on', '해의 순행 중에는 건너뛸 수 없습니다'));
			return;
		}
		setDown(air, PLACES[i].arrive);
		snap();
		if (cam.want > 160) cam.want = tall() ? ZOOM.start * 1.35 : ZOOM.start;
		cam.dist = Math.min(cam.dist, 160);
		chart.setOpen(false);
		sound.play('select');
		hud.toast(PLACES[i].name);
	};
	const setInvert = (): void => {
		inverted = !inverted;
		ctx.save.set('invert', inverted);
		hudA = -1;
	};
	const chart = makeChart(ctx, {
		toggle: () => chart.setOpen(!chart.open),
		go: jump,
		zoom: zoomBy,
		invert: setInvert
	});
	const chartState: ChartState = { compact: false, thumbs: false, narrow: false, tall: false, low: false, w: 0, h: 0, inverted, storms: storms.at.map((s) => ({ x: s.x, z: s.z, open: false })) };

	/* ---- words */
	// what the words were last written from: numbers, so that no string is made in a frame where nothing changed
	let hudA = -1;
	let hudB = -1;
	let hudBest = -1;
	let hudResult = '?';
	const foundCount = (): number => {
		let n = 0;
		for (let i = 0; i < air.found.length; i++) if (air.found[i]) n++;
		return n;
	};
	const writeHud = (): void => {
		const rings = COURSE.rings.length - 1;
		const a = Math.round(air.light) + 1000 * Math.round(air.boost * 25) + 100000 * foundCount();
		const b = (air.on ? 1 : 0) + 2 * air.next + 64 * (inverted ? 1 : 0);
		if (a === hudA && b === hudB && best === hudBest && air.result === hudResult) return;
		hudA = a;
		hudB = b;
		hudBest = best;
		hudResult = air.result;
		const lines: HudState['lines'] = [{ label: L('Places', '찾은 곳'), value: `${foundCount()} / ${PLACES.length}` }];
		if (air.on) lines.push({ label: L('Rings', '고리'), value: `${air.next - 1} / ${rings}` });
		if (best > 0) lines.push({ label: L('Best round', '최고 기록'), value: L(`${secs(best)} s`, `${secs(best)}초`) });
		hud.set({
			title: air.on ? L('The Sun’s Round', '해의 순행') : null,
			sub: air.on ? L(`Ring ${Math.min(air.next, rings)} of ${rings}`, `고리 ${Math.min(air.next, rings)} / ${rings}`) : null,
			bars: [{ id: 'light', label: L('Light', '빛'), value: air.light, max: LIGHT.full, color: '#eab52c', side: 'left', sub: { value: air.boost * 100, max: 100, color: '#7fb9ea' } }],
			lines,
			actions: [
				{ id: 'places', label: L('Places', '가볼 곳'), key: 'M' },
				{ id: 'invert', label: inverted ? L('Up lifts the nose', '위로: 기수 올림') : L('Up drops the nose', '위로: 기수 내림'), on: inverted }
			]
		});
	};

	const finish = (): void => {
		if (ended || air.result === '') return;
		ended = true;
		chart.setOpen(false);
		const rings = COURSE.rings.length - 1;
		const n = foundCount();
		if (air.result === 'won') {
			const t = air.flown;
			const record = best <= 0 || t < best;
			if (record) {
				best = t;
				ctx.save.set('best', Math.round(t * 10) / 10);
			}
			const light = Math.round(air.light);
			sound.music('haemosu');
			ctx.end({
				won: true,
				title: L('The sky is on time', '하늘이 제때 돕니다'),
				text: L(
					`The Sun’s Round flown in ${secs(t)} s, with ${light} of the chariot’s light left. ${record ? 'A new best.' : `Best: ${secs(best)} s.`} Places found: ${n} of ${PLACES.length}.`,
					`해의 순행을 ${secs(t)}초에 마쳤습니다. 수레에 남은 빛 ${light}. ${record ? '새 기록입니다.' : `최고 기록 ${secs(best)}초.`} 찾은 곳 ${n} / ${PLACES.length}.`
				),
				score: L(`${secs(t)} s`, `${secs(t)}초`)
			});
			return;
		}
		const left = rings - (air.next - 1);
		const late = air.result === 'late';
		// set back at the gate; the places found are kept for the next flight
		setDown(air, HOME);
		snap();
		ctx.end({
			won: false,
			title: late ? L('The day ran late', '해가 늦었습니다') : L('The light went out', '빛이 꺼졌습니다'),
			text: late
				? L(
						`The time ran out with ${left} ${left === 1 ? 'ring' : 'rings'} still to fly. The chariot is set back at Haemosu’s gate, and the places you have found are kept.`,
						`고리 ${left}개를 남기고 시간이 다했습니다. 수레는 해모수궁 앞으로 돌아갔고, 찾은 곳은 그대로 남습니다.`
					)
				: L(
						`The thunderheads took the last of the chariot’s light, ${left} ${left === 1 ? 'ring' : 'rings'} short. The chariot is set back at Haemosu’s gate, and the places you have found are kept.`,
						`먹구름이 수레의 마지막 빛을 앗아 갔습니다. 남은 고리 ${left}개. 수레는 해모수궁 앞으로 돌아갔고, 찾은 곳은 그대로 남습니다.`
					),
			score: L(`${air.next - 1} / ${rings}`, `${air.next - 1} / ${rings}`)
		});
	};

	/** What the last step did, shown and sounded. */
	const happenings = (): void => {
		const d = air.did;
		heading(air, FWD);
		const vx = FWD.x * air.speed;
		const vy = FWD.y * air.speed;
		const vz = FWD.z * air.speed;
		if (d.began) {
			hud.banner(L('The Sun’s Round', '해의 순행'), 1600);
			hud.toast(L('Every ring in turn, then home through the gold one, before the time runs out.', '고리를 차례로 지나 금빛 고리로 돌아오십시오. 시간이 다하기 전에.'), 5200);
			sound.play('gong');
			sound.music('haemosu');
			hoops.burst(COURSE.rings[0]);
			sparks.burst(air.x, air.y, air.z, 36, GOLD, 34, 2, 0.9, vx * 0.5, vy * 0.5, vz * 0.5);
		} else if (d.ring >= 0) {
			const r = COURSE.rings[d.ring];
			hoops.burst(r);
			sparks.burst(r.x, r.y, r.z, 30, GOLD, 30, 1.8, 0.8, vx * 0.5, vy * 0.5, vz * 0.5);
			sound.play('bell');
			sound.tone(note(d.ring), 0.32, 0.07, 'triangle');
			chart.gain(`+${d.gave.toFixed(1)}`);
			if (air.on && air.next === COURSE.rings.length - 1) hud.toast(L('Home, through the gold ring at the gate', '이제 해모수궁 앞 금빛 고리로'), 3600);
		}
		if (d.lapsed) {
			hud.toast(L('No ring was taken, so the round is not begun. Come through the gold ring again when you are ready.', '고리를 하나도 지나지 못해 순행은 시작되지 않았습니다. 준비되면 금빛 고리를 다시 지나십시오.'), 5200);
			sound.music(null);
			sound.tone(330, 0.5, 0.06, 'triangle', 0.6);
		}
		if (d.missed && air.clock - said.missedAt > 4) {
			said.missedAt = air.clock;
			hud.toast(L('Wide of the ring: come round again', '고리를 빗나갔습니다. 돌아서 다시 지나십시오'));
			sound.play('bad', 0.6);
		}
		if (d.place >= 0) {
			const p = PLACES[d.place];
			if (p.hoop) hoops.burst(p.hoop, '#0f9c8c');
			sparks.burst(air.x, air.y, air.z, 30, '#35c7b3', 30, 1.8, 0.9, vx * 0.5, vy * 0.5, vz * 0.5);
			hud.banner(p.name, 1700);
			hud.toast(p.note, 6500);
			sound.play('good');
			sound.play('bell', 0.7);
			names[d.place].set(placeText(d.place));
			ctx.save.set(
				'found',
				PLACES.filter((_, i) => air.found[i]).map((q) => q.id)
			);
		}
		if (d.struck >= 0) {
			trauma = Math.min(1, trauma + 0.8);
			rider.flash('#c9b8ff', 0.3);
			sparks.burst(air.x, air.y, air.z, 26, '#2a1c66', 26, 2.2, 0.7, vx * 0.6, vy * 0.6, vz * 0.6);
			sound.play('heavy');
			sound.tone(2400, 0.28, 0.1, 'noise', 0.2);
			ctx.labels.pop(AT.set(air.x, air.y + 5, air.z), `−${LIGHT.strike}`, '#5a3df0');
			if (!said.struck) {
				said.struck = true;
				hud.toast(L('Lightning takes the chariot’s light. Watch a thunderhead swell before it strikes; a roll shrugs one strike off.', '벼락이 수레의 빛을 앗아 갑니다. 먹구름이 부풀면 곧 칩니다. 구르면 한 번은 흘립니다.'), 6000);
			}
		}
		if (d.shrugged >= 0) {
			sparks.burst(air.x, air.y, air.z, 18, GOLD, 22, 1.6, 0.5, vx * 0.6, vy * 0.6, vz * 0.6);
			sound.play('clash');
			if (!said.shrugged) {
				said.shrugged = true;
				hud.toast(L('Rolled clear of the strike', '굴러서 벼락을 흘렸습니다'));
			}
		}
		if (d.clouded >= 0) {
			trauma = Math.min(1, trauma + 0.45);
			sound.play('bad');
			ctx.labels.pop(AT.set(air.x, air.y + 5, air.z), `−${LIGHT.cloud}`, '#5a3df0');
		}
		if (d.burned >= 0) {
			const s = storms.at[d.burned];
			sparks.burst(s.x, s.y, s.z, 60, GOLD, 60, 4, 1.1);
			sound.tone(880, 0.34, 0.08, 'triangle', 1.6);
			sound.play('good', 0.6);
			if (!said.burned) {
				said.burned = true;
				hud.toast(L('The sun-bolt burns the thunderhead open: for a few breaths it can do no harm', '햇살이 먹구름을 뚫었습니다. 잠시 동안은 해치지 못합니다'), 4200);
			}
		}
		if (d.scraped > 0) {
			trauma = Math.min(1, trauma + (d.walled ? 0.5 : 0.25));
			sparks.burst(air.x, air.y - 3, air.z, d.walled ? 20 : 10, GOLD, 16, 1.2, 0.5, vx * 0.7, vy * 0.7, vz * 0.7);
			sound.play('stone', d.walled ? 1 : 0.5);
			ctx.labels.pop(AT.set(air.x, air.y + 5, air.z), `−${d.scraped}`, '#b06a10');
		}
		if (d.rolled) sound.tone(420, 0.4, 0.05, 'noise', 3);
		if (d.surged) {
			sound.tone(220, 0.55, 0.07, 'noise', 3.2);
			sparks.burst(air.x - FWD.x * 4, air.y - FWD.y * 4, air.z - FWD.z * 4, 14, GOLD, 12, 1.5, 0.6, vx * 0.4, vy * 0.4, vz * 0.4);
		}
		if (d.fired) {
			sound.tone(1500, 0.14, 0.045, 'sawtooth', 0.35);
			rider.play(CAST);
		}
		if (d.turned && !wasTurned) hud.toast(L('The sky ends here: the dragons turn for home', '하늘 끝입니다. 용들이 돌아섭니다'), 3200);
		wasTurned = d.turned;
		for (const b of air.bolts) {
			if (!b.end) continue;
			if (b.end !== 3) sparks.burst(b.x, b.y, b.z, b.end === 1 ? 22 : 8, '#ff9a1a', 18, 1.6, 0.5);
			b.end = 0;
		}
		// thunder from a strike that missed, by how near it was
		for (let i = 0; i < storms.at.length; i++) {
			const s = storms.at[i];
			if (s.strike && !struckBy[i]) {
				const far = Math.hypot(s.x - air.x, s.y - air.y, s.z - air.z);
				if (far < 520) sound.tone(95, 0.7, 0.11 * (1 - far / 520), 'noise', 0.5);
			}
			struckBy[i] = s.strike;
		}
	};

	/** The reins, from the keys or the thumb. */
	const reins = (): void => {
		const m = input.move;
		stick.x = m.x;
		// up on the stick drops the nose, as in a flying game, unless it is turned over
		stick.y = inverted ? m.y : -m.y;
		stick.bolt = input.held('a');
		stick.brake = input.held('b');
		stick.roll = input.pressed('c');
		stick.boost = input.held('d');
	};

	/** After the end: a wide slow turn round Haemosu's isle, behind the result card. */
	const idle = (): void => {
		const isle = ISLES.haemosu;
		const at = Math.atan2(air.x - isle.x, air.z - isle.z) + 0.5;
		const tx = isle.x + Math.sin(at) * 330;
		const tz = isle.z + Math.cos(at) * 330;
		const off = turnTo(air.yaw, Math.atan2(tx - air.x, tz - air.z));
		const climb = Math.atan2(isle.top + 70 - air.y, 200);
		stick.x = clamp(-off * 1.4, -0.7, 0.7);
		stick.y = clamp(climb / FLY.up, -0.5, 0.5);
		stick.bolt = stick.brake = stick.roll = stick.boost = false;
	};

	const view = (dt: number, live: boolean): void => {
		// zoom and look
		// the whole sky is a long way back: a turn of the wheel counts for more here than it would on the ground
		if (input.zoom !== 1) cam.want = clamp(cam.want * Math.pow(input.zoom, 1.8), ZOOM.near, farthest());
		cam.dist += (cam.want - cam.dist) * Math.min(1, dt * 7);
		const far = smooth((cam.dist - 90) / 430);
		const look = input.look;
		if (look.dx || look.dy) {
			cam.lookYaw -= look.dx * 0.005;
			cam.lookPitch = clamp(cam.lookPitch + look.dy * 0.004, -0.7, 1.1);
			cam.idle = 0;
		} else cam.idle += dt;
		// close behind, a look to the side drifts back; far above, it stays where it was put
		if (cam.idle > 1.5 && far < 0.5 && live) {
			const back = Math.exp(-dt * 2.6);
			cam.lookYaw *= back;
			cam.lookPitch *= back;
		}
		const lag = 1 - Math.exp(-dt * 3.4);
		cam.yaw += turnTo(cam.yaw, air.yaw) * lag;
		cam.pitch += (air.pitch - cam.pitch) * lag;
		cam.roll += (-air.bank * 0.2 * (1 - far) - cam.roll) * Math.min(1, dt * 5);

		heading(air, FWD);
		const ahead = 11 * (1 - far);
		AT.set(air.x + FWD.x * ahead, air.y + FWD.y * ahead + 3.5 * (1 - far), air.z + FWD.z * ahead);
		if (dt > 0) focus.lerp(AT, 1 - Math.exp(-dt * 9));
		else focus.copy(AT);

		// from behind the car, or from the south looking north as the chart does
		const near = cam.yaw + Math.PI;
		const yaw = near + turnTo(near, 0) * far + cam.lookYaw;
		const lift = clamp((0.25 - cam.pitch * 0.7) * (1 - far) + 1.12 * far + cam.lookPitch, -0.75, 1.5);
		const cl = Math.cos(lift);
		camera.position.set(focus.x + Math.sin(yaw) * cl * cam.dist, focus.y + Math.sin(lift) * cam.dist, focus.z + Math.cos(yaw) * cl * cam.dist);
		const floor = Math.max(solid.ground(camera.position.x, camera.position.z), CLOUD) + 2.5;
		if (camera.position.y < floor) camera.position.y = floor;
		camera.lookAt(focus);
		camera.rotateZ(cam.roll);
		if (trauma > 0.001) {
			const k = trauma * trauma * cam.dist * 0.012;
			const t = air.clock * 60;
			camera.position.x += Math.sin(t * 1.52) * k;
			camera.position.y += Math.sin(t * 1.9 + 1.3) * k;
			camera.rotateZ(Math.sin(t * 1.28 + 0.7) * trauma * trauma * 0.02);
			trauma = Math.max(0, trauma - dt * 2.2);
		}
		const wide = tall() ? 66 : 55;
		const fov = wide + (air.boosting ? 12 : 0) + clamp((air.speed - FLY.cruise) / 46, -0.5, 1) * 4;
		cam.fov += (fov - cam.fov) * Math.min(1, dt * 4);
		const near2 = clamp(cam.dist * 0.02, 0.5, 8);
		if (Math.abs(camera.fov - cam.fov) > 0.01 || Math.abs(camera.near - near2) > 0.01) {
			camera.fov = cam.fov;
			camera.near = near2;
			camera.updateProjectionMatrix();
		}
		helps.pin.material.opacity = far;
		helps.pin.visible = far > 0.02;
		helps.pin.position.set(air.x, air.y, air.z);
	};

	/** The ring to fly next, or null when there is none. */
	const target = (): Hoop | null => (air.result !== '' ? null : COURSE.rings[air.on ? air.next : 0]);

	const guide = (): boolean => {
		const h = target();
		const v = screen;
		if (!h || chart.open) {
			helps.mark.visible = false;
			chart.arrow(false);
			return false;
		}
		// where the nose is pointing on the ring's plane: the mark is gold when that is inside the ring
		heading(air, FWD);
		const hit = aimAt(h, air.x, air.y, air.z, FWD.x, FWD.y, FWD.z, AIM);
		const lined = !!hit && AIM.off < h.r * 0.92 && AIM.d < 900;
		helps.mark.visible = !!hit && AIM.d > 20 && AIM.d < 900 && AIM.off < h.r * 4;
		if (helps.mark.visible) {
			helps.mark.position.set(AIM.x, AIM.y, AIM.z);
			helps.mark.material.color.set(lined ? '#ffd24a' : '#ffffff');
		}
		// an arrow at the edge of the screen when the ring is out of view
		V.set(h.x, h.y, h.z).project(camera);
		const behind = V.z > 1;
		let x = behind ? -V.x : V.x;
		let y = behind ? -V.y : V.y;
		if (!behind && Math.abs(x) < 0.84 && Math.abs(y) < 0.8) chart.arrow(false);
		else {
			const len = Math.hypot(x, y) || 1;
			x /= len;
			y /= len;
			const far = Math.round(Math.hypot(h.x - air.x, h.y - air.y, h.z - air.z));
			// kept inside the part of the screen that the shell's bars, lines and buttons, the thumbs and the minimap leave free
			const upright = v.aspect < 1;
			const left = 44;
			const right = compact && !upright ? v.w - 215 : v.w - 44;
			const top = compact && !upright ? Math.min(160, v.h * 0.5) : Math.min(190, v.h * 0.3);
			const foot = !compact ? v.h - 215 : upright ? v.h - 380 : v.h - 105;
			const halfY = Math.max(10, (foot - top) / 2);
			chart.arrow(true, (left + right) / 2 + (x * (right - left)) / 2, (top + foot) / 2 - y * halfY, Math.atan2(x, y), far);
		}
		return lined;
	};

	const show = (dt: number, t: number, live: boolean): void => {
		// the chariot: where it is, how it lies, and how hard the team is working
		const root = chariot.root;
		root.position.set(air.x, air.y - 0.6, air.z);
		root.rotation.set(-air.pitch, air.yaw, tilt(air));
		rider.update(dt, { speed: 0 });
		root.updateMatrixWorld(true);
		chariot.car.worldToLocal(rider.sockets.off.getWorldPosition(V));
		chariot.hands[0].copy(V);
		chariot.car.worldToLocal(rider.sockets.hand.getWorldPosition(V));
		chariot.hands[1].copy(V);
		chariot.update(live ? dt : 0, { speed: air.speed, turn: air.turn / FLY.turn, climb: air.pitch / FLY.up, surge: air.boosting ? 1 : 0, shine: air.light / LIGHT.full });

		heading(air, FWD);
		RIGHT.set(-Math.cos(air.yaw), 0, Math.sin(air.yaw));
		const light = air.light / LIGHT.full;
		helps.glow.position.set(air.x, air.y + 1, air.z);
		helps.glow.scale.setScalar(16 + 16 * light);
		helps.glow.material.opacity = 0.18 + 0.5 * light;
		const under = Math.max(solid.ground(air.x, air.z), CLOUD + 1.2);
		const height = Math.max(0, air.y - under);
		helps.shade.position.set(air.x, under + 0.4, air.z);
		helps.shade.scale.setScalar(7 + height * 0.05);
		helps.shade.material.opacity = clamp(1 - height / 320, 0.15, 0.7);
		if (live) helps.wind(dt, AT.set(air.x, air.y, air.z), RIGHT, UPV, FWD, air.speed);

		storms.update(air, live ? dt : 0);
		bolts.update(air);
		sparks.update(dt);
		// a trail of gold at a gallop, and spray where the car rides the cloud
		if (live) {
			sprayIn -= dt;
			if (sprayIn <= 0) {
				sprayIn = 0.045;
				if (air.boosting) sparks.burst(air.x - FWD.x * 3, air.y - FWD.y * 3 - 1, air.z - FWD.z * 3, 2, GOLD, 5, 1.5, 0.55, FWD.x * air.speed * 0.25, FWD.y * air.speed * 0.25, FWD.z * air.speed * 0.25);
				if (air.y < CLOUD + FLY.floor + 5) sparks.burst(air.x, CLOUD + 2.5, air.z, 2, '#c3d0e6', 9, 4, 1, FWD.x * air.speed * 0.5, 2, FWD.z * air.speed * 0.5);
			}
			// the wind: a breath of noise on each beat of the dragons' swimming
			windIn -= dt;
			if (windIn <= 0) {
				const k = clamp((air.speed - FLY.slow) / (FLY.fast - FLY.slow), 0, 1);
				windIn = 0.6 - 0.28 * k;
				sound.tone(240 + air.speed * 3.2, 0.46, 0.012 + 0.024 * k, 'noise', 0.7);
			}
		}
		const lined = guide();
		hoops.update(air, t, lined);
	};

	const update = (dt: number, t: number): void => {
		screen = ctx.view();
		compact = screen.touch || screen.coarse || screen.w < 720 || screen.h < 480;
		if (ctx.lang() !== lang) {
			lang = ctx.lang();
			names.forEach((n, i) => n.set(placeText(i)));
		}
		if (input.keyPressed('KeyM')) chart.setOpen(!chart.open);
		if (input.keyPressed('Equal') || input.keyPressed('NumpadAdd')) zoomBy(1);
		if (input.keyPressed('Minus') || input.keyPressed('NumpadSubtract')) zoomBy(-1);

		// the chart stops the sky while it is read
		const live = !chart.open && dt > 0;
		if (live && !greeted) {
			// the first words, once the title card is away
			greeted = true;
			hud.toast(L('Fly where you like. The gold ring before Haemosu’s gate begins the Sun’s Round.', '마음껏 나십시오. 해모수궁 앞 금빛 고리를 지나면 해의 순행이 시작됩니다.'), 8000);
		}
		if (live) {
			clearDid(air.did);
			if (ended) idle();
			else if (auto) pilot(air, stick, params.pilot === '2');
			else reins();
			step(air, stick, dt, solid);
			happenings();
			finish();
		}

		view(dt, live);
		show(dt, t, live);

		// the clock of the round, and a tick for each of its last seconds
		if (air.on) {
			const rings = COURSE.rings.length - 1;
			chart.clock(true, air.time, Math.min(air.next, rings), rings, air.time < 6);
			const whole = Math.ceil(air.time);
			if (whole < tickAt && whole <= 5 && live) sound.play('tick');
			tickAt = whole;
		} else {
			chart.clock(false);
			tickAt = 99;
		}

		const v = screen;
		chartState.compact = compact;
		chartState.thumbs = v.coarse || v.touch;
		chartState.narrow = v.w < 560;
		chartState.tall = v.aspect < 1;
		chartState.low = v.h < 520;
		chartState.w = v.w;
		chartState.h = v.h;
		chartState.inverted = inverted;
		for (let i = 0; i < storms.at.length; i++) {
			const s = storms.at[i];
			const spot = chartState.storms[i];
			spot.x = s.x;
			spot.z = s.z;
			spot.open = s.open;
		}
		chart.update(air, dt, chartState);
		writeHud();

		sun.follow(AT.set(air.x, air.y, air.z));
		site.tick(t, dt, camera);
	};

	// one still frame before the first: the title card stands over the chariot in its yard, not over an unplaced camera
	update(0, 0);

	const said0 = said;
	return {
		update,
		act(id, arg) {
			if (id === 'places') chart.setOpen(!chart.open);
			else if (id === 'invert') setInvert();
			else if (id === 'go' && typeof arg === 'string') jump(arg);
			else if (id === 'zoom') zoomBy(Number(arg) || 1);
			else if (id === 'look' && typeof arg === 'string') {
				// for checks: `act('look', 'yaw,pitch,distance')` holds the camera off to one side
				const [y, p, d] = arg.split(',').map(Number);
				cam.lookYaw = y || 0;
				cam.lookPitch = p || 0;
				if (d) cam.want = cam.dist = d;
				cam.idle = -1e6;
			}
		},
		debug: () => ({
			at: [Math.round(air.x), Math.round(air.y), Math.round(air.z)],
			yaw: +air.yaw.toFixed(3),
			pitch: +air.pitch.toFixed(3),
			bank: +air.bank.toFixed(3),
			roll: +air.roll.toFixed(2),
			tilt: +tilt(air).toFixed(2),
			speed: +air.speed.toFixed(1),
			boost: +air.boost.toFixed(2),
			light: Math.round(air.light),
			round: { on: air.on, next: air.next, of: COURSE.rings.length - 1, time: +air.time.toFixed(1), flown: +air.flown.toFixed(1), result: air.result },
			nextRing: target(),
			found: PLACES.filter((_, i) => air.found[i]).map((p) => p.id),
			storms: storms.at.map((s) => ({ x: Math.round(s.x), y: Math.round(s.y), z: Math.round(s.z), charge: +s.charge.toFixed(2), strike: s.strike, open: s.open })),
			chart: chart.open,
			camera: { dist: Math.round(cam.dist), fov: Math.round(cam.fov) },
			inverted,
			best,
			sketchHidden: hidden,
			roofCells: solid.roofed,
			ground: Math.round(solid.ground(air.x, air.z)),
			said: said0
		}),
		dispose() {
			for (const n of names) n.remove();
			chart.dispose();
			// the kit's actor frees the shapes of what a figure wears, but a relic's relief map is drawn afresh for
			// each figure and left behind: the Dragon Sword on his hip would cost one texture every game
			for (const socket of Object.values(rider.sockets)) freeMaps(socket);
			rider.dispose();
			chariot.dispose();
			hoops.dispose();
			storms.dispose();
			bolts.dispose();
			helps.dispose();
			sparks.dispose();
			site.dispose();
			sun.dispose();
			said = { struck: false, burned: false, missedAt: -9, shrugged: false };
		}
	};
}
