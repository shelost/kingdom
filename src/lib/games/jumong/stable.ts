import * as THREE from 'three';
import { L, type GameContext, type GameHandle } from '../core/types';
import { makeOrbit } from '../core/camera';
import { daylight, disposeTree, groundPlane } from '../world/kit';
import { makeActor, type Actor } from '../cast/actor';
import { COATS, makeHorse, type CoatName, type Horse, type HorseState } from './horse';
import { HANDS, SHOT_BEHIND } from './archer';
import { freeActor } from './tidy';
import { sample, type Pose } from '../cast/moves';

/**
 * The stable: a place to look at the horse and set its gaits, the way the cast studio looks at a
 * figure. `/games/jumong?preview=1&stable=1&speed=16&who=jumong&coat=darkBay`.
 *
 *   speed    metres a second (W and S change it)      coat   a name from `COATS`, or `all` for one of each
 *   who      a hall id to sit on it, or `none`        sheet  that many horses in a row, frozen at even steps through the stride
 *   at       hold the stride at 0..1                  jump   hold a leap at 0..1 (`loop` runs it over and over)
 *   rear stumble lean head   as `HorseState`          slow   run the clock this much slower
 *   shoot    the shot behind: `loop` runs it, a number holds it at 0..1
 *   yaw pitch dist y   where the camera starts
 */
export function startStable(ctx: GameContext): GameHandle {
	const { scene, camera, input, hud, params } = ctx;
	const num = (k: string, d: number) => (params[k] !== undefined && params[k] !== '' && isFinite(Number(params[k])) ? Number(params[k]) : d);
	const sun = daylight(ctx, 'day', { shadow: 10 });
	const floor = groundPlane(80, 80, 'earth', 6);
	scene.add(floor);

	let speed = num('speed', 0);
	const sheet = Math.max(0, Math.min(16, Math.round(num('sheet', 0))));
	const names = Object.keys(COATS) as CoatName[];
	const coats: CoatName[] = params.coat === 'all' ? names : sheet ? Array.from({ length: sheet }, () => (names.includes(params.coat as CoatName) ? (params.coat as CoatName) : 'bay')) : [names.includes(params.coat as CoatName) ? (params.coat as CoatName) : 'darkBay'];
	const who = params.who ?? 'jumong';
	const gap = num('gap', 2.6);
	const horses: Horse[] = [];
	const riders: (Actor | null)[] = [];
	coats.forEach((coat, i) => {
		const h = makeHorse({ coat, tack: params.bare ? null : { cloth: '#8a1a16', trim: '#d9b45a', saddle: params.saddle === 'tree' ? 'tree' : 'pad', stirrups: params.stirrups === '1' }, seed: i + 1 });
		// a row is read from the side, nose to the right of the screen
		h.root.position.set(0, 0, (i - (coats.length - 1) / 2) * gap);
		scene.add(h.root);
		horses.push(h);
		let rider: Actor | null = null;
		if (who !== 'none') {
			rider = makeActor(who);
			h.mount(rider, rider.weaponKind === 'bow' ? rider.sockets.hand : rider.sockets.off);
		}
		riders.push(rider);
	});

	const orbit = makeOrbit(camera, { yaw: num('yaw', Math.PI / 2), pitch: num('pitch', 0.08), dist: num('dist', sheet ? 4 + sheet * 1.5 : 5.5), min: 0.6, max: 60, lift: 0, lag: 0, low: -0.3 });
	const focus = new THREE.Vector3(0, num('y', 1.0), num('z', 0));
	const hold = params.at !== undefined && params.at !== '' ? num('at', 0) : null;
	const jumpAt = params.jump !== undefined && params.jump !== 'loop' ? num('jump', 0.5) : null;
	const slow = num('slow', 1);
	let jumpT = 0;
	const state: HorseState = {};

	const show = () =>
		hud.set({
			title: L('The stable', '마구간'),
			sub: L(`${horses[0].gait} · ${speed.toFixed(1)} m/s`, `${horses[0].gait} · ${speed.toFixed(1)} m/s`),
			lines: [{ label: L('Speed  W S', '빠르기  W S'), value: `${speed.toFixed(1)} m/s` }]
		});
	show();

	return {
		update(dt0) {
			const dt = dt0 * slow;
			if (input.keyPressed('KeyW')) speed = Math.min(24, speed + (speed < 3 ? 0.5 : 1));
			if (input.keyPressed('KeyS')) speed = Math.max(0, speed - (speed <= 3 ? 0.5 : 1));
			jumpT = (jumpT + dt / 0.72) % 2.2;
			horses.forEach((h, i) => {
				state.speed = speed;
				state.at = sheet ? i / sheet + num('off', 0) : (hold ?? undefined);
				state.jump = jumpAt !== null ? jumpAt : params.jump === 'loop' ? (jumpT < 1 ? jumpT : null) : null;
				state.rear = num('rear', 0);
				state.stumble = num('stumble', 0);
				state.lean = num('lean', 0);
				state.head = num('head', 0);
				h.update(dt, state);
				const r = riders[i];
				if (r) {
					const pose: Pose = { ...h.riderPose(), ...HANDS };
					if (params.shoot !== undefined && params.shoot !== 'loop') sample(SHOT_BEHIND, num('shoot', 0.45), pose);
					else if (params.shoot === 'loop' && !r.playing && jumpT < 0.05) r.play(SHOT_BEHIND);
					r.stance(pose);
					r.update(dt, { speed: 0, look: params.shoot !== undefined ? 1 : undefined });
				}
			});
			show();
			orbit.update(dt0, focus, input);
			sun.follow(focus);
		},
		debug() {
			return { gait: horses[0].gait, phase: horses[0].phase, stride: horses[0].stride, speed };
		},
		dispose() {
			for (const r of riders) if (r) freeActor(r);
			for (const h of horses) h.dispose();
			sun.dispose();
			disposeTree(floor);
		}
	};
}
