import * as THREE from 'three';
import { makeActor, type Actor } from '../cast/actor';
import { makeOrbit, stickToWorld } from '../core/camera';
import { L, type GameContext, type GameHandle, type HudAction, type Text } from '../core/types';
import { makeFx } from '../world/fx';
import { daylight } from '../world/kit';
import { FIVE, FLOWER, JAR, childWater, clock, done, fill, give, need, newEvents, newField, tick, wanted, wantNext, work, type Need, type Seed } from './beds';
import { LOOK, headGeometry } from './blooms';
import { BARI, GATE_WORD, RUIN_WORD, SPRING_WORD, WORDS, nameOf, workWord } from './lines';
import { BARI as BARI_AT, BED, BEDS, GATE_ID, NONE, PITCH, PLACES, RUIN, RUIN_ID, SPRING, SPRING_ID, START, front, settle, targetAt, type P } from './layout';
import { SPEED, WORK, plan, walkTo } from './pilot';
import { SOIL, buildPlace } from './place';

/**
 * Hallakgungi's Flower Fields: the boy who keeps the Western Flower Field tends nine beds (till, sow,
 * water, weed, gather) and brings Bari, waiting at the gate, the five flowers that raise the dead, in
 * their order. No timer on screen and no way to lose: the day ends when she has all five, and the
 * card tallies the time and the blooms that went over. Rules in `beds.ts`; brief in `docs/games/flowers.md`.
 *
 * Checks: `?auto=1` hands the boy to the pilot; `?seed=N` lays the weeds out from another seed.
 */

const SHORT: Record<Seed, [string, string]> = { bone: ['Bone', '뼈'], flesh: ['Flesh', '살'], blood: ['Blood', '피'], breath: ['Breath', '숨'], soul: ['Soul', '혼'] };

/** The mark over a bed, by what it needs: a small badge with a drawn sign, readable from the whole field away. */
const SIGN: Record<Exclude<Need, 'wait'> | 'give', string> = {
	till: '<path d="M3 8c3-3 6-3 9 0s6 3 9 0M3 13c3-3 6-3 9 0s6 3 9 0M3 18c3-3 6-3 9 0s6 3 9 0" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
	sow: '<path d="M12 3c4.5 4 5.5 10 0 18-5.5-8-4.5-14 0-18z" fill="currentColor"/>',
	water: '<path d="M12 3c4 5 7 8.5 7 12a7 7 0 0 1-14 0c0-3.5 3-7 7-12z" fill="currentColor"/>',
	weed: '<path d="M12 21V9M12 21c0-6-3-9-7-11M12 21c0-6 3-9 7-11M12 21c-1-4-4-6-6-6M12 21c1-4 4-6 6-6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
	gather: '<g fill="currentColor"><circle cx="12" cy="6.5" r="4"/><circle cx="17.2" cy="10.3" r="4"/><circle cx="15.2" cy="16.5" r="4"/><circle cx="8.8" cy="16.5" r="4"/><circle cx="6.8" cy="10.3" r="4"/></g><circle cx="12" cy="12" r="2.6" fill="#f6c74a"/>',
	give: '<g fill="currentColor"><circle cx="12" cy="6.5" r="4"/><circle cx="17.2" cy="10.3" r="4"/><circle cx="15.2" cy="16.5" r="4"/><circle cx="8.8" cy="16.5" r="4"/><circle cx="6.8" cy="10.3" r="4"/></g><circle cx="12" cy="12" r="2.6" fill="#f6c74a"/>'
};
const SIGN_COLOR: Record<Exclude<Need, 'wait' | 'gather'>, string> = { till: '#e8d2a8', sow: '#f3e6c8', water: '#8fd3f0', weed: '#9bd474' };

/** The children who died before fifteen and water these rows until they go on: plain, in undyed hemp. */
const CHILD_DRESS = { kind: 'servant' as const, robe: '#ebe5d6', trim: '#d6ccb6', height: 1.66, hat: false };
/** The paths between the beds and round them, east–west and north–south. */
const LANES = [-(PITCH + BED / 2 + 0.45), -PITCH / 2, PITCH / 2, PITCH + BED / 2 + 0.45];

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, hud, sound, labels } = ctx;
	const auto = ctx.params.auto === '1';
	const f = newField(9, Number(ctx.params.seed) || 7);
	const ev = newEvents();

	/* ---------------------------------------------------------------- the place, the light */
	const light = daylight(ctx, 'flower', { shadow: 24, fog: [70, 560] });
	const place = buildPlace();
	scene.add(place.root);
	const fx = makeFx(scene);

	/* ---------------------------------------------------------------- Hallakgungi */
	const me: P = { x: START.x, z: START.z };
	const face: P = { x: 0, z: -1 };
	const hero = makeActor('hallakgungi');
	scene.add(hero.root);
	hero.root.position.set(me.x, 0, me.z);
	hero.root.rotation.y = Math.atan2(face.x, face.z);

	// his own things, made here and freed here: a basket on his back that shows what it holds, a jar at his hip
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T) => (own.push(x), x);
	const weave = keep(new THREE.MeshStandardMaterial({ color: '#b48b55', roughness: 0.85, side: THREE.DoubleSide }));
	const basket = new THREE.Group();
	basket.add(new THREE.Mesh(keep(new THREE.CylinderGeometry(0.12, 0.09, 0.17, 12, 1, true)), weave));
	const basketFloor = new THREE.Mesh(keep(new THREE.CircleGeometry(0.09, 12).rotateX(-Math.PI / 2).translate(0, -0.08, 0)), weave);
	basket.add(basketFloor);
	const budMat = keep(new THREE.MeshStandardMaterial({ roughness: 0.6 }));
	const blossomGeo = keep(new THREE.SphereGeometry(0.045, 8, 6));
	const inBasket = Array.from({ length: 6 }, (_, k) => {
		const m = new THREE.Mesh(blossomGeo, budMat.clone());
		own.push(m.material as THREE.Material);
		m.position.set(Math.cos(k * 2.3) * 0.055, 0.08, Math.sin(k * 2.3) * 0.055);
		m.visible = false;
		basket.add(m);
		return m;
	});
	basket.position.set(0, -0.1, -0.07);
	hero.sockets.back.add(basket);
	const onggi = keep(new THREE.MeshStandardMaterial({ color: '#4d2f1f', roughness: 0.4 }));
	const jar = new THREE.Mesh(
		keep(
			new THREE.LatheGeometry(
				[
					[0.001, -0.06],
					[0.045, -0.055],
					[0.065, -0.01],
					[0.06, 0.035],
					[0.035, 0.06],
					[0.04, 0.07]
				].map(([r, y]) => new THREE.Vector2(r, y)),
				14
			)
		),
		onggi
	);
	jar.position.set(0.04, -0.1, 0.02);
	hero.sockets.hip.add(jar);
	for (const m of [jar, ...basket.children]) m.castShadow = true;

	/* ---------------------------------------------------------------- Bari at the gate, and her bouquet */
	const bari = makeActor('bari', { weapon: 'hip' });
	scene.add(bari.root);
	bari.root.position.set(BARI_AT.x, 0, BARI_AT.z);
	const bariYaw = -Math.PI / 2;
	bari.root.rotation.y = bariYaw;
	const headMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide }));
	const bouquet = new THREE.Group();
	const held = FIVE.map((s, k) => {
		const m = new THREE.Mesh(keep(headGeometry(s)), headMat);
		m.scale.setScalar(0.32);
		m.position.set(((k % 3) - 1) * 0.05, 0.02 + k * 0.025, Math.floor(k / 3) * 0.04);
		m.visible = false;
		bouquet.add(m);
		return m;
	});
	bari.sockets.off.add(bouquet);

	/* ---------------------------------------------------------------- the children of the rows */
	type Child = { a: Actor; at: P; to: P; wait: number; task: number; speed: number; busy: number };
	const children: Child[] = [0, 1, 2].map((i) => {
		const a = makeActor(CHILD_DRESS, { scale: 0.66, crowd: true, seed: 21 + i * 7, weapon: 'none' });
		const at = { x: LANES[i + 1 > 3 ? 3 : i + 1], z: LANES[(i * 2) % 4] };
		a.root.position.set(at.x, 0, at.z);
		scene.add(a.root);
		return { a, at, to: { ...at }, wait: 1 + i * 1.7, task: NONE, speed: 1.05 + i * 0.12, busy: 0 };
	});
	let childClock = 6;
	const dryFor = new Float32Array(BEDS.length);

	/* ---------------------------------------------------------------- the camera */
	/** Three framings by the screen's shape: a phone upright, a desktop, a phone on its side. */
	const FRAME = { tall: { dist: 17, pitch: 0.86, lead: 1.6, near: 13 }, wide: { dist: 12, pitch: 0.66, lead: 1, near: 9 }, short: { dist: 9, pitch: 0.6, lead: 1.1, near: 7.5 } };
	const shape = (a = ctx.view().aspect): keyof typeof FRAME => (a < 1 ? 'tall' : a > 1.9 ? 'short' : 'wide');
	let framed = shape();
	const orbit = makeOrbit(camera, { yaw: 0, pitch: FRAME[framed].pitch, dist: FRAME[framed].dist, min: 2.6, max: 46, lift: 0.7, lag: 0.12, low: 0.1, high: 1.45, floor: () => 0 });
	const focus = new THREE.Vector3(me.x, 0, me.z);

	/* ---------------------------------------------------------------- marks over the beds, and one over Bari */
	type Mark = { el: HTMLElement; remove(): void; sign: string };
	const makeMark = (at: THREE.Vector3): Mark => {
		const l = labels.add(at, '', { kind: 'fl-mark' });
		Object.assign(l.el.style, {
			width: '26px',
			height: '26px',
			borderRadius: '50%',
			display: 'grid',
			placeItems: 'center',
			background: 'rgba(14, 18, 16, 0.74)',
			border: '2px solid currentColor',
			boxShadow: '0 2px 8px rgba(0, 0, 0, 0.35)',
			pointerEvents: 'none'
		});
		return { el: l.el, remove: l.remove, sign: '' };
	};
	const marks = BEDS.map((b) => makeMark(new THREE.Vector3(b.x, 1.15, b.z)));
	const bariMark = makeMark(new THREE.Vector3(BARI_AT.x, 2.25, BARI_AT.z));
	const setMark = (m: Mark, sign: keyof typeof SIGN | null, color: string) => {
		const key = sign ? `${sign}${color}` : '';
		if (m.sign === key) return;
		m.sign = key;
		if (!sign) {
			m.el.style.visibility = 'hidden';
			return;
		}
		m.el.style.visibility = '';
		m.el.style.color = color;
		m.el.innerHTML = `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">${SIGN[sign]}</svg>`;
	};

	/* ---------------------------------------------------------------- state */
	let seed: Seed = 'bone';
	let phase: 'play' | 'ending' | 'over' = 'play';
	let time = 0;
	let endT = 0;
	let goal = NONE;
	const goalPoint: P = { x: 0, z: 0 };
	let goalWalk = false;
	let busy: { t: number; at: number; fn: (() => void) | null } | null = null;
	let talkLeft = 0;
	let worked = false;
	let speedNow = 0;
	let smokeT = 0;
	let hudSig = '';
	let cur = NONE;

	const say = (line: Text, seconds = 5) => {
		hud.set({ talk: { name: WORDS.bari, role: WORDS.bariRole, line } });
		talkLeft = seconds;
	};

	const pickSeed = () => {
		const w = wanted(f);
		if (w.length && !w.includes(seed)) seed = w[0];
	};

	const bedPoint = (i: number, y = SOIL + 0.3) => new THREE.Vector3(BEDS[i].x, y, BEDS[i].z);

	/** Start a piece of work: the boy plays `clip`, and `fn` happens part way through it. */
	const begin = (clip: Parameters<Actor['play']>[0], fn: () => void) => {
		busy = { t: 0, at: WORK * 0.45, fn };
		hero.play(clip, { speed: 1.25 });
	};

	const doWork = (id: number) => {
		if (busy || phase !== 'play' || id === NONE) return;
		if (id === SPRING_ID) {
			begin('pick', () => {
				const was = f.jar;
				fill(f);
				fx.ring(new THREE.Vector3(SPRING.x, 0.1, SPRING.z), 1.3, '#cdeefa');
				if (was < JAR) sound.play('splash', 0.55);
				else hud.toast(WORDS.full);
			});
			return;
		}
		if (id === GATE_ID) {
			begin('place', giveFlowers);
			return;
		}
		if (id === RUIN_ID) {
			hud.toast(WORDS.ruin, 3200);
			return;
		}
		const b = f.beds[id];
		const n = need(b);
		if (n === 'wait') {
			hud.toast(WORDS.growing, 1600);
			return;
		}
		if (n === 'water' && f.jar <= 0) {
			hud.toast(WORDS.dryJar, 2600);
			sound.play('tick', 0.3);
			return;
		}
		worked = true;
		const clip = n === 'till' ? 'swingLow' : n === 'weed' || n === 'gather' ? 'pick' : 'place';
		begin(clip, () => {
			const s = b.seed;
			const did = work(f, id, seed);
			const at = bedPoint(id);
			if (did === 'till') {
				for (let k = 0; k < 3; k++) fx.dust(at.clone().add(new THREE.Vector3((k - 1) * 0.6, 0, 0)), 6, '#b8936a');
				sound.play('wood', 0.3);
			} else if (did === 'sow') {
				fx.dust(at, 6, '#8a6a4d');
				sound.play('tick', 0.45);
				pickSeed();
			} else if (did === 'water') {
				fx.ring(new THREE.Vector3(BEDS[id].x, SOIL + 0.02, BEDS[id].z), 1.4, '#bfe8f6');
				fx.dust(at, 10, '#cfeefa');
				sound.play('splash', 0.45);
			} else if (did === 'weed') {
				fx.dust(at, 10, '#4c7a37');
				sound.play('select', 0.3);
			} else if (did === 'gather' && s) {
				fx.petals(at.setY(SOIL + 0.7), 26, LOOK[s].petal);
				labels.pop(at.clone().setY(1.4), ctx.t(FLOWER[s].name, FLOWER[s].korean), LOOK[s].petal);
				sound.play('good', 0.45);
			}
		});
	};

	function giveFlowers() {
		const took = give(f);
		if (took.length) {
			bari.play('place', { speed: 0.9 });
			fx.motes(new THREE.Vector3(BARI_AT.x, 1.3, BARI_AT.z), 14, LOOK[took[took.length - 1]].petal);
			sound.play('bell', 0.5);
			say(BARI.took[took[took.length - 1]]);
			pickSeed();
			if (done(f)) {
				phase = 'ending';
				endT = 0;
				goal = NONE;
				sound.play('win', 0.45);
				bari.play('bow', { speed: 0.8 });
			}
		} else if (f.basket.length) say(BARI.notYet(wantNext(f)!), 4);
		else say(BARI.empty, 3.5);
	}

	/* ---------------------------------------------------------------- the HUD */
	const basketText = (): Text | string =>
		f.basket.length ? L(f.basket.map((s) => SHORT[s][0]).join(' · '), f.basket.map((s) => SHORT[s][1]).join(' · ')) : '—';
	const promptFor = (id: number): { key?: string; text: Text } | null => {
		if (phase !== 'play') return null;
		if (id === SPRING_ID) return { key: 'Space', text: SPRING_WORD };
		if (id === GATE_ID) return { key: 'Space', text: GATE_WORD };
		if (id === RUIN_ID) return { key: 'Space', text: RUIN_WORD };
		if (id >= 0) {
			const b = f.beds[id];
			const n = need(b);
			const text = workWord(n, n === 'sow' ? seed : b.seed);
			return n === 'wait' ? { text } : { key: 'Space', text };
		}
		return worked ? null : { text: L('Walk to a bed, or tap one', '이랑으로 걸어가거나 이랑을 눌러 보세요') };
	};
	const refreshHud = () => {
		const id = cur;
		const n = id >= 0 && id < BEDS.length ? need(f.beds[id]) : '';
		const coarse = ctx.view().coarse;
		const sig = `${seed}|${f.jar}|${f.basket.join()}|${f.given}|${id}|${n}|${phase}|${worked}|${coarse}`;
		if (sig === hudSig) return;
		hudSig = sig;
		const next = wantNext(f);
		const actions: HudAction[] = [{ id: 'places', label: WORDS.places, key: 'M' }];
		if (!coarse) actions.push({ id: 'seed', label: L('Next seed', '다음 씨앗'), key: 'K' });
		hud.set({
			title: WORDS.title,
			sub: next ? WORDS.waits(next) : null,
			lines: [
				{ label: WORDS.seed, value: nameOf(seed) },
				{ label: WORDS.jar, value: '●'.repeat(f.jar) + '○'.repeat(JAR - f.jar) },
				{ label: WORDS.basket, value: basketText() },
				{ label: WORDS.bari, value: `${f.given} / ${FIVE.length}` }
			],
			prompt: promptFor(id),
			actions
		});
	};

	const cycleSeed = (dir = 1) => {
		seed = FIVE[(FIVE.indexOf(seed) + dir + FIVE.length) % FIVE.length];
		hud.toast(WORDS.chose(seed), 1200);
		sound.play('tick', 0.35);
	};

	const openPlaces = () => {
		hud.set({
			menu: {
				id: 'go',
				title: WORDS.places,
				cancel: true,
				dock: 'bottom',
				options: [...PLACES.map((p) => ({ id: p.id, label: L(p.en, p.ko) })), { id: 'whole', label: WORDS.whole }]
			}
		});
	};

	const goTo = (id: string) => {
		hud.set({ menu: null });
		if (id === 'whole') {
			orbit.jump(focus, orbit.yaw, 1.05, 40);
			return;
		}
		const p = PLACES.find((x) => x.id === id);
		if (!p || busy) return;
		me.x = p.at.x;
		me.z = p.at.z;
		face.x = -Math.sin(p.yaw);
		face.z = -Math.cos(p.yaw);
		goal = NONE;
		goalWalk = false;
		hero.root.position.set(me.x, place.floor(me.x, me.z), me.z);
		hero.root.rotation.y = Math.atan2(face.x, face.z);
		focus.set(me.x, 0, me.z);
		orbit.jump(focus, p.yaw, 0.62, FRAME[framed].near);
	};

	/* ---------------------------------------------------------------- picking: what a tap on the scene meant */
	const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.05);
	const hit = new THREE.Vector3();
	const axis = new THREE.Vector3();
	const onTap = (ndc: THREE.Vector2) => {
		const ray = input.ray(camera, ndc).ray;
		// Bari herself, standing: the ray passes close by her upright line
		const bariBase = axis.set(BARI_AT.x, 0.9, BARI_AT.z);
		if (ray.distanceSqToPoint(bariBase) < 0.5 * 0.5 || ray.distanceSqToPoint(bariBase.setY(1.5)) < 0.45 * 0.45) {
			goal = GATE_ID;
			goalWalk = false;
			return;
		}
		if (!ray.intersectPlane(ground, hit)) return;
		const id = targetAt(hit.x, hit.z);
		if (id !== NONE) {
			goal = id;
			goalWalk = false;
		} else {
			goal = NONE;
			goalWalk = true;
			goalPoint.x = hit.x;
			goalPoint.z = hit.z;
			settle(goalPoint);
		}
	};

	/* ---------------------------------------------------------------- the children, each frame */
	const lanePoint = (c: Child, rand: number) => {
		// keep to the paths: change one coordinate at a time, along a lane
		const along = rand < 0.5;
		const lane = LANES[Math.floor(Math.random() * LANES.length)];
		if (along) c.to.x = lane;
		else c.to.z = lane;
		const snap = (v: number) => LANES.reduce((a, l) => (Math.abs(l - v) < Math.abs(a - v) ? l : a), LANES[0]);
		if (along) c.to.z = snap(c.at.z);
		else c.to.x = snap(c.at.x);
	};
	const stepChildren = (dt: number) => {
		for (let i = 0; i < BEDS.length; i++) dryFor[i] = need(f.beds[i]) === 'water' ? dryFor[i] + dt : 0;
		childClock -= dt;
		if (childClock <= 0 && phase === 'play') {
			childClock = 14 + Math.random() * 8;
			let bed = NONE;
			let longest = 9;
			for (let i = 0; i < BEDS.length; i++) if (dryFor[i] > longest && !children.some((c) => c.task === i)) [bed, longest] = [i, dryFor[i]];
			const idle = children.filter((c) => c.task === NONE && c.busy <= 0);
			if (bed !== NONE && idle.length) {
				const c = idle[Math.floor(Math.random() * idle.length)];
				c.task = bed;
				// stand on the path at the bed's nearer side
				const b = BEDS[bed];
				const side = Math.abs(c.at.x - b.x) > Math.abs(c.at.z - b.z) ? 'x' : 'z';
				c.to.x = side === 'x' ? b.x + Math.sign(c.at.x - b.x || 1) * (BED / 2 + 0.45) : b.x;
				c.to.z = side === 'z' ? b.z + Math.sign(c.at.z - b.z || 1) * (BED / 2 + 0.45) : b.z;
			}
		}
		for (const c of children) {
			let speed = 0;
			if (c.busy > 0) {
				c.busy -= dt;
				if (c.busy <= 0.35 && c.task !== NONE) {
					if (childWater(f, c.task)) {
						fx.ring(new THREE.Vector3(BEDS[c.task].x, SOIL + 0.02, BEDS[c.task].z), 1.2, '#bfe8f6');
						sound.play('splash', 0.2);
					}
					c.task = NONE;
				}
			} else {
				const dx = c.to.x - c.at.x;
				const dz = c.to.z - c.at.z;
				const d = Math.hypot(dx, dz);
				if (d > 0.05) {
					const step = Math.min(d, c.speed * dt);
					c.at.x += (dx / d) * step;
					c.at.z += (dz / d) * step;
					speed = c.speed;
					const want = Math.atan2(dx, dz);
					c.a.root.rotation.y += Math.atan2(Math.sin(want - c.a.root.rotation.y), Math.cos(want - c.a.root.rotation.y)) * Math.min(1, dt * 8);
				} else if (c.task !== NONE) {
					// arrived at a dry bed: face it and pour
					const b = BEDS[c.task];
					c.a.root.rotation.y = Math.atan2(b.x - c.at.x, b.z - c.at.z);
					if (need(f.beds[c.task]) === 'water') {
						c.busy = 1.1;
						c.a.play('place', { speed: 0.9 });
					} else c.task = NONE;
				} else {
					c.wait -= dt;
					if (c.wait <= 0) {
						c.wait = 1.5 + Math.random() * 4;
						lanePoint(c, Math.random());
					}
				}
			}
			c.a.root.position.set(c.at.x, 0, c.at.z);
			c.a.update(dt, { speed });
		}
	};

	/* ---------------------------------------------------------------- one frame */
	const dir = new THREE.Vector3();
	const ahead = new THREE.Vector3();
	const tmp: P = { x: 0, z: 0 };

	let opened = false;
	const handle: GameHandle = {
		resize(w, h) {
			// turned on its side or stood up: the same field wants a nearer or a farther camera
			const now = shape(w / Math.max(1, h));
			if (now === framed) return;
			orbit.dist = Math.max(orbit.min, Math.min(orbit.max, (orbit.dist * FRAME[now].dist) / FRAME[framed].dist));
			orbit.pitch = FRAME[now].pitch;
			framed = now;
		},
		update(dt, t) {
			// Hallakgungi's whistle, once, when play begins (not under the title card)
			if (!opened && dt > 0) {
				opened = true;
				sound.music('sara');
			}
			if (phase === 'play') time += dt;
			tick(f, dt, ev);
			for (const i of ev.bloomed) {
				const s = f.beds[i].seed!;
				fx.motes(bedPoint(i, SOIL + 0.6), 8, LOOK[s].petal);
				sound.tone(660 + FIVE.indexOf(s) * 110, 0.35, 0.03, 'sine');
			}
			for (const i of ev.dropped) {
				fx.petals(bedPoint(i, SOIL + 0.5), 20, '#d8c9b4');
				const s = f.beds[i].seed;
				hud.toast(s ? WORDS.dropped(s) : WORDS.growing, 2400);
			}
			// a bloom past its best lets a petal go now and then
			if (Math.floor(t * 2) !== Math.floor((t - dt) * 2)) {
				f.beds.forEach((b, i) => {
					if (b.stage === 'bloom' && b.age > 30 && b.seed) fx.petals(bedPoint(i, SOIL + 0.55), 2, LOOK[b.seed].petal);
				});
			}

			/* ---- input */
			if (phase === 'play') {
				if (input.keyPressed('KeyM')) openPlaces();
				if (input.pressed('b')) cycleSeed(1);
				for (let k = 0; k < FIVE.length; k++)
					if (input.keyPressed(`Digit${k + 1}`)) {
						seed = FIVE[k];
						hud.toast(WORDS.chose(seed), 1200);
					}
				for (const tap of input.taps) onTap(tap.ndc);
			}

			/* ---- the boy */
			speedNow = 0;
			if (busy) {
				busy.t += dt;
				if (busy.fn && busy.t >= busy.at) {
					const fn = busy.fn;
					busy.fn = null;
					fn();
				}
				if (busy.t >= WORK) busy = null;
			} else if (phase === 'play') {
				const mv = input.move;
				const mag = Math.min(1, Math.hypot(mv.x, mv.y));
				if (auto) {
					const p = plan(f, me);
					seed = p.seed;
					if (p.id !== NONE) {
						const x0 = me.x;
						const z0 = me.z;
						if (walkTo(me, face, p.id, dt, tmp)) doWork(p.id);
						speedNow = Math.hypot(me.x - x0, me.z - z0) / Math.max(dt, 1e-6);
					}
				} else if (mag > 0.08) {
					goal = NONE;
					goalWalk = false;
					stickToWorld(mv.x, mv.y, orbit.yaw, dir);
					const l = Math.hypot(dir.x, dir.z) || 1;
					face.x = dir.x / l;
					face.z = dir.z / l;
					me.x += face.x * SPEED * mag * dt;
					me.z += face.z * SPEED * mag * dt;
					settle(me);
					speedNow = SPEED * mag;
				} else if (goal !== NONE) {
					const x0 = me.x;
					const z0 = me.z;
					if (walkTo(me, face, goal, dt, tmp)) {
						const g = goal;
						goal = NONE;
						doWork(g);
					}
					speedNow = Math.hypot(me.x - x0, me.z - z0) / Math.max(dt, 1e-6);
				} else if (goalWalk) {
					const dx = goalPoint.x - me.x;
					const dz = goalPoint.z - me.z;
					const d = Math.hypot(dx, dz);
					if (d < 0.15) goalWalk = false;
					else {
						face.x = dx / d;
						face.z = dz / d;
						const step = Math.min(d, SPEED * dt);
						me.x += face.x * step;
						me.z += face.z * step;
						settle(me);
						speedNow = step / Math.max(dt, 1e-6);
					}
				}
				if (!auto && input.pressed('a')) doWork(front(me.x, me.z, face.x, face.z));
			}
			const want = Math.atan2(face.x, face.z);
			const r = hero.root.rotation.y;
			hero.root.rotation.y = r + Math.atan2(Math.sin(want - r), Math.cos(want - r)) * Math.min(1, dt * 12);
			const y = hero.root.position.y + (place.floor(me.x, me.z) - hero.root.position.y) * Math.min(1, dt * 10);
			hero.root.position.set(me.x, y, me.z);
			hero.update(dt, { speed: speedNow });
			cur = phase === 'play' ? front(me.x, me.z, face.x, face.z) : NONE;

			// what she has been given is in her hand; what is in the basket shows in it
			held.forEach((m, k) => (m.visible = k < f.given));
			inBasket.forEach((m, k) => {
				const s = f.basket[k];
				m.visible = !!s;
				if (s) (m.material as THREE.MeshStandardMaterial).color.set(LOOK[s].petal);
			});

			/* ---- Bari, and the children */
			const toMe = Math.atan2(me.x - BARI_AT.x, me.z - BARI_AT.z) - bariYaw;
			const near = Math.hypot(me.x - BARI_AT.x, me.z - BARI_AT.z) < 7;
			bari.update(dt, { speed: 0, talk: talkLeft > 0, look: near ? Math.max(-1, Math.min(1, Math.atan2(Math.sin(toMe), Math.cos(toMe)))) : 0 });
			stepChildren(dt);
			if (talkLeft > 0) {
				talkLeft -= dt;
				if (talkLeft <= 0) hud.set({ talk: null });
			}

			/* ---- the field drawn, its marks, the smoke over the last row */
			place.update(t, dt, f, cur);
			f.beds.forEach((b, i) => {
				const n = need(b);
				if (phase !== 'play' || n === 'wait') setMark(marks[i], null, '');
				else if (n === 'gather') setMark(marks[i], 'gather', LOOK[b.seed!].petal);
				else setMark(marks[i], n, SIGN_COLOR[n]);
			});
			const next = wantNext(f);
			setMark(bariMark, phase === 'play' && next && f.basket.includes(next) ? 'give' : null, next ? LOOK[next].petal : '');
			smokeT -= dt;
			if (smokeT <= 0) {
				smokeT = 1.1;
				fx.motes(new THREE.Vector3(RUIN.x + (Math.random() - 0.5) * RUIN.w * 0.8, 0.9, RUIN.z), 3, '#f2a2c6');
			}
			fx.update(dt);

			/* ---- the ending */
			if (phase === 'ending') {
				endT += dt;
				if (endT > 3.2) {
					phase = 'over';
					const best = ctx.save.get<number>('best', 0);
					if (!best || time < best) ctx.save.set('best', time);
					// the best is shown only when an earlier day was quicker, as the clock reads it
					const shown = best ? clock(Math.min(best, time)) : null;
					ctx.end({ won: null, title: WORDS.endTitle, text: WORDS.endText, score: WORDS.tally(clock(time), f.wasted, shown !== clock(time) ? shown : null) });
				}
			}

			/* ---- the camera: a little ahead of him, more so on a tall screen, so the rows before him fill it */
			orbit.forward(ahead);
			const lead = FRAME[framed].lead * Math.min(1, orbit.now / 10);
			focus.set(me.x + ahead.x * lead, 0, me.z + ahead.z * lead);
			orbit.update(dt, focus, input);
			fx.shake(camera);
			light.follow(focus);
			refreshHud();
		},
		act(id, arg) {
			if (id === 'places') openPlaces();
			else if (id === 'seed') cycleSeed(1);
			else if (id === 'go') {
				if (typeof arg === 'string') goTo(arg);
				else hud.set({ menu: null });
			}
		},
		debug: () => ({
			phase,
			time: +time.toFixed(2),
			me: { x: +me.x.toFixed(2), z: +me.z.toFixed(2) },
			face: { x: +face.x.toFixed(2), z: +face.z.toFixed(2) },
			front: cur,
			seed,
			jar: f.jar,
			basket: [...f.basket],
			given: f.given,
			wasted: f.wasted,
			gathered: f.gathered,
			/** For a check: the live field, to set a bed's state by hand (`field.beds[4].stage = 'bloom'`). */
			field: f,
			goal,
			busy: !!busy,
			auto,
			beds: f.beds.map((b) => ({ stage: b.stage, seed: b.seed, need: need(b), growth: +b.growth.toFixed(2), water: +b.water.toFixed(1), weeds: b.weeds })),
			children: children.map((c) => ({ x: +c.at.x.toFixed(1), z: +c.at.z.toFixed(1), task: c.task })),
			/** For a check: where a place is on the screen, in canvas pixels, so a tap can be aimed at it. */
			screen: (id: number) => {
				const p = id === SPRING_ID ? SPRING : id === GATE_ID ? BARI_AT : id === RUIN_ID ? RUIN : BEDS[id];
				const v = new THREE.Vector3(p.x, id === GATE_ID ? 1.2 : 0.1, p.z).project(camera);
				const { w, h } = ctx.view();
				return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h };
			}
		}),
		dispose() {
			for (const m of [...marks, bariMark]) m.remove();
			basket.removeFromParent();
			jar.removeFromParent();
			bouquet.removeFromParent();
			for (const x of own) x.dispose();
			hero.dispose();
			bari.dispose();
			for (const c of children) c.a.dispose();
			place.dispose();
			fx.dispose();
			light.dispose();
		}
	};

	// the opening: Bari's request, the seed she needs first, the camera in place before the title card lifts
	pickSeed();
	say(BARI.open, 7);
	orbit.update(0, focus, null);
	refreshHud();
	return handle;
}
