import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudState } from '../core/types';
import { daylight } from '../world/kit';
import { makeActor } from '../cast/actor';
import type { Pose } from '../cast/moves';
import {
	FOGS,
	HARBOUR,
	HOME,
	HULL,
	HUNT,
	PLACES,
	SAIL,
	SHIP,
	SIGHT,
	WIND,
	clearDid,
	elev,
	elevAt,
	fogAt,
	jump,
	makeSea,
	pilot,
	setBack,
	step,
	turnTo,
	type Sea,
	type Stick
} from './sea';
import { makeWater, makeWorld } from './world';
import { makeBoat } from './boat';
import { makeChart, type ChartState } from './chart';
import { makeSpray } from './spray';

/**
 * Chunchu's Ship: the open world at sea. 648: Kim Chunchu, home from Tang, slips away from the great
 * ship in a fishing boat while On Gunhae sits on its deck in his high cap and robes. Sail where you
 * will among the islands and the fog; Goguryeo's patrols row their beats with their cones of sight
 * drawn on the water; the errand is home, to the harbour under Danghang.
 *
 * The sailing, the sight and the hunt are in `sea.ts`, the look of the sea in `world.ts`, the boat
 * in `boat.ts`, the minimap and chart in `chart.ts`. This file reads the input, steps the rules and
 * shows what happened.
 */

const ZOOM = { near: 9, far: 4600, start: 30 };
/** Seated at the steering oar, both hands on its loom. */
const STEER: Pose = { hipW: -1.5, hipO: -1.5, kneeW: 2.25, kneeO: 2.25, splay: 0.55, bob: -0.74, pitch: 0.1, wx: -0.95, we: 0.75, wt: 0.4, wz: 0.12, ox: -0.75, oe: 0.9, ot: 0.5, oz: 0.12, ty: -0.25 };
/** Seated on the great ship's deck, hands on the knees, looking out. */
const SEATED: Pose = { hipW: -1.5, hipO: -1.5, kneeW: 2.25, kneeO: 2.25, splay: 0.55, bob: -0.74, pitch: 0.04, wx: -0.35, we: 0.9, wt: 0.5, wz: 0.1, ox: -0.35, oe: 0.9, ot: 0.5, oz: 0.1 };

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const smooth = (t: number): number => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const clockText = (s: number): string => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** A relic's maps are not freed by the actor's own dispose (the chariot found this): free them first. */
function freeMaps(root: THREE.Object3D): void {
	root.traverse((o) => {
		const m = (o as THREE.Mesh).material;
		if (!m) return;
		for (const x of Array.isArray(m) ? m : [m]) for (const v of Object.values(x)) if (v instanceof THREE.Texture) v.dispose();
	});
}

/** A round marker drawn on a canvas, for the pins over the boat and the patrols from far off. */
function pinTexture(fill: string): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d')!;
	g.beginPath();
	g.arc(32, 32, 22, 0, Math.PI * 2);
	g.fillStyle = fill;
	g.fill();
	g.lineWidth = 6;
	g.strokeStyle = '#ffffff';
	g.stroke();
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

const FWD = new THREE.Vector3();
const AT = new THREE.Vector3();
const V = new THREE.Vector3();

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, hud, sound } = ctx;
	const quality = ctx.quality();
	const params = ctx.params;

	/* ---- dawn over the western sea: the sun comes up over Silla, ahead of the boat */
	const sun = daylight(ctx, 'dawn', { shadow: quality === 'low' ? 45 : 70, fog: [700, 6500] });
	const fog = scene.fog as THREE.Fog;
	const water = makeWater(scene, sun.look, sun.dir);
	const world = makeWorld(scene, quality);
	camera.far = 16000;
	camera.near = 0.5;
	camera.updateProjectionMatrix();

	/* ---- the small boat, and Chunchu at her steering oar without his high cap */
	const boat = makeBoat();
	scene.add(boat.root);
	const chunchu = makeActor('chunchu', { weapon: 'none' });
	boat.seat.add(chunchu.root);
	chunchu.stance(STEER);
	// the cap is on On Gunhae's head tonight
	for (const c of chunchu.sockets.head.children) c.visible = false;

	/* ---- On Gunhae on the great ship's deck, in Chunchu's cap and robes */
	const gunhae = makeActor('chunchu', { weapon: 'none', seed: 7 });
	world.deck.add(gunhae.root);
	gunhae.root.position.set(0, 1.58, 4);
	gunhae.root.rotation.y = Math.PI / 2;
	gunhae.stance(SEATED);

	const spray = makeSpray(scene);

	/* ---- pins over the boat and the patrols, for the far view */
	const pinGold = pinTexture('#f2b21f');
	const pinRed = pinTexture('#b3241a');
	const pinMat = new THREE.SpriteMaterial({ map: pinGold, depthTest: false, depthWrite: false, sizeAttenuation: false, transparent: true });
	const redMat = new THREE.SpriteMaterial({ map: pinRed, depthTest: false, depthWrite: false, sizeAttenuation: false, transparent: true });
	const pin = new THREE.Sprite(pinMat);
	pin.scale.setScalar(0.035);
	pin.renderOrder = 10;
	scene.add(pin);
	const reds = [0, 1, 2, 3, 4].map(() => {
		const s = new THREE.Sprite(redMat);
		s.scale.setScalar(0.022);
		s.renderOrder = 10;
		scene.add(s);
		return s;
	});

	/* ---- the state of play */
	const sea = makeSea();
	const stick: Stick = { steer: 0, sail: 0 };
	const auto = params.auto === '1';
	const from = PLACES.findIndex((p) => p.id === params.at);
	if (from >= 0 && from !== HOME) {
		sea.reached[from] = true;
		jump(sea, from);
	}
	const known = new Set(ctx.save.get<string[]>('journal', []));
	const knownList = (): boolean[] => PLACES.map((p, i) => known.has(p.id) || sea.reached[i]);
	let best = ctx.save.get('best', 0);
	let ended = false;
	let sunkT = -1;
	let windIn = 0;
	let wakeIn = 0;
	let trauma = 0;
	const said = { fog: false, edge: false, aground: -9, seen: false };

	/* ---- names over the places: a question mark until reached, except home */
	const placeText = (i: number): string => (i === HOME || known.has(PLACES[i].id) || sea.reached[i] ? ctx.t(PLACES[i].name.en, PLACES[i].name.ko) : '?');
	const names = PLACES.map((p, i) => ctx.labels.add(new THREE.Vector3(p.x, i === 0 ? 26 : 16, p.z), placeText(i), { kind: 'name', far: 1800 }));
	let lang = ctx.lang();
	const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

	/* ---- the camera: behind the boat, or far over the whole sea */
	const cam = { yaw: sea.boat.yaw, dist: ZOOM.start, want: ZOOM.start, lookYaw: 0, lookPitch: 0, idle: 9, fov: 55, view: sea.boat.yaw + Math.PI };
	const focus = new THREE.Vector3(sea.boat.x, 2, sea.boat.z);
	const tall = (): boolean => ctx.view().aspect < 1;
	if (tall()) cam.dist = cam.want = ZOOM.start * 1.35;
	const snap = (): void => {
		cam.yaw = sea.boat.yaw;
		cam.lookYaw = cam.lookPitch = 0;
		focus.set(sea.boat.x, 2, sea.boat.z);
	};
	const zoomBy = (s: number): void => {
		cam.want = clamp(cam.want * (s > 0 ? 0.55 : 1.8), ZOOM.near, ZOOM.far);
	};

	/* ---- the chart */
	const go = (i: number): void => {
		const r = jump(sea, i);
		if (r === 'seen') {
			hud.toast(L('Not while a patrol has you in sight', '순라선의 눈에 든 동안에는 안 됩니다'));
			sound.play('bad', 0.6);
			return;
		}
		if (r !== 'ok') return;
		snap();
		if (cam.want > 160) cam.want = tall() ? ZOOM.start * 1.35 : ZOOM.start;
		cam.dist = Math.min(cam.dist, 160);
		chart.setOpen(false);
		sound.play('select');
		hud.toast(PLACES[i].name);
	};
	const chart = makeChart(ctx, { toggle: () => chart.setOpen(!chart.open), go, zoom: zoomBy });
	const chartState: ChartState = { compact: false, thumbs: false, narrow: false, tall: false, low: false, w: 0, h: 0, known: knownList(), spied: sea.patrols.map(() => false), view: 0 };

	/** Which patrols she can see from her boat: near enough, and not behind land or in fog. */
	const spy = (): void => {
		const b = sea.boat;
		sea.patrols.forEach((p, i) => {
			const d = Math.hypot(p.x - b.x, p.z - b.z);
			let ok = d < 950 || p.state === 'crowd';
			if (ok && d > SIGHT.blind && (b.fog >= 0 || fogAt(p.x, p.z) >= 0)) ok = false;
			if (ok && p.state !== 'crowd') {
				const n = Math.ceil(d / 10);
				for (let k = 1; k < n; k++) {
					const x = b.x + ((p.x - b.x) * k) / n;
					const z = b.z + ((p.z - b.z) * k) / n;
					if (elev(x, z) > SIGHT.wall + 6) {
						ok = false;
						break;
					}
				}
			}
			chartState.spied[i] = ok || p.state === 'chase';
		});
	};

	/* ---- words */
	let hudKey = -1;
	const writeHud = (compact: boolean): void => {
		const b = sea.boat;
		let placesN = 0;
		for (let i = 0; i < PLACES.length; i++) if (sea.reached[i] || known.has(PLACES[i].id)) placesN++;
		const sailPct = Math.round(b.sail * 10) * 10;
		const prompt =
			sea.result !== ''
				? null
				: sea.grip > 0.05
					? { text: L('Hooks in her rail! Crowd on sail and pull clear', '갈고리가 뱃전에 걸렸습니다! 돛을 펴고 떨어지십시오') }
					: sea.hunted
						? { text: L('Hunted: run across the wind, into fog, or over a shoal', '쫓기고 있습니다: 바람을 가로질러, 안개 속으로, 여울 너머로') }
						: sea.seen
							? { text: L('A lookout has seen something: take in sail, or get behind land', '망꾼이 무언가를 보았습니다: 돛을 줄이거나 섬 뒤로') }
							: b.fog >= 0
								? { text: L('In the fog: no lookout can see you', '안개 속: 어떤 망꾼도 당신을 못 봅니다') }
								: null;
		const ask = sea.result !== '' ? 0 : sea.grip > 0.05 ? 1 : sea.hunted ? 2 : sea.seen ? 3 : b.fog >= 0 ? 4 : 5;
		const key = b.planks + sailPct * 10 + placesN * 2000 + (compact ? 40000 : 0) + (sea.phase === 'crowd' ? 80000 : 0) + ask * 200000 + (sea.result === '' ? 0 : 2e6) + best * 1e7;
		if (key === hudKey) return;
		hudKey = key;
		const lines: HudState['lines'] = [
			{ label: L('Sail', '돛'), value: `${sailPct}%` },
			{ label: L('Places', '닿은 곳'), value: `${placesN} / ${PLACES.length}` }
		];
		if (best > 0) lines.push({ label: L('Best crossing', '최고 기록'), value: clockText(best) });
		hud.set({
			title: L('Home to Silla', '신라로'),
			sub: sea.phase === 'crowd' ? L('Slip away while they look at the great ship', '큰 배에 눈이 쏠린 사이 빠져나가십시오') : L('To Danghang, in the bay on the Silla coast', '신라 해안의 만, 당항성으로'),
			bars: [{ id: 'hull', label: L('Planks', '널판'), value: b.planks, max: HULL.planks, color: '#c98a2e', side: 'left' }],
			lines,
			prompt,
			actions: compact
				? []
				: [
						{ id: 'places', label: L('Chart', '해도'), key: 'M' },
						{ id: 'sail', arg: 1, label: L('Sail +', '돛 +'), key: 'W' },
						{ id: 'sail', arg: -1, label: L('Sail −', '돛 −'), key: 'S' }
					]
		});
	};

	const finish = (): void => {
		if (ended || sea.result === '') return;
		ended = true;
		chart.setOpen(false);
		const b = sea.boat;
		const n = knownList().filter(Boolean).length;
		if (sea.result === 'won') {
			const t = sea.clock;
			const record = best <= 0 || t < best;
			if (record) {
				best = Math.round(t);
				ctx.save.set('best', best);
			}
			sound.music('chunchu');
			ctx.end({
				won: true,
				title: L('Home', '귀환'),
				text: L(
					`Chunchu comes into Danghang in ${clockText(t)}, with ${b.planks} of ${HULL.planks} planks sound. ${record ? 'A new best.' : `Best: ${clockText(best)}.`} Places reached: ${n} of ${PLACES.length}. On Gunhae did not come home. Queen Jinduk mourned him, named him Deachan, and rewarded his children.`,
					`춘추가 ${clockText(t)} 만에 당항성에 닿았습니다. 성한 널판 ${b.planks} / ${HULL.planks}. ${record ? '새 기록입니다.' : `최고 기록 ${clockText(best)}.`} 닿은 곳 ${n} / ${PLACES.length}. 온군해는 돌아오지 못했습니다. 진덕여왕은 그를 슬퍼하여 대아찬을 추증하고 자손에게 상을 내렸습니다.`
				),
				score: clockText(t)
			});
			return;
		}
		const left = Math.round(Math.hypot(HARBOUR.x - b.x, HARBOUR.z - b.z));
		const taken = sea.result === 'taken';
		setBack(sea);
		snap();
		ctx.end({
			won: false,
			title: taken ? L('Grappled', '붙잡혔습니다') : L('Stove in', '배가 부서졌습니다'),
			text: taken
				? L(
						`Goguryeo’s hooks held the small boat ${left.toLocaleString()} m short of Danghang, and the cap On Gunhae wore was worn for nothing. The boat is set back beside the great ship; the places in your journal are kept.`,
						`당항성을 ${left.toLocaleString()} m 앞두고 고구려의 갈고리가 작은 배를 붙들었습니다. 온군해가 쓴 관이 헛되었습니다. 배는 큰 배 곁으로 돌아갔고, 일지에 적힌 곳은 그대로 남습니다.`
					)
				: L(
						`The last plank gave ${left.toLocaleString()} m short of Danghang. The boat is set back beside the great ship; the places in your journal are kept.`,
						`당항성을 ${left.toLocaleString()} m 앞두고 마지막 널판이 부서졌습니다. 배는 큰 배 곁으로 돌아갔고, 일지에 적힌 곳은 그대로 남습니다.`
					),
			score: `${left.toLocaleString()} m`
		});
	};

	/** What the last step did, shown and sounded. */
	const happenings = (): void => {
		const d = sea.did;
		const b = sea.boat;
		const vx = Math.sin(b.yaw) * b.speed;
		const vz = Math.cos(b.yaw) * b.speed;
		if (d.spread) {
			sunkT = 0;
			hud.banner(L('The great ship is taken', '큰 배가 잡혔습니다'), 2200);
			hud.toast(L('On Gunhae, in your cap and robes, is killed in your place. The patrols go back to their beats.', '당신의 관과 옷을 입은 온군해가 당신 대신 죽임을 당합니다. 순라선들이 제 뱃길로 돌아갑니다.'), 7000);
			sound.play('gong');
		}
		if (d.place >= 0) {
			const p = PLACES[d.place];
			hud.banner(p.name, 1700);
			if (d.place !== HOME) hud.toast(p.note, 6500);
			sound.play('bell');
			known.add(p.id);
			ctx.save.set('journal', [...known]);
			names[d.place].set(placeText(d.place));
			chartState.known = knownList();
		}
		if (d.spotted >= 0) {
			trauma = Math.min(1, trauma + 0.3);
			sound.play('drum');
			if (!said.seen) {
				said.seen = true;
				hud.toast(L('Seen. A patrol turns to chase: it is faster in its first burst, but slower to turn than you.', '들켰습니다. 순라선이 뒤쫓습니다. 처음엔 더 빠르지만, 당신보다 굼뜨게 돕니다.'), 6000);
			} else hud.toast(L('Seen!', '들켰습니다!'), 1600);
		}
		if (d.lost >= 0) hud.toast(L('The patrol has lost you', '순라선이 당신을 놓쳤습니다'), 2400);
		if (d.ram >= 0) {
			trauma = Math.min(1, trauma + 0.9);
			spray.burst(b.x, 1, b.z, 36, '#f4f2ea', 5, 0.5, vx * 0.3, vz * 0.3);
			spray.burst(b.x, 1.2, b.z, 18, '#6a4a2c', 4, 0.22, vx * 0.3, vz * 0.3);
			sound.play('heavy');
			sound.play('wood');
			ctx.labels.pop(AT.set(b.x, 4, b.z), ctx.t('−1 plank', '널판 −1'), '#c98a2e');
		}
		if (d.rock) {
			trauma = Math.min(1, trauma + 0.6);
			spray.burst(b.x + vx * 0.3, 0.6, b.z + vz * 0.3, 24, '#f4f2ea', 4, 0.45);
			spray.burst(b.x, 0.8, b.z, 10, '#6a4a2c', 3, 0.2);
			sound.play('stone');
			sound.play('wood', 0.7);
			ctx.labels.pop(AT.set(b.x, 4, b.z), ctx.t('−1 plank', '널판 −1'), '#c98a2e');
		}
		if (d.aground && !d.rock && sea.clock - said.aground > 3) {
			said.aground = sea.clock;
			hud.toast(L('Aground: put the helm over and let the swell take her off', '얕은 곳에 걸렸습니다. 키를 돌려 빠져나가십시오'), 2600);
		}
		if (d.fogIn && !said.fog) {
			said.fog = true;
			hud.toast(L('Into the fog. No lookout sees you here, and you see little.', '안개 속입니다. 어떤 망꾼도 당신을 못 보고, 당신도 잘 못 봅니다.'), 4200);
		}
		if (d.edge && !said.edge) {
			said.edge = true;
			hud.toast(L('The open sea, and no landfall: turn back', '뭍이 없는 먼바다입니다. 돌아가십시오'), 3200);
		}
	};

	/** The steering oar and the sail, from the keys, the thumb or the buttons. */
	const helm = (): void => {
		const m = input.move;
		stick.steer = m.x;
		let s = Math.abs(m.y) > 0.55 ? Math.sign(m.y) : 0;
		if (input.held('a')) s = 1;
		if (input.held('b')) s = -1;
		stick.sail = s;
	};

	const view = (dt: number, live: boolean): void => {
		if (input.zoom !== 1) cam.want = clamp(cam.want * input.zoom, ZOOM.near, ZOOM.far);
		cam.dist += (cam.want - cam.dist) * Math.min(1, dt * 7);
		const far = smooth((cam.dist - 110) / 520);
		const look = input.look;
		if (look.dx || look.dy) {
			cam.lookYaw -= look.dx * 0.005;
			cam.lookPitch = clamp(cam.lookPitch + look.dy * 0.004, -0.25, 1.1);
			cam.idle = 0;
		} else cam.idle += dt;
		if (cam.idle > 1.5 && far < 0.5 && live) {
			const back = Math.exp(-dt * 2.4);
			cam.lookYaw *= back;
			cam.lookPitch *= back;
		}
		const b = sea.boat;
		cam.yaw += turnTo(cam.yaw, b.yaw) * (1 - Math.exp(-dt * 2.2));
		const ahead = 6 * (1 - far);
		AT.set(b.x + Math.sin(b.yaw) * ahead, 2.2 * (1 - far), b.z + Math.cos(b.yaw) * ahead);
		if (dt > 0) focus.lerp(AT, 1 - Math.exp(-dt * 8));
		else focus.copy(AT);
		const behind = cam.yaw + Math.PI;
		const yaw = behind + turnTo(behind, 0) * far + cam.lookYaw;
		const lift = clamp(0.3 * (1 - far) + 1.18 * far + cam.lookPitch, 0.04, 1.52);
		const cl = Math.cos(lift);
		camera.position.set(focus.x + Math.sin(yaw) * cl * cam.dist, focus.y + Math.sin(lift) * cam.dist, focus.z + Math.cos(yaw) * cl * cam.dist);
		const floor = Math.max(elevAt(camera.position.x, camera.position.z), 0) + 1.2;
		if (camera.position.y < floor) camera.position.y = floor;
		camera.lookAt(focus);
		cam.view = yaw + Math.PI;
		if (trauma > 0.001) {
			const k = trauma * trauma * (0.15 + cam.dist * 0.01);
			const t = sea.clock * 60;
			camera.position.x += Math.sin(t * 1.52) * k;
			camera.position.y += Math.sin(t * 1.9 + 1.3) * k;
			camera.rotateZ(Math.sin(t * 1.28 + 0.7) * trauma * trauma * 0.02);
			trauma = Math.max(0, trauma - dt * 2.2);
		}
		const fov = tall() ? 66 : 55;
		cam.fov += (fov - cam.fov) * Math.min(1, dt * 4 || 1);
		const near = clamp(cam.dist * 0.02, 0.3, 10);
		if (Math.abs(camera.fov - cam.fov) > 0.01 || Math.abs(camera.near - near) > 0.01) {
			camera.fov = cam.fov;
			camera.near = near;
			camera.updateProjectionMatrix();
		}
		// the fog closes in round the boat inside a bank, and draws back as the view climbs
		const inFog = b.fog >= 0 && far < 0.5 ? 1 : 0;
		fogK += (inFog - fogK) * Math.min(1, dt * 1.5 || 1);
		fog.near = THREE.MathUtils.lerp(700 + cam.dist, 12, fogK);
		fog.far = THREE.MathUtils.lerp(6500 + cam.dist * 2, 260, fogK);
		// pins over the boat and the patrols when the view is far
		pinMat.opacity = far;
		redMat.opacity = far;
		pin.visible = far > 0.02;
		pin.position.set(b.x, 4, b.z);
		sea.patrols.forEach((p, i) => {
			reds[i].visible = far > 0.02 && chartState.spied[i];
			reds[i].position.set(p.x, 6, p.z);
		});
	};
	let fogK = 0;

	const show = (dt: number, t: number, live: boolean): void => {
		const b = sea.boat;
		// she rides the swell and heels to the wind on the sail
		const windRel = turnTo(b.yaw, WIND.to);
		const heel = -Math.sin(windRel) * b.sail * 0.12 * Math.min(1, b.speed / 6);
		boat.root.position.set(b.x, Math.sin(t * 1.3) * 0.08 - 0.05, b.z);
		boat.root.rotation.set(Math.sin(t * 0.9) * 0.025 - b.speed * 0.004, b.yaw, heel + Math.sin(t * 1.1 + 0.6) * 0.03, 'YXZ');
		boat.set(b.sail, b.helm, windRel, t);
		chunchu.update(dt, { speed: 0 });
		// On Gunhae: seated in the cap until the great ship is taken, then gone to ink with her
		gunhae.update(dt, { speed: 0 });
		if (sunkT >= 0) {
			if (live) sunkT += dt;
			gunhae.ink(clamp((sunkT - 2.5) / 3, 0, 1));
		}
		world.update(sea, t, dt, camera, sunkT < 0 ? 0 : smooth(sunkT / 26));
		// the wake behind every hull, and the spray at the boat's bow
		if (live) {
			wakeIn -= dt;
			if (wakeIn <= 0) {
				wakeIn = 0.07;
				if (b.speed > 1) {
					// two lines of foam off the stern quarters, spreading as they fall astern
					const side = Math.random() < 0.5 ? 1 : -1;
					const sx = b.x - Math.sin(b.yaw) * 4.5 + Math.cos(b.yaw) * side * 0.9;
					const sz = b.z - Math.cos(b.yaw) * 4.5 - Math.sin(b.yaw) * side * 0.9;
					spray.foam(sx, sz, 1.4 + b.speed * 0.1, 3 + b.speed * 0.15);
					if (b.speed > 6 && Math.random() < 0.5) spray.burst(b.x + Math.sin(b.yaw) * 4.6, 0.5, b.z + Math.cos(b.yaw) * 4.6, 2, '#f4f2ea', 1.6, 0.3, Math.sin(b.yaw) * b.speed * 0.4, Math.cos(b.yaw) * b.speed * 0.4);
				}
				for (const p of sea.patrols) {
					if (p.speed < 1 || Math.random() < 0.4) continue;
					spray.foam(p.x - Math.sin(p.yaw) * 12, p.z - Math.cos(p.yaw) * 12, 3.5 + p.speed * 0.25, 5);
				}
			}
			windIn -= dt;
			if (windIn <= 0) {
				windIn = 0.8;
				sound.tone(180 + b.speed * 9, 0.7, 0.008 + 0.016 * b.sail, 'noise', 0.6);
			}
		}
		spray.lift(((camera.position.y - focus.y) / Math.max(1, camera.position.distanceTo(focus))) * 1.6);
		spray.update(dt);
		water.update(t, focus, fog);
		sun.follow(AT.set(b.x, 0, b.z));
	};

	/** The arrow at the screen's edge toward Danghang, while it is out of view. */
	const guide = (): void => {
		const v = ctx.view();
		if (chart.open || sea.result !== '') {
			chart.arrow(false);
			return;
		}
		V.set(HARBOUR.x, 8, HARBOUR.z).project(camera);
		const behind = V.z > 1;
		let x = behind ? -V.x : V.x;
		let y = behind ? -V.y : V.y;
		if (!behind && Math.abs(x) < 0.84 && Math.abs(y) < 0.8) {
			chart.arrow(false);
			return;
		}
		const len = Math.hypot(x, y) || 1;
		x /= len;
		y /= len;
		const far = Math.round(Math.hypot(HARBOUR.x - sea.boat.x, HARBOUR.z - sea.boat.z));
		chart.arrow(true, v.w / 2 + x * (v.w / 2 - 54), v.h / 2 - y * (v.h / 2 - 110), Math.atan2(x, y), far);
	};

	const update = (dt: number, t: number): void => {
		if (ctx.lang() !== lang) {
			lang = ctx.lang();
			names.forEach((n, i) => n.set(placeText(i)));
		}
		if (input.keyPressed('KeyM')) chart.setOpen(!chart.open);
		if (input.keyPressed('Equal') || input.keyPressed('NumpadAdd')) zoomBy(1);
		if (input.keyPressed('Minus') || input.keyPressed('NumpadSubtract')) zoomBy(-1);

		// the chart stops the sea while it is read
		const live = !chart.open && dt > 0;
		if (live) {
			clearDid(sea.did);
			if (ended) {
				stick.steer = 0;
				stick.sail = -1;
			} else if (auto) pilot(sea, stick);
			else helm();
			step(sea, stick, dt);
			happenings();
			finish();
		}

		view(dt, live);
		spy();
		show(dt, t, live);
		guide();
		chart.clock(sea.phase === 'crowd' && !ended, HUNT.crowd - sea.clock);

		const v = ctx.view();
		const compact = v.touch || v.coarse || coarse || v.w < 720 || v.h < 480;
		chartState.compact = compact;
		chartState.thumbs = v.coarse || v.touch;
		chartState.narrow = v.w < 560;
		chartState.tall = v.aspect < 1;
		chartState.low = v.h < 520;
		chartState.w = v.w;
		chartState.h = v.h;
		chartState.view = cam.view;
		chart.update(sea, dt, chartState);
		writeHud(compact);
	};

	// the first words, and On Gunhae's
	hud.toast(L('Wind from the north-west: fastest across it. More sail is more speed, and more to be seen by.', '북서풍입니다. 바람을 가로지를 때 가장 빠릅니다. 돛을 펼수록 빠르지만, 그만큼 눈에 띕니다.'), 8000);
	const line = ctx.labels.add(gunhae.root, ctx.t('My lord. The small boat.', '공께서는 작은 배로.'), { kind: 'say', life: 7, lift: 1.4 });
	update(0, 0);

	return {
		update,
		act(id, arg) {
			if (id === 'places') chart.setOpen(!chart.open);
			else if (id === 'go') go(typeof arg === 'number' ? arg : PLACES.findIndex((p) => p.id === arg));
			else if (id === 'zoom') zoomBy(Number(arg) || 1);
			else if (id === 'sail') sea.boat.sail = clamp(sea.boat.sail + (Number(arg) || 0) * 0.25, 0, 1);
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
			boat: { x: Math.round(sea.boat.x), z: Math.round(sea.boat.z), yaw: +sea.boat.yaw.toFixed(3), speed: +sea.boat.speed.toFixed(2), sail: +sea.boat.sail.toFixed(2), planks: sea.boat.planks, fog: sea.boat.fog, ground: +elev(sea.boat.x, sea.boat.z).toFixed(1) },
			clock: +sea.clock.toFixed(1),
			phase: sea.phase,
			result: sea.result,
			seen: sea.seen,
			hunted: sea.hunted,
			grip: +sea.grip.toFixed(2),
			reached: PLACES.filter((_, i) => sea.reached[i]).map((p) => p.id),
			journal: [...known],
			patrols: sea.patrols.map((p) => ({ x: Math.round(p.x), z: Math.round(p.z), state: p.state, alert: +p.alert.toFixed(2), range: Math.round(p.range), sees: p.sees, spied: chartState.spied[sea.patrols.indexOf(p)] })),
			wp: sea.wp,
			camera: { dist: Math.round(cam.dist), fov: Math.round(cam.fov) },
			fog: { near: Math.round(fog.near), far: Math.round(fog.far) },
			chart: chart.open,
			best,
			ended,
			auto,
			ship: SHIP,
			fogs: FOGS.length,
			oar: SAIL.oar
		}),
		dispose() {
			line.remove();
			for (const n of names) n.remove();
			chart.dispose();
			for (const a of [chunchu, gunhae]) {
				for (const socket of Object.values(a.sockets)) freeMaps(socket);
				a.dispose();
			}
			boat.dispose();
			world.dispose();
			water.dispose();
			spray.dispose();
			pin.removeFromParent();
			for (const r of reds) r.removeFromParent();
			pinMat.dispose();
			redMat.dispose();
			pinGold.dispose();
			pinRed.dispose();
			sun.dispose();
		}
	};
}
