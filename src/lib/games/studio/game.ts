import * as THREE from 'three';
import { L, type GameContext, type GameHandle } from '../core/types';
import { makeOrbit } from '../core/camera';
import { daylight, disposeTree, groundDisc, type LightLook } from '../world/kit';
import { makeActor, type Actor } from '../cast/actor';
import { castAll } from '../cast/kits';
import { CLIPS, STANCES, sample, type ClipName, type Pose, type StanceName } from '../cast/moves';

/**
 * The cast studio: `/games/studio?who=yushin,gyebek&stance=ready&clip=slash1&at=0.5&yaw=0.6&dist=3`.
 *
 *   who      ids from the hall of dress, comma separated; `all` stands the whole hall up
 *   stance   a stance from `cast/moves.ts`        clip   a move        at   hold the move at 0..1
 *   speed    metres a second the legs walk at     weapon hand | hip | none
 *   yaw pitch dist x y   where the camera starts   light  a look from `world/kit.ts`
 *   sheet    a move laid out as a row of the same figure, held at even steps from start to end (`n` of them)
 *   turn     turn every figure this far (radians)   gap   metres between figures
 */

const STANCE_NAMES = Object.keys(STANCES) as StanceName[];
const CLIP_NAMES = Object.keys(CLIPS) as ClipName[];
const DEFAULT = 'yushin,gyebek,gesomun,taizong,xue-rengui,gwanchang';

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, hud, params } = ctx;
	const num = (k: string, d: number) => (params[k] !== undefined && params[k] !== '' && isFinite(Number(params[k])) ? Number(params[k]) : d);
	const sun = daylight(ctx, (params.light as LightLook) || 'day', { shadow: 9 });
	const floor = groundDisc(40, params.light === 'dead' ? 'black' : params.light === 'heaven' ? 'white' : 'stone', 8);
	scene.add(floor);

	const sheet = CLIP_NAMES.includes(params.sheet as ClipName) ? (params.sheet as ClipName) : null;
	const steps = Math.max(2, Math.min(16, Math.round(num('n', 8))));
	const named = params.who === 'all' ? castAll() : (params.who || DEFAULT).split(',').filter(Boolean);
	const ids = sheet ? Array.from({ length: steps }, () => named[0]) : named;
	const perRow = ids.length > 12 ? Math.ceil(Math.sqrt(ids.length * 2.2)) : ids.length;
	const where = params.weapon === 'hip' || params.weapon === 'none' ? params.weapon : 'hand';
	// a sheet is read from the front with every figure turned to show its weapon side
	const turn = num('turn', sheet ? 0.95 : 0);
	const gap = num('gap', sheet ? 1.7 : 1.25);
	const actors: Actor[] = ids.map((id, i) => {
		const a = makeActor(id.trim(), { weapon: where });
		const col = i % perRow;
		const row = Math.floor(i / perRow);
		a.root.position.set((col - (Math.min(perRow, ids.length) - 1) / 2) * gap, 0, -row * 1.6);
		a.root.rotation.y = turn;
		scene.add(a.root);
		ctx.labels.add(a.root, sheet ? (i / (steps - 1)).toFixed(2) : a.look ? ctx.t(a.look.name.en, a.look.name.ko) : id, { lift: a.height + 0.3, far: 30 });
		return a;
	});

	let stance: StanceName | null = STANCE_NAMES.includes(params.stance as StanceName) ? (params.stance as StanceName) : null;
	let clip: ClipName | null = CLIP_NAMES.includes(params.clip as ClipName) ? (params.clip as ClipName) : null;
	const hold = params.at !== undefined && params.at !== '' ? Math.max(0, Math.min(1, Number(params.at))) : null;
	let speed = num('speed', 0);

	const orbit = makeOrbit(camera, { yaw: num('yaw', 0.35), pitch: num('pitch', 0.1), dist: num('dist', Math.max(4.2, ids.length * 0.9)), min: 0.5, max: 60, lift: 0, lag: 0, low: -0.3 });
	const focus = new THREE.Vector3(num('x', 0), num('y', 1.0), num('z', 0));

	const heldAt = (name: ClipName, k: number): Pose => {
		const out: Pose = {};
		if (stance) Object.assign(out, STANCES[stance]);
		return sample(CLIPS[name], k, out);
	};
	const pose = () => {
		actors.forEach((a, i) => {
			a.stop();
			if (sheet) a.stance(heldAt(sheet, i / (steps - 1)));
			else if (hold !== null && clip) a.stance(heldAt(clip, hold));
			else a.stance(stance);
		});
	};
	const play = () => {
		if (!clip || hold !== null || sheet) return;
		for (const a of actors) a.play(clip);
	};
	const show = () => {
		hud.set({
			title: L('Cast studio', '배역 살펴보기'),
			sub: L(`${ids.length} figures`, `${ids.length}명`),
			lines: [
				{ label: L('Stance  [ ]', '자세  [ ]'), value: stance ?? '—' },
				{ label: L('Move  , .', '동작  , .'), value: sheet ? `${sheet} (sheet)` : clip ? (hold !== null ? `${clip} @ ${hold}` : clip) : '—' },
				{ label: L('Walk  W S', '걸음  W S'), value: `${speed.toFixed(1)} m/s` }
			]
		});
	};
	const next = <T,>(list: T[], now: T | null, by: number): T | null => {
		const i = now === null ? -1 : list.indexOf(now);
		const n = i + by;
		return n < 0 || n >= list.length ? null : list[n];
	};

	pose();
	show();

	if (import.meta.env.DEV) {
		// try numbers from the console before writing them into `cast/moves.ts`:
		//   __studio.set({ wx: -1, we: 1.2 })      __studio.clip({ dur: 0.4, keys: [...] })
		(window as unknown as Record<string, unknown>).__studio = {
			STANCES,
			CLIPS,
			actors,
			set: (p: Pose) => actors.forEach((a) => (a.stop(), a.stance(p))),
			clip: (c: (typeof CLIPS)[ClipName], speed = 1) => actors.forEach((a) => a.play(c, { speed })),
			sheet: (c: (typeof CLIPS)[ClipName], base: Pose = {}) => actors.forEach((a, i) => (a.stop(), a.stance(sample(c, i / Math.max(1, actors.length - 1), { ...base })))),
			cam: (yaw: number, pitch = orbit.pitch, dist = orbit.dist, x = focus.x, y = focus.y, z = focus.z) => {
				orbit.yaw = yaw;
				orbit.pitch = pitch;
				orbit.dist = dist;
				focus.set(x, y, z);
			}
		};
	}

	return {
		act(id, arg) {
			if (id === 'stance') stance = STANCE_NAMES.includes(arg as StanceName) ? (arg as StanceName) : null;
			else if (id === 'clip') clip = CLIP_NAMES.includes(arg as ClipName) ? (arg as ClipName) : null;
			else if (id === 'play') return play();
			pose();
			show();
		},
		update(dt) {
			let changed = false;
			if (input.keyPressed('BracketRight')) ((stance = next(STANCE_NAMES, stance, 1)), (changed = true));
			if (input.keyPressed('BracketLeft')) ((stance = stance === null ? STANCE_NAMES[STANCE_NAMES.length - 1] : next(STANCE_NAMES, stance, -1)), (changed = true));
			if (input.keyPressed('Period')) ((clip = next(CLIP_NAMES, clip, 1)), (changed = true));
			if (input.keyPressed('Comma')) ((clip = clip === null ? CLIP_NAMES[CLIP_NAMES.length - 1] : next(CLIP_NAMES, clip, -1)), (changed = true));
			if (input.keyPressed('KeyW')) ((speed = Math.min(8, speed + 0.5)), (changed = true));
			if (input.keyPressed('KeyS')) ((speed = Math.max(0, speed - 0.5)), (changed = true));
			if (changed) {
				pose();
				show();
				play();
			}
			if (input.pressed('a')) play();
			for (const a of actors) a.update(dt, { speed });
			orbit.update(dt, focus, input);
			sun.follow(focus);
		},
		dispose() {
			for (const a of actors) a.dispose();
			sun.dispose();
			disposeTree(floor);
		}
	};
}
