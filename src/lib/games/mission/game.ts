import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudLine, type HudState } from '../core/types';
import { makeOrbit, stickToWorld } from '../core/camera';
import { daylight } from '../world/kit';
import { makeFx } from '../world/fx';
import { makeActor } from '../cast/actor';
import type { Pose } from '../cast/moves';
import { BEYOND, CALL, GATE, KANGRIM, LIGHT, PLACES, REACH, ROAD, SQUARE, TRADE, begin, bandOf, call, callable, makeTown, nameFor, open, pass, slide, tally, tick, type Text } from './town';
import { makeThings } from './things';
import { buildSquare } from './scene';
import { makeFolk, type Live } from './folk';
import { W, lastWords, timeText } from './words';

/**
 * Haewonmek's Mission. The reaper comes to a market square at dusk with the red warrant: five names,
 * each with an age and a trade, and no pictures. Find each in the crowd, stand by them and hold the
 * call while the name is said three times; the right one bows, goes pale and follows. A wrong name
 * burns the warrant: ten seconds of light. Lead the called to the west gate, where Kangrim waits,
 * before the light goes. Brief: `docs/games/mission.md`; rules: `town.ts`.
 */

/** The reaper reads with the red book held up before him. */
const READ: Pose = { ox: -1.3, oz: 0.25, oe: 1.35, ot: 0.5, headX: 0.12 };
const WALK = 3.1;
const RUN = 6.2;
const PALE = '#dfe6ff';
const SPACING = 1.45;
const TRAIL = 320;

type Soul = { line: number; L: Live; phase: 'bow' | 'follow' | 'go' | 'gone'; t: number; x: number; z: number; yaw: number; ink: number; bowed: boolean };

const smooth = (a: number, b: number, x: number) => {
	const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, hud, sound, labels, params } = ctx;
	const quality = ctx.quality();
	const seed = Number(params.seed) > 0 ? Math.floor(Number(params.seed)) : 1 + Math.floor(Math.random() * 999999);
	const town = makeTown(seed);
	if (params.lineup) {
		// a check view: one row per trade, the ages side by side, everyone still and facing south
		const rows = new Map<string, number>();
		for (const p of town.people) {
			const r = ['potter', 'fisher', 'smith', 'weaver', 'farmer', 'monk', 'none'].indexOf(p.trade);
			const n = rows.get(p.trade) ?? 0;
			rows.set(p.trade, n + 1);
			Object.assign(p, { mode: 'stall', x: -10 + n * 1.6, z: -12 + r * 2.4 + (p.trade === 'none' ? 3.6 + Math.floor(n / 12) * 2.4 : 0), yaw: 0, route: -1 });
			if (p.trade === 'none') p.x = -10 + (n % 12) * 1.6;
		}
	}
	const light0 = Number(params.time) > 0 ? Number(params.time) : LIGHT;
	const m = begin(light0);
	const auto = params.auto ?? '';

	/* ---------------------------------------------------------------- the place and its light */
	const day = daylight(ctx, 'golden', { shadow: 34, fog: [70, 300], tweak: { sunI: 2.9, el: 27, az: -78, hemiI: 0.85, exposure: 0.98 } });
	const base = { el: day.look.el, sun: new THREE.Color(day.look.sun), sunI: day.look.sunI, hemiI: day.look.hemiI, sky: new THREE.Color(day.look.hemiSky), env: day.look.env, fog: new THREE.Color(day.look.fog) };
	const late = { sun: new THREE.Color('#ff7446'), sky: new THREE.Color('#8d93c8'), fog: new THREE.Color('#4d4660') };
	/** A cool fill from the camera's side that rises as the sun goes, so a black coat still reads at dusk. */
	const fill = new THREE.DirectionalLight('#9aa0d0', 0.25);
	scene.add(fill, fill.target);
	const things = makeThings();
	const square = buildSquare(things, quality);
	scene.add(square.group);
	// forty figures of twenty-odd parts each: only High lets every limb throw a shadow, and a phone gets Medium at most
	const shade = quality === 'high' && !ctx.view().coarse ? 0.095 : quality === 'low' ? 0.3 : 0.2;
	const folk = makeFolk(scene, town, things, shade);
	const fx = makeFx(scene);

	/* ---------------------------------------------------------------- the two reapers */
	const me = { x: -14.5, z: 0.6, yaw: Math.PI / 2, speed: 0 };
	const startAt = PLACES.find((p) => p.id === params.at);
	if (startAt) Object.assign(me, { x: startAt.x, z: startAt.z, yaw: startAt.yaw });
	if (params.x) me.x = Number(params.x);
	if (params.z) me.z = Number(params.z);
	const reaper = makeActor('haewonmek', { weapon: 'hip' });
	const book = things.make('book');
	book.position.set(0.015, 0.02, 0.07);
	book.rotation.set(-0.3, Math.PI / 2, 0);
	reaper.sockets.off.add(book);
	reaper.root.traverse((o) => (o.castShadow = true));
	scene.add(reaper.root);
	const kangrim = makeActor('kangrim', { weapon: 'hip' });
	kangrim.root.position.set(KANGRIM.x, 0, KANGRIM.z);
	kangrim.root.rotation.y = Math.PI / 2 - 0.2;
	kangrim.root.traverse((o) => (o.castShadow = true));
	scene.add(kangrim.root);

	/* ---------------------------------------------------------------- the rite's rings */
	const ringGeo = new THREE.RingGeometry(0.9, 1, 56).rotateX(-Math.PI / 2);
	const ringMat = new THREE.MeshBasicMaterial({ color: '#c8281e', transparent: true, opacity: 0.85, depthWrite: false });
	const markMat = new THREE.MeshBasicMaterial({ color: '#c8281e', transparent: true, opacity: 0.3, depthWrite: false });
	const ring = new THREE.Mesh(ringGeo, ringMat);
	const mark = new THREE.Mesh(ringGeo, markMat);
	ring.renderOrder = mark.renderOrder = 3;
	ring.visible = mark.visible = false;
	scene.add(ring, mark);

	/* ---------------------------------------------------------------- the camera */
	// the camera keeps out of the gate's roof and from behind the yard walls
	const blocked = (x: number, y: number, z: number) =>
		(x < GATE.x + 1.6 && x > GATE.x - 2.4 && Math.abs(z) < 3.6 && y < 6.4) ||
		(y < 2.5 && (x < SQUARE.x0 - 0.1 || x > SQUARE.x1 + 0.1 || z < SQUARE.z0 - 0.1 || z > SQUARE.z1 + 0.1));
	const tall = ctx.view().aspect < 0.8;
	const orbit = makeOrbit(camera, { yaw: -Math.PI / 2 - 0.3, pitch: tall ? 0.5 : 0.34, dist: tall ? 11 : 8, min: 2.6, max: 68, lift: 1.2, lag: 0.08, low: 0.05, high: 1.5, floor: () => 0, blocked });
	if (params.dist) orbit.dist = Number(params.dist);
	if (params.pitch) orbit.pitch = Number(params.pitch);
	if (params.yaw) orbit.yaw = Number(params.yaw);
	let userPitch = orbit.pitch;
	const focus = new THREE.Vector3();
	const centre = new THREE.Vector3((SQUARE.x0 + SQUARE.x1) / 2, 0, (SQUARE.z0 + SQUARE.z1) / 2);
	orbit.jump(focus.set(me.x, 0, me.z), orbit.yaw, orbit.pitch, orbit.dist);

	/* ---------------------------------------------------------------- where the reaper has been: the souls walk it after him */
	const trailX = new Float32Array(TRAIL);
	const trailZ = new Float32Array(TRAIL);
	let head = 0;
	let count = 0;
	const trailReset = () => {
		count = 0;
		for (let k = 40; k >= 0; k--) {
			head = (head + 1) % TRAIL;
			trailX[head] = me.x - Math.sin(me.yaw) * k * 0.5;
			trailZ[head] = me.z - Math.cos(me.yaw) * k * 0.5;
			count = Math.min(TRAIL, count + 1);
		}
	};
	trailReset();
	const trailAt = (dist: number, out: { x: number; z: number }) => {
		let px = me.x;
		let pz = me.z;
		let left = dist;
		for (let i = 0; i < count; i++) {
			const k = (head - i + TRAIL) % TRAIL;
			const seg = Math.hypot(trailX[k] - px, trailZ[k] - pz);
			if (seg >= left && seg > 0) {
				const f = left / seg;
				out.x = px + (trailX[k] - px) * f;
				out.z = pz + (trailZ[k] - pz) * f;
				return out;
			}
			left -= seg;
			px = trailX[k];
			pz = trailZ[k];
		}
		out.x = px;
		out.z = pz;
		return out;
	};

	/* ---------------------------------------------------------------- words in the air */
	const sayings: { label: ReturnType<typeof labels.add>; until: number }[] = [];
	let clock = 0;
	const say = (who: THREE.Object3D, text: Text, lift: number, seconds: number) => {
		sayings.push({ label: labels.add(who, ctx.t(text.en, text.ko), { lift, kind: 'say' }), until: clock + seconds });
	};
	const later: { at: number; fn: () => void }[] = [];
	const after = (s: number, fn: () => void) => later.push({ at: clock + s, fn });

	/* ---------------------------------------------------------------- state */
	const souls: Soul[] = [];
	let rite: { id: number; t: number; said: number; line: number } | null = null;
	let candidate = -1;
	let goal: { x: number; z: number; id: number } | null = null;
	let burn = 0;
	let ending = -1;
	let ended = false;
	let bows = 0;
	let menuOpen = false;
	const v = new THREE.Vector3();
	const spot = { x: 0, z: 0 };
	const out = { x: 0, z: 0 };
	const live = folk.live;

	const nameOf = (line: number) => town.warrant[line].name;
	const tradeText = (line: number): Text => {
		const l = town.warrant[line];
		const tr = TRADE[l.trade];
		return L(`${l.age} · ${tr.en}`, `${l.age}세 · ${tr.ko}`);
	};

	/* ---------------------------------------------------------------- the call: judged when the third name is said */
	function judge(id: number) {
		const res = call(town, m, id);
		const P = live[id];
		P.hold = false;
		if (!res) return;
		if (res.right) {
			P.taken = true;
			souls.push({ line: res.line, L: P, phase: 'bow', t: 0, x: P.x, z: P.z, yaw: P.yaw, ink: 0, bowed: false });
			P.actor.play('bow', { speed: 0.85 });
			sound.play('bell');
			v.set(P.x, 1.2 * (P.actor.height / 1.7), P.z);
			fx.motes(v, 16, '#e8ecff');
			const n = nameOf(res.line);
			hud.toast(L(`${n.en} follows`, `${n.ko}, 따라온다`));
			after(0.7, () => say(reaper.root, W.ask, 2.25, 2.2));
			const l = town.warrant[res.line];
			after(2.1, () => say(P.actor.root, lastWords(l.trade, bandOf(l.age)), P.actor.height + 0.4, 3.6));
		} else {
			folk.turnAway(id, me.x, me.z);
			sound.play('bad');
			reaper.sockets.off.getWorldPosition(v);
			fx.sparks(v, 22, '#ff6a2a');
			fx.ink(v, undefined, 8, '#2a1410');
			v.set(P.x, P.actor.height + 0.3, P.z);
			labels.pop(v, '−10', '#ff6b4a');
			burn = 1;
			hud.toast(W.burn);
			after(0.9, () => say(P.actor.root, W.stranger, P.actor.height + 0.4, 2.2));
			if (m.over === 'lost') finish();
		}
	}

	function finish() {
		if (ending >= 0) return;
		ending = clock + (m.over === 'won' ? 3.2 : 2.4);
		if (m.over === 'won') say(kangrim.root, W.kangrimWin, 2.2, 4);
		else say(kangrim.root, W.kangrimLose, 2.2, 4);
	}

	function end() {
		ended = true;
		const { left, wrong, through } = tally(m);
		const best = ctx.save.get<number>('best', 0);
		if (m.over === 'won') {
			if (left > best) ctx.save.set('best', left);
			sound.play('win');
			ctx.end({
				won: true,
				title: W.wonTitle,
				text: L(
					`Kangrim takes them on down the road west.${left > best && best > 0 ? ' Your best dusk yet.' : best > 0 ? ` Best: ${best} s of light left.` : ''}`,
					`강림이 그들을 서쪽 길로 데려간다.${left > best && best > 0 ? ' 지금까지 가장 빠른 저녁.' : best > 0 ? ` 최고 기록: 빛 ${best}초 남김.` : ''}`
				),
				score: L(`${left} s of light left · ${wrong} wrong ${wrong === 1 ? 'name' : 'names'}`, `빛 ${left}초 남김 · 잘못 부른 이름 ${wrong}`)
			});
		} else {
			const n = town.warrant.length - through;
			/** Called, but the light went before the gate. */
			const walking = m.following.length;
			sound.play('lose');
			ctx.end({
				won: false,
				title: W.lostTitle,
				text: L(
					`${n} ${n === 1 ? 'name is' : 'names are'} still on the warrant${walking ? `, ${walking} of them still walking behind you` : ''}. ${n === 1 ? 'That one sees' : 'They see'} one more morning.`,
					`적패지에 이름 ${n}개가 남았다${walking ? `. ${walking}명은 아직 뒤따라 걷고 있었다` : ''}. 그들은 아침을 한 번 더 본다.`
				),
				score: L(`${through} of ${town.warrant.length} through the gate · ${wrong} wrong`, `서문을 지난 이 ${through}/${town.warrant.length} · 잘못 부름 ${wrong}`)
			});
		}
	}

	/* ---------------------------------------------------------------- places */
	function openPlaces() {
		menuOpen = true;
		hud.set({
			menu: {
				id: 'go',
				title: W.placesTitle,
				cancel: true,
				dock: 'bottom',
				options: PLACES.map((p) => ({ id: p.id, label: p.name }))
			}
		});
	}
	function closePlaces() {
		menuOpen = false;
		hud.set({ menu: null });
	}
	function jump(id: string) {
		const p = PLACES.find((q) => q.id === id);
		if (!p || m.over) return;
		v.set(me.x, 1, me.z);
		fx.ink(v, undefined, 14, '#141018');
		me.x = p.x;
		me.z = p.z;
		me.yaw = p.yaw;
		me.speed = 0;
		goal = null;
		if (rite) {
			live[rite.id].hold = false;
			rite = null;
		}
		trailReset();
		for (const s of souls)
			if (s.phase === 'follow' || s.phase === 'bow') {
				trailAt(SPACING * (1 + souls.filter((q) => q.phase === 'follow' || q.phase === 'bow').indexOf(s)), spot);
				s.x = spot.x;
				s.z = spot.z;
				if (s.phase === 'bow') s.phase = 'follow';
			}
		v.set(me.x, 1, me.z);
		fx.ink(v, undefined, 14, '#141018');
		orbit.jump(focus.set(me.x, 0, me.z), -Math.PI / 2 + (p.id === 'shrine' ? 0.2 : -0.25), Math.max(orbit.pitch, 0.42), Math.max(9, Math.min(orbit.dist, 22)));
	}

	/* ---------------------------------------------------------------- picking someone or somewhere with a tap */
	const ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
	function tapAt(ndc: THREE.Vector2) {
		const ray = input.ray(camera, ndc).ray;
		let best = -1;
		let bestT = Infinity;
		for (const P of live) {
			if (P.taken) continue;
			v.set(P.x, P.actor.height * 0.55, P.z);
			const t = v.clone().sub(ray.origin).dot(ray.direction);
			if (t < 0) continue;
			const d = ray.distanceToPoint(v);
			const r = 0.42 + t * 0.012;
			if (d < r && t < bestT) {
				best = P.p.id;
				bestT = t;
			}
		}
		if (best >= 0) {
			goal = { x: live[best].x, z: live[best].z, id: best };
			return;
		}
		if (ray.intersectPlane(ground, v)) goal = { x: v.x, z: v.z, id: -1 };
	}

	/* ---------------------------------------------------------------- the pilot, for checks (`?auto=1`, `?auto=wrong`) */
	let pilotWrong = auto === 'wrong';
	const pilot = (): { x: number; z: number; call: boolean; run: boolean } => {
		const left = open(town, m);
		let tx = ROAD.x;
		let tz = ROAD.z;
		let target = -1;
		if (pilotWrong) {
			const l = town.warrant[left[0]];
			const twin = live.find((P) => P.p.trade === l.trade && P.p.id !== l.target && callable(town, m, P.p.id));
			if (twin) target = twin.p.id;
			else pilotWrong = false;
		}
		if (target < 0 && left.length) {
			let bd = Infinity;
			for (const i of left) {
				const P = live[town.warrant[i].target];
				const d = Math.hypot(P.x - me.x, P.z - me.z);
				if (d < bd) {
					bd = d;
					target = P.p.id;
				}
			}
		}
		if (target >= 0) {
			tx = live[target].x;
			tz = live[target].z;
		}
		const dx = tx - me.x;
		const dz = tz - me.z;
		const d = Math.hypot(dx, dz);
		const near = target >= 0 ? d < 1.6 : d < 1;
		if (target >= 0 && near) {
			if (rite && rite.id !== target) return { x: 0, z: 0, call: false, run: false };
			if (candidate !== target && !rite) return { x: dx / d, z: dz / d, call: false, run: false };
			if (rite && rite.t + 1 / 60 >= CALL && pilotWrong) pilotWrong = false;
			return { x: 0, z: 0, call: true, run: false };
		}
		if (near) return { x: 0, z: 0, call: false, run: false };
		return { x: dx / d, z: dz / d, call: false, run: d > 6 };
	};

	/* ---------------------------------------------------------------- the HUD, set only when it changes */
	let hudKey = '';
	const coarse = ctx.view().coarse;
	/** On a phone the prompt names the thumb, not the key. */
	const thumbs = () => coarse || ctx.view().touch;
	function setHud() {
		const following = souls.filter((s) => s.phase === 'follow' || s.phase === 'bow').length;
		const left = open(town, m).length;
		const lines: HudLine[] = town.warrant.map((l, i) => ({
			label: l.name,
			value: m.through.includes(i) ? L(`✓ ${W.gone.en}`, `✓ ${W.gone.ko}`) : m.following.includes(i) ? L(`↝ ${W.follows.en}`, `↝ ${W.follows.ko}`) : tradeText(i)
		}));
		let prompt: HudState['prompt'] = null;
		if (!m.over) {
			if (rite) {
				const n = nameOf(rite.line);
				const k = Math.min(3, rite.said);
				prompt = { text: L(Array(k).fill(n.en).join('… ') + '…', Array(k).fill(n.ko).join('… ') + '…') };
			} else if (candidate >= 0) prompt = thumbs() ? { text: W.holdThumb } : { key: 'Space', text: W.hold };
			else if (following > 0) prompt = { text: W.lead };
			else if (clock < 10) prompt = { text: W.find };
		}
		const secs = Math.ceil(m.time);
		const key = `${secs}|${left}|${following}|${m.through.length}|${prompt ? prompt.text.en : ''}|${burn > 0.5}|${m.over}`;
		if (key === hudKey) return;
		hudKey = key;
		const k = m.time / light0;
		hud.set({
			title: W.title,
			sub: L(`${left} of ${town.warrant.length} to find · ${timeText(m.time)} of light`, `찾을 이름 ${left}/${town.warrant.length} · 빛 ${timeText(m.time)}`),
			bars: [{ id: 'light', label: L(`${W.light.en} ${timeText(m.time)}`, `${W.light.ko} ${timeText(m.time)}`), value: m.time, max: light0, color: burn > 0.5 ? '#ff4a2a' : k > 0.35 ? '#f0b85a' : '#e2603a' }],
			lines,
			prompt,
			actions: m.over ? [] : [{ id: 'places', label: W.places, key: 'M' }]
		});
	}

	hud.banner(W.begin);
	after(1.2, () => say(kangrim.root, W.kangrimStart, 2.2, 4.5));
	setHud();

	/* ---------------------------------------------------------------- one frame */
	const sunDir = day.dir;
	return {
		update(dt, t) {
			clock = t;
			for (let i = later.length - 1; i >= 0; i--)
				if (later[i].at <= clock) {
					const f = later[i].fn;
					later.splice(i, 1);
					f();
				}
			for (let i = sayings.length - 1; i >= 0; i--)
				if (sayings[i].until <= clock) {
					sayings[i].label.remove();
					sayings.splice(i, 1);
				}

			/* ---- the clock, and the end */
			const playing = !m.over && !menuOpen;
			if (!m.over) {
				tick(m, dt);
				if (m.over === 'lost') finish();
			}
			if (ending >= 0 && clock >= ending && !ended) end();
			burn = Math.max(0, burn - dt * 1.2);

			/* ---- the keys that are not the stick */
			if (!m.over && input.keyPressed('KeyM')) {
				if (menuOpen) closePlaces();
				else openPlaces();
			}
			for (const tap of input.taps) if (playing) tapAt(tap.ndc);

			/* ---- where the reaper means to go */
			let wx = 0;
			let wz = 0;
			let calling = false;
			let running = false;
			if (playing) {
				if (auto) {
					const p = pilot();
					wx = p.x;
					wz = p.z;
					calling = p.call;
					running = p.run;
				} else {
					stickToWorld(input.move.x, input.move.y, orbit.yaw, v);
					wx = v.x;
					wz = v.z;
					calling = input.held('a');
					running = input.held('d');
					if (Math.hypot(wx, wz) > 0.12) goal = null;
					else if (goal) {
						if (goal.id >= 0) {
							const P = live[goal.id];
							goal.x = P.x;
							goal.z = P.z;
						}
						const dx = goal.x - me.x;
						const dz = goal.z - me.z;
						const d = Math.hypot(dx, dz);
						if (d < (goal.id >= 0 ? 1.5 : 0.35) || (goal.id >= 0 && live[goal.id].taken)) goal = null;
						else {
							wx = dx / d;
							wz = dz / d;
							running = d > 9;
						}
					}
				}
			}

			/* ---- who is in reach: the nearest who can be called, those ahead first */
			candidate = -1;
			if (playing && !rite) {
				let best = Infinity;
				const fx0 = Math.sin(me.yaw);
				const fz0 = Math.cos(me.yaw);
				for (const P of live) {
					if (P.taken) continue;
					const dx = P.x - me.x;
					const dz = P.z - me.z;
					const d = Math.hypot(dx, dz);
					if (d > REACH || !callable(town, m, P.p.id)) continue;
					const score = d - ((dx * fx0 + dz * fz0) / (d || 1)) * 0.7 - (goal && goal.id === P.p.id ? 2 : 0);
					if (score < best) {
						best = score;
						candidate = P.p.id;
					}
				}
			}

			/* ---- the rite: held, it runs; let go, it stops; the third name judges */
			if (rite && (!calling || !playing)) {
				live[rite.id].hold = false;
				rite = null;
			}
			if (!rite && calling && candidate >= 0 && playing) {
				rite = { id: candidate, t: 0, said: 0, line: nameFor(town, m, candidate) };
				live[candidate].hold = true;
				goal = null;
			}
			if (rite) {
				const P = live[rite.id];
				rite.t += dt;
				const due = Math.min(3, 1 + Math.floor(rite.t / (CALL / 3)));
				while (rite.said < due) {
					rite.said++;
					const n = nameOf(rite.line);
					labels.add(P.actor.root, ctx.t(n.en, n.ko), { lift: P.actor.height + 0.35, kind: 'name', color: '#e0483a', life: 1.2 });
					sound.tone(220 - rite.said * 28, 0.5, 0.07, 'sine', -20);
				}
				me.yaw = turn(me.yaw, Math.atan2(P.x - me.x, P.z - me.z), dt * 8);
				if (rite.t >= CALL) {
					const id = rite.id;
					rite = null;
					judge(id);
				}
			}

			/* ---- moving: never while the rite is read */
			const mag = Math.min(1, Math.hypot(wx, wz));
			const want = rite || !playing ? 0 : mag * (running ? RUN : WALK);
			me.speed = lerp(me.speed, want, Math.min(1, dt * (want > me.speed ? 6 : 9)));
			if (mag > 0.05 && !rite && playing) {
				me.yaw = turn(me.yaw, Math.atan2(wx, wz), dt * 10);
				const nx = me.x + (wx / mag) * me.speed * dt;
				const nz = me.z + (wz / mag) * me.speed * dt;
				slide(nx, nz, 0.42, out);
				// those who stand still do not part: go round them
				for (const P of live) {
					if (P.taken || (P.p.mode === 'walk' && P.away <= 0) || P.p.mode === 'play') continue;
					const dx = out.x - P.x;
					const dz = out.z - P.z;
					const d = Math.hypot(dx, dz);
					const min = P.p.mode === 'sit' || P.p.mode === 'pray' ? 0.85 : 0.7;
					if (d < min && d > 1e-4) {
						out.x = P.x + (dx / d) * min;
						out.z = P.z + (dz / d) * min;
					}
				}
				me.x = out.x;
				me.z = out.z;
			} else if (me.speed < 0.05) me.speed = 0;
			const lx = trailX[head];
			const lz = trailZ[head];
			if (Math.hypot(me.x - lx, me.z - lz) > 0.12) {
				head = (head + 1) % TRAIL;
				trailX[head] = me.x;
				trailZ[head] = me.z;
				count = Math.min(TRAIL, count + 1);
			}
			reaper.root.position.set(me.x, 0, me.z);
			reaper.root.rotation.y = me.yaw;
			reaper.stance(rite ? READ : null);
			reaper.update(dt, { speed: me.speed });

			/* ---- the people of the square */
			folk.update(dt, t, me);

			/* ---- the called: they bow, go pale, and walk after him; at the gate they go on west */
			let k = 0;
			for (const s of souls) {
				const P = s.L;
				s.t += dt;
				if (s.phase === 'bow') {
					if (s.t > 0.55) P.actor.flash(PALE, 1);
					if (s.t > 1.6) s.phase = 'follow';
					P.actor.update(dt, { speed: 0 });
					k++;
					continue;
				}
				if (s.phase === 'gone') continue;
				P.actor.flash(PALE, 1);
				let tx: number;
				let tz: number;
				if (s.phase === 'follow') {
					trailAt(SPACING * (k + 1), spot);
					k++;
					tx = spot.x;
					tz = spot.z;
				} else {
					// through the gate, past Kangrim, and on down the road into the low sun
					const through = s.x < GATE.x - 0.6;
					tx = through ? BEYOND.x : GATE.x - 1.2;
					tz = through ? BEYOND.z + (s.line - 2) * 0.35 : (s.line - 2) * 0.3;
					if (s.x < KANGRIM.x + 0.5 && !s.bowed) {
						s.bowed = true;
						bows++;
						kangrim.play('bow', { speed: 1.1 });
					}
					if (s.x < GATE.x - 2) {
						s.ink = Math.min(1, s.ink + dt * 0.55);
						P.actor.ink(s.ink);
						if (s.ink >= 1) {
							s.phase = 'gone';
							P.actor.root.visible = false;
							continue;
						}
					}
				}
				const dx = tx - s.x;
				const dz = tz - s.z;
				const d = Math.hypot(dx, dz);
				let speed = 0;
				if (s.phase === 'go') {
					speed = d > 0.05 ? 2.2 : 0;
					if (d > 0.05) {
						s.x += (dx / d) * Math.min(d, speed * dt);
						s.z += (dz / d) * Math.min(d, speed * dt);
					}
				} else {
					const f = Math.min(1, dt * 7);
					s.x += dx * f;
					s.z += dz * f;
					speed = (d * f) / Math.max(dt, 1e-4);
				}
				if (d > 0.08) s.yaw = turn(s.yaw, Math.atan2(dx, dz), dt * 7);
				P.actor.root.position.set(s.x, 0, s.z);
				P.actor.root.rotation.y = s.yaw;
				P.actor.update(dt, { speed: speed > 0.25 ? speed : 0 });
			}

			/* ---- the gate: stand at the road with souls behind and they go on through */
			if (!m.over && Math.hypot(me.x - ROAD.x, me.z - ROAD.z) < ROAD.r) {
				let went = 0;
				for (const s of souls)
					if (s.phase === 'follow' && pass(town, m, s.line)) {
						s.phase = 'go';
						went++;
					}
				if (went) {
					sound.play('good');
					v.set(GATE.x, 1.4, 0);
					fx.motes(v, 24, '#f2e8d0');
					if (m.over === 'won') finish();
				}
			}

			kangrim.update(dt, { speed: 0 });

			/* ---- the rings: a faint one under whoever is in reach, the rite's closing in on its soul */
			if (rite) {
				const P = live[rite.id];
				const f = rite.t / CALL;
				ring.visible = true;
				ring.position.set(P.x, 0.03, P.z);
				ring.scale.setScalar(lerp(1.6, 0.42, f * f * (3 - 2 * f)));
				ringMat.opacity = 0.45 + f * 0.5;
				mark.visible = false;
			} else {
				ring.visible = false;
				mark.visible = candidate >= 0;
				if (candidate >= 0) {
					const P = live[candidate];
					mark.position.set(P.x, 0.03, P.z);
					mark.scale.setScalar(0.75 + Math.sin(t * 4) * 0.04);
				}
			}

			/* ---- the light failing: the sun sinks and reddens, the sky dims, the lanterns come up */
			const dark = Math.min(1.2, 1 - m.time / light0 + (m.over === 'lost' ? Math.min(0.2, (clock - (ending - 2.4)) * 0.1) : 0));
			const kk = Math.min(1, dark);
			const el = THREE.MathUtils.degToRad(lerp(base.el, 1.5, kk));
			const az = THREE.MathUtils.degToRad(-78);
			sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
			day.sun.color.copy(base.sun).lerp(late.sun, kk);
			day.sun.intensity = lerp(base.sunI, 0.45, smooth(0, 1, dark));
			day.hemi.intensity = lerp(base.hemiI, 0.75, smooth(0.2, 1, dark));
			fill.intensity = lerp(0.25, 1.3, smooth(0.1, 1, dark));
			day.hemi.color.copy(base.sky).lerp(late.sky, kk);
			scene.environmentIntensity = lerp(base.env, 0.4, smooth(0.15, 1, dark));
			scene.backgroundIntensity = lerp(1, 0.32, smooth(0, 1.2, dark));
			if (scene.fog) (scene.fog as THREE.Fog).color.copy(base.fog).lerp(late.fog, kk);
			square.dusk(dark);
			square.tick(t);

			/* ---- the camera: from his shoulder to the whole square from above */
			const far = smooth(16, 52, orbit.dist);
			// zooming out lifts the camera over the square; zooming back in lets it down to the tilt the player chose
			const floor = lerp(0.05, 0.95, far);
			orbit.pitch = Math.max(userPitch, floor);
			const tilt = orbit.pitch;
			focus.set(lerp(me.x, centre.x, far), 0, lerp(me.z, centre.z, far));
			orbit.update(dt, focus, menuOpen ? null : input);
			// only the player's own drag changes the tilt they come back down to
			const moved = orbit.pitch - tilt;
			if (moved > 0) userPitch = Math.min(1.5, Math.max(userPitch, tilt) + moved);
			else if (moved < 0) userPitch = Math.max(0.05, userPitch + moved);
			fill.position.copy(camera.position);
			fill.position.y += 6;
			fill.target.position.copy(focus);
			day.follow(focus);
			fx.update(dt);
			fx.shake(camera);
			setHud();
		},
		act(id, arg) {
			if (id === 'places') {
				if (menuOpen) closePlaces();
				else openPlaces();
			} else if (id === 'go') {
				closePlaces();
				if (typeof arg === 'string') jump(arg);
			}
		},
		debug: () => ({
			seed,
			time: m.time,
			wrong: m.wrong,
			following: [...m.following],
			through: [...m.through],
			refused: [...m.refused],
			over: m.over,
			me: { x: me.x, z: me.z, yaw: me.yaw, speed: me.speed },
			rite: rite ? { ...rite } : null,
			candidate,
			souls: souls.map((s) => ({ line: s.line, phase: s.phase, x: s.x, z: s.z })),
			warrant: town.warrant.map((l) => ({ name: l.name.en, age: l.age, trade: l.trade, target: l.target, at: [live[l.target].x, live[l.target].z] })),
			bows,
			dist: orbit.dist,
			pitch: orbit.pitch,
			yaw: orbit.yaw,
			menu: menuOpen
		}),
		dispose() {
			for (const s of sayings) s.label.remove();
			folk.dispose();
			reaper.dispose();
			kangrim.dispose();
			book.removeFromParent();
			square.dispose();
			things.dispose();
			fx.dispose();
			scene.remove(ring, mark, fill, fill.target);
			fill.dispose();
			ringGeo.dispose();
			ringMat.dispose();
			markMat.dispose();
			day.dispose();
		}
	};
}
