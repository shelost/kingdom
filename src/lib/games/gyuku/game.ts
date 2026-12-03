import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudAction, type HudBar, type Text } from '../core/types';
import { daylight, painted } from '../world/kit';
import { makeFx } from '../world/fx';
import { buildPlace } from './field';
import { BANDS, makeRig, makeTack, type Rig } from './riders';
import { BALL_R, FIELD, STROKE, clamp, makeMatch, reachAt, step, think, wrap, type MatchEvent, type Reach, type Ride, type Side } from './match';

/**
 * Gyuku (격구): polo on the field below Wolseong, two hwarang a side. You ride for the Blue band with one
 * teammate against two of the Red band; first to three goals, or the most at four minutes.
 *
 * This file is the picture and the telling: it reads the reins, asks `match.ts` what happened, and shows
 * it. The rules are `match.ts`; the riders `riders.ts` (on Jumong's horse); the place `field.ts`.
 *
 * For a check from the address bar:  ?seed=7  the same match every time    ?auto=1  the computer rides for you
 */

const NAMES: [Text, Text] = [L('the Blue band', '푸른 무리'), L('the Red band', '붉은 무리')];
const SHORT: [Text, Text] = [L('Blue', '청'), L('Red', '홍')];
/** How big the ball is drawn: a little larger than the rules' ball, so it reads at a gallop. */
const BALL_DRAW = 0.095;
const DIST = { saddle: 10.5, min: 5.5, max: 150 };

type PlaceId = 'centre' | 'them' | 'us';

const smooth = (k: number) => {
	const t = clamp(k, 0, 1);
	return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

export function start(ctx: GameContext): GameHandle {
	const { scene, camera, input, hud, sound, params, labels } = ctx;
	const quality = ctx.quality();
	const seed = Number(params.seed) > 0 ? Math.floor(Number(params.seed)) : 1 + Math.floor(Math.random() * 99999);
	const auto = params.auto === '1';

	/* ---------------------------------------------------------- the match */

	const m = makeMatch(seed, { you: 0 });
	const mine: Side = m.riders[m.you].side;
	const att = mine === 0 ? 1 : -1;
	const events: MatchEvent[] = [];
	const hands: Ride = { go: 0, turn: 0, spur: false, strike: false };
	const pilot: Ride = { go: 0, turn: 0, spur: false, strike: false };
	const reach: Reach = { f: 0, s: 0, side: 1, d: 0, ok: false, q: 0 };

	/* ---------------------------------------------------------- the place, the light, the riders */

	const sun = daylight(ctx, 'day', { shadow: 34, fog: [170, 760], tweak: { az: 214, el: 38 } });
	const place = buildPlace(scene, quality);
	const fx = makeFx(scene);
	const tack = makeTack();
	const rigs: Rig[] = m.riders.map((r) => {
		const rig = makeRig(tack, r.side, r.id % 2, 5 + r.id * 4);
		scene.add(rig.root);
		return rig;
	});
	const hoof = new THREE.Vector3();
	rigs.forEach((rig, i) => {
		rig.horse.onStep = (leg) => {
			const r = m.riders[i];
			if (r.speed < 6.5 || leg % 2) return;
			rig.horse.hoof(leg, hoof);
			if (hoof.distanceToSquared(camera.position) > 60 * 60) return;
			fx.dust(hoof, 2, '#a99a6e');
			if (i === m.you && leg === 0) sound.play('step', 0.12);
		};
	});

	// the ball: a painted wooden ball, ivory with a red band
	const ballTex = painted(64, (g, s) => {
		g.fillStyle = '#efe5cb';
		g.fillRect(0, 0, s, s);
		g.fillStyle = '#b4322a';
		g.fillRect(0, s * 0.4, s, s * 0.2);
		g.fillStyle = 'rgba(120, 80, 40, 0.25)';
		for (let i = 0; i < 40; i++) g.fillRect((i * 29) % s, (i * 47) % s, 2, 1);
	});
	const ballGeo = new THREE.SphereGeometry(BALL_DRAW, 18, 12);
	const ballMat = new THREE.MeshStandardMaterial({ map: ballTex, roughness: 0.45 });
	const ball = new THREE.Mesh(ballGeo, ballMat);
	ball.castShadow = true;
	scene.add(ball);
	// a soft shadow under it, so a ball in the air is plainly in the air
	const blobGeo = new THREE.CircleGeometry(0.2, 20).rotateX(-Math.PI / 2);
	const blobMat = new THREE.MeshBasicMaterial({ color: '#0d1408', transparent: true, opacity: 0.34, depthWrite: false });
	const blob = new THREE.Mesh(blobGeo, blobMat);
	blob.renderOrder = 2;
	scene.add(blob);
	// the mark: a ring on the grass round the ball, gold when a stroke now would meet it
	const markGeo = new THREE.RingGeometry(0.34, 0.46, 36).rotateX(-Math.PI / 2);
	const markMat = new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: 0, depthWrite: false });
	const mark = new THREE.Mesh(markGeo, markMat);
	mark.renderOrder = 3;
	scene.add(mark);
	// far off, a pale column stands over the ball, and a gold point over your own head
	const beaconGeo = new THREE.CylinderGeometry(0.09, 0.09, 12, 8, 1, true).translate(0, 6, 0);
	const beaconMat = new THREE.MeshBasicMaterial({ color: '#fff4d6', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
	const beacon = new THREE.Mesh(beaconGeo, beaconMat);
	scene.add(beacon);
	const pointGeo = new THREE.ConeGeometry(0.22, 0.42, 4).rotateX(Math.PI);
	const pointMat = new THREE.MeshBasicMaterial({ color: '#f1c24a' });
	const point = new THREE.Mesh(pointGeo, pointMat);
	scene.add(point);

	// an arrow at the screen's edge toward the ball when it is out of sight
	const arrow = document.createElement('div');
	arrow.style.cssText =
		'position:absolute;left:0;top:0;width:0;height:0;border-left:11px solid transparent;border-right:11px solid transparent;border-bottom:20px solid #ffe7a8;filter:drop-shadow(0 0 2px rgba(0,0,0,0.8));opacity:0;pointer-events:none;will-change:transform';
	ctx.overlay.appendChild(arrow);

	/* ---------------------------------------------------------- the camera */

	const cam = { yaw: att > 0 ? 0 : Math.PI, dist: DIST.saddle, lookYaw: 0, lookPitch: 0, idle: 9, place: null as PlaceId | null, saddle: DIST.saddle };
	const target = new THREE.Vector3();
	const want = new THREE.Vector3();
	const v3 = new THREE.Vector3();
	let camCut = true;
	let placeMove = { x: 0, y: 0 };

	function placeShot(id: PlaceId): { x: number; y: number; z: number; yaw: number; pitch: number; dist: number } {
		const wide = ctx.view().aspect >= 1;
		if (id === 'centre') return wide ? { x: 0, y: 0, z: 0, yaw: -Math.PI / 2, pitch: 0.62, dist: 92 } : { x: 0, y: 0, z: 0, yaw: att > 0 ? 0 : Math.PI, pitch: 0.98, dist: 128 };
		const z = (id === 'them' ? att : -att) * FIELD.halfL;
		return { x: 0, y: 1.4, z, yaw: z > 0 ? 0 : Math.PI, pitch: 0.42, dist: 48 };
	}

	function choosePlace(id: string | null) {
		hud.set({ menu: null });
		if (!id) return;
		if (id === 'saddle') {
			if (cam.place) cam.dist = cam.saddle;
			cam.place = null;
		} else {
			if (!cam.place) cam.saddle = cam.dist;
			cam.place = id as PlaceId;
			cam.dist = placeShot(cam.place).dist;
			placeMove = { x: input.move.x, y: input.move.y };
		}
		cam.lookYaw = cam.lookPitch = 0;
		camCut = true;
	}

	function placeCamera(dt: number) {
		const me = m.riders[m.you];
		const b = m.ball;
		cam.dist = clamp(cam.dist * input.zoom, DIST.min, DIST.max);
		const look = input.look;
		if (look.dx || look.dy) {
			cam.lookYaw -= look.dx * 0.005;
			cam.lookPitch = clamp(cam.lookPitch + look.dy * 0.004, -0.5, 1);
			cam.idle = 0;
		} else cam.idle += dt;
		// a look about from the saddle drifts back behind the horse once it is let go
		if (!cam.place && cam.idle > 1.4) {
			const k = 1 - Math.exp(-dt * 2.2);
			cam.lookYaw *= 1 - k;
			cam.lookPitch *= 1 - k;
		}
		const far = smooth((cam.dist - 16) / 70);
		// an upright phone sees little to either side: a wider lens from further back, the horse low in the frame and
		// the field ahead above it, and only a glance toward the ball (the edge arrow finds it when it is off to the side)
		const tall = clamp((1 - ctx.view().aspect) / 0.45, 0, 1);
		const fov = 55 + 9 * tall;
		if (Math.abs(camera.fov - fov) > 0.05) {
			camera.fov = fov;
			camera.updateProjectionMatrix();
		}
		let yaw: number;
		let pitch: number;
		if (cam.place) {
			const p = placeShot(cam.place);
			want.set(p.x, p.y, p.z);
			yaw = p.yaw;
			pitch = p.pitch;
		} else {
			// behind the horse, turned toward the ball so it stays in sight; far out, looking down the field's length
			const dx = b.x - me.x;
			const dz = b.z - me.z;
			const dBall = Math.hypot(dx, dz);
			const lean = clamp(wrap(Math.atan2(dx, dz) - me.yaw), -1.15, 1.15) * 0.6 * (1 - 0.7 * tall) * smooth((dBall - 3) / 12);
			let wantYaw = me.yaw + lean;
			wantYaw += wrap((att > 0 ? 0 : Math.PI) - wantYaw) * far;
			cam.yaw = wrap(cam.yaw + wrap(wantYaw - cam.yaw) * (camCut ? 1 : 1 - Math.exp(-dt * 2.6)));
			yaw = cam.yaw;
			pitch = 0.3 + 0.06 * tall + 0.72 * far;
			const k = Math.min(0.32, 9 / Math.max(dBall, 1)) * (1 - 0.6 * tall);
			const ahead = 1.4 * tall * (1 - far);
			want.set(lerp(me.x + dx * k + Math.sin(me.yaw) * ahead, b.x * 0.4, far), 1.25, lerp(me.z + dz * k + Math.cos(me.yaw) * ahead, b.z * 0.4, far));
		}
		if (camCut) target.copy(want);
		else target.lerp(want, 1 - Math.exp(-dt * 7));
		camCut = false;
		yaw += cam.lookYaw;
		pitch = clamp(pitch + cam.lookPitch, 0.05, 1.48);
		const d = cam.place ? cam.dist : cam.dist * (1 + 0.3 * tall);
		camera.position.set(target.x - Math.sin(yaw) * Math.cos(pitch) * d, target.y + Math.sin(pitch) * d, target.z - Math.cos(yaw) * Math.cos(pitch) * d);
		if (camera.position.y < 0.6) camera.position.y = 0.6;
		camera.lookAt(target);
		const near = clamp(d * 0.02, 0.1, 2);
		if (Math.abs(camera.near - near) > near * 0.2) {
			camera.near = near;
			camera.updateProjectionMatrix();
		}
	}

	/* ---------------------------------------------------------- the HUD */

	const actions: HudAction[] = [{ id: 'places', label: L('Places', '장소'), key: 'M' }];
	const bar: HudBar = { id: 'spur', label: L('Spur', '채찍'), value: 100, max: 100, color: '#d9b45a', side: 'left' };
	let hudKey = '';
	function setHud() {
		const me = m.riders[m.you];
		const secs = Math.ceil(m.clock);
		const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
		const ready = m.phase === 'play' && reach.ok;
		const spur = Math.round(me.reserve * 20) * 5;
		const wind = m.phase === 'play' && me.wind >= 0 ? (me.wind >= 1 ? 2 : 1) : 0;
		const key = `${m.score[0]}|${m.score[1]}|${secs}|${m.phase}|${ready}|${reach.side}|${spur}|${wind}|${ctx.lang()}`;
		if (key === hudKey) return;
		hudKey = key;
		bar.value = spur;
		const sub =
			m.phase === 'ready' ? L(`${clock} · Lining up`, `${clock} · 정렬`) : m.phase === 'goal' ? L(`${clock} · Goal`, `${clock} · 득점`) : m.phase === 'over' ? L('The whistle', '경기 끝') : L(clock, clock);
		hud.set({
			title: L(`${SHORT[0].en} ${m.score[0]} · ${m.score[1]} ${SHORT[1].en}`, `${SHORT[0].ko} ${m.score[0]} · ${m.score[1]} ${SHORT[1].ko}`),
			sub,
			bars: [bar],
			prompt: wind
				? {
						key: 'Space',
						text: ready
							? L('Let go · strike!', '놓아서 치기!')
							: wind === 2
								? L('Full whirl · let go by the ball', '힘껏 휘돌림 · 공 옆에서 놓기')
								: L('Whirling…', '휘돌리는 중…')
					}
				: ready
					? { key: 'Space', text: reach.side > 0 ? L('Strike · off side · hold to whirl', '치기 · 오른쪽 · 누르면 휘돌리기') : L('Strike · near side · hold to whirl', '치기 · 왼쪽 · 누르면 휘돌리기') }
					: null,
			actions
		});
	}

	/* ---------------------------------------------------------- what happens */

	let ended = false;
	let overT = 0;
	let taught = false;
	const tmp = new THREE.Vector3();

	const loud = (x: number, z: number) => clamp(1.2 - Math.hypot(x - camera.position.x, z - camera.position.z) / 70, 0.15, 1);

	function happen(e: MatchEvent) {
		const b = m.ball;
		switch (e.kind) {
			case 'whistle':
				sound.play('drum', 0.6);
				if (!taught) {
					taught = true;
					hud.toast(ctx.view().coarse ? L('Left thumb rides · Strike when the ball shines · hold it to whirl', '왼손 엄지로 말을 몰고 · 공이 빛날 때 치기 · 누르고 있으면 휘돌리기') : L('W spurs on · A D turn · Space strikes when the ball shines · hold it to whirl', 'W 달리기 · A D 돌기 · 공이 빛날 때 Space로 치기 · 누르고 있으면 휘돌리기'), 4200);
				}
				break;
			case 'whirl':
				if (e.rider === m.you) sound.play('swing', 0.2);
				break;
			case 'swing':
				rigs[e.rider].swing(e.side);
				if (e.rider === m.you) sound.play('swing', 0.35);
				break;
			case 'hit': {
				const r = m.riders[e.rider];
				sound.play('wood', (0.35 + e.q * 0.65) * loud(r.x, r.z));
				if (e.q > 0.72 && e.power > 18) {
					fx.ring(tmp.set(b.x, 0.03, b.z), 1.2, '#fff1c9');
					fx.dust(tmp, 4, '#a99a6e');
				}
				if (e.whirl > 0.4) {
					fx.ring(tmp.set(b.x, 0.03, b.z), 1.6 + e.whirl, '#ffd98a');
					fx.jolt(0.15 + 0.2 * e.whirl);
				}
				if (e.rider === m.you)
					labels.pop(
						tmp.set(b.x, 1.2, b.z),
						e.whirl > 0.4 ? ctx.t('Whirled!', '휘돌려 침!') : e.q > 0.8 ? ctx.t('Clean', '정타') : e.q > 0.45 ? ctx.t('Struck', '타격') : ctx.t('Thin', '빗맞음'),
						e.whirl > 0.4 || e.q > 0.8 ? '#ffe08a' : '#f3ead2'
					);
				break;
			}
			case 'miss':
				if (e.rider === m.you) labels.pop(tmp.set(m.riders[e.rider].x, 2.4, m.riders[e.rider].z), ctx.t('Missed', '헛스윙'), '#e6d8c0');
				break;
			case 'board':
				sound.play('wood', Math.min(0.5, e.speed / 30) * loud(b.x, b.z));
				break;
			case 'post':
				sound.play('wood', 0.7 * loud(b.x, b.z));
				fx.sparks(tmp.set(b.x, 0.4, b.z), 6, '#f6e2a0');
				break;
			case 'bump':
				if (e.a === m.you || e.b === m.you) {
					fx.jolt(0.25);
					sound.play('heavy', 0.35);
				}
				break;
			case 'spur':
				if (e.rider === m.you) sound.play('step', 0.5);
				break;
			case 'goal': {
				const ours = e.side === mine;
				hud.banner(L(`Goal for ${NAMES[e.side].en}!`, `${NAMES[e.side].ko} 득점!`), 2400);
				sound.play('gong', 0.8);
				sound.play(ours ? 'good' : 'bad', 0.6);
				fx.ring(tmp.set(b.x, 0.05, Math.sign(b.z) * FIELD.halfL), 4, BANDS[e.side].coat);
				fx.petals(tmp.set(b.x, 2.5, Math.sign(b.z) * FIELD.halfL), 40, ours ? '#f4d27a' : '#e9e2d0');
				if (e.rider === m.you) hud.toast(L('Your stroke', '당신의 타구'), 2200);
				place.cheer();
				break;
			}
			case 'over':
				overT = 0;
				// the drum closes the match; the shell sounds the win or the loss when the card comes up
				sound.play('drum', 0.8);
				break;
		}
	}

	/** the Korean particle after a number read aloud: 영, 삼 and 육 close on a consonant (으로); the rest, and ㄹ, take 로 */
	const ro = (n: number) => ([0, 3, 6].includes(n % 10) ? '으로' : '로');

	function finish() {
		ended = true;
		const [a, b] = m.score;
		const won = m.winner === null ? null : m.winner === mine;
		const score = `${a} : ${b}`;
		ctx.end({
			won,
			title: won === null ? L('Level', '무승부') : won ? L('Victory', '승리') : L('Defeat', '패배'),
			text:
				won === null
					? L(`Level at the whistle, ${a} to ${b}. The stand calls for another match.`, `${a} 대 ${b}, 비긴 채로 경기가 끝났습니다. 관중이 한 판 더 하자고 외칩니다.`)
					: L(
							`${NAMES[m.winner!].en[0].toUpperCase()}${NAMES[m.winner!].en.slice(1)} wins it, ${Math.max(a, b)} to ${Math.min(a, b)}.`,
							`${NAMES[m.winner!].ko}가 ${Math.max(a, b)} 대 ${Math.min(a, b)}${ro(Math.min(a, b))} 이겼습니다.`
						),
			score
		});
	}

	/* ---------------------------------------------------------- one frame */

	const spin = new THREE.Quaternion();
	const axis = new THREE.Vector3();

	function update(dt: number, t: number) {
		// the reins
		let you: Ride | null = null;
		if (m.phase !== 'over') {
			if (auto) you = think(m, m.you, pilot);
			else {
				// the shell holds the stick (and W with A) inside a circle; a thumb leant into the corner means full pace
				// and a full turn together, so the circle is opened out to the square, unchanged along the axes
				const mx = input.move.x;
				const my = input.move.y;
				const big = Math.max(Math.abs(mx), Math.abs(my));
				const open = big > 1e-3 ? Math.hypot(mx, my) / big : 1;
				hands.go = clamp(my * open, -1, 1);
				hands.turn = clamp(mx * open, -1, 1);
				hands.spur = input.pressed('d');
				hands.strike = input.pressed('a');
				hands.hold = input.held('a');
				hands.aim = undefined;
				you = hands;
			}
		} else {
			hands.go = -0.5;
			hands.turn = 0;
			hands.spur = hands.strike = hands.hold = false;
			you = hands;
		}
		if (input.keyPressed('KeyM')) {
			if (cam.place) choosePlace('saddle');
			else openPlaces();
		}
		// any rein given while looking at a place takes the view back to the saddle
		if (cam.place && (hands.strike || hands.spur || Math.abs(input.move.x - placeMove.x) > 0.5 || Math.abs(input.move.y - placeMove.y) > 0.5)) choosePlace('saddle');

		events.length = 0;
		step(m, dt, you, events);
		for (const e of events) happen(e);
		if (m.phase === 'over' && !ended) {
			overT += dt;
			if (overT > 1.4) finish();
		}

		// riders
		for (let i = 0; i < rigs.length; i++) rigs[i].update(dt, m.riders[i]);

		// the ball rolls as it goes
		const b = m.ball;
		const sp = Math.hypot(b.vx, b.vz);
		if (sp > 0.01) {
			axis.set(b.vz, 0, -b.vx).normalize();
			spin.setFromAxisAngle(axis, (sp * dt) / BALL_DRAW);
			ball.quaternion.premultiply(spin);
		}
		ball.position.set(b.x, b.y - BALL_R + BALL_DRAW, b.z);
		const h = b.y - BALL_R;
		blob.position.set(b.x, 0.012, b.z);
		blob.scale.setScalar(1 + h * 0.6);
		blobMat.opacity = 0.34 / (1 + h * 1.5);

		// the mark: what a swing begun now would meet
		reachAt(m, m.you, STROKE.contact, reach);
		const me = m.riders[m.you];
		const close = m.phase === 'play' && reach.d < 7 && reach.f > -1;
		const strong = m.phase === 'play' && reach.ok;
		markMat.color.set(strong ? (reach.q > 0.7 ? '#ffd24a' : '#ffe9a8') : '#f4efe0');
		markMat.opacity = lerp(markMat.opacity, strong ? 0.95 : close ? 0.35 : 0, Math.min(1, dt * 14));
		mark.visible = markMat.opacity > 0.02;
		mark.position.set(b.x, 0.02, b.z);
		mark.scale.setScalar(strong ? 1 + Math.sin(t * 14) * 0.08 : 1);

		// far off: the column over the ball and the point over your head
		const far = smooth((cam.dist - 22) / 40);
		beaconMat.opacity = far * 0.34;
		beacon.visible = far > 0.01;
		beacon.position.set(b.x, 0, b.z);
		point.position.set(me.x, 3.1 + Math.sin(t * 3) * 0.08 + far * 2, me.z);
		point.scale.setScalar(1 + far * 4);
		point.rotation.y = t * 1.5;
		point.visible = far > 0.04 || !!cam.place;

		place.tick(t, dt);
		fx.update(dt);
		placeCamera(dt);
		fx.shake(camera);
		sun.follow(v3.set(me.x * 0.6 + b.x * 0.4, 0, me.z * 0.6 + b.z * 0.4));
		pointTo(b);
		setHud();
	}

	/** The arrow at the screen's edge, when the ball is out of the picture. */
	function pointTo(b: { x: number; y: number; z: number }) {
		const view = ctx.view();
		v3.set(b.x, b.y, b.z).project(camera);
		const behind = v3.z > 1;
		let x = behind ? -v3.x : v3.x;
		let y = behind ? -v3.y : v3.y;
		const inside = !behind && Math.abs(x) < 0.96 && Math.abs(y) < 0.96;
		if (inside || m.phase === 'over') {
			arrow.style.opacity = '0';
			return;
		}
		const k = 0.86 / Math.max(Math.abs(x), Math.abs(y), 1e-6);
		x *= k;
		y *= k;
		const px = ((x + 1) / 2) * view.w;
		const py = ((1 - y) / 2) * view.h;
		const ang = Math.atan2(x, y);
		arrow.style.opacity = '0.9';
		arrow.style.transform = `translate(${(px - 11).toFixed(1)}px, ${(py - 10).toFixed(1)}px) rotate(${ang.toFixed(3)}rad)`;
	}

	function openPlaces() {
		hud.set({
			menu: {
				id: 'places',
				title: L('Places', '장소'),
				dock: 'bottom',
				cancel: true,
				options: [
					{ id: 'saddle', label: L('The saddle', '안장 위'), note: L('Back behind your horse', '내 말 뒤로') },
					{ id: 'centre', label: L('The centre', '한가운데'), note: L('The whole field', '경기장 전체') },
					{ id: 'them', label: L('Their gumun', '상대 구문'), note: L('Where you drive the ball', '공을 넣을 곳'), tint: BANDS[1 - mine].coat },
					{ id: 'us', label: L('Our gumun', '우리 구문'), note: L('The goal you keep', '지킬 곳'), tint: BANDS[mine].coat }
				]
			}
		});
	}

	hud.banner(L('Gyuku · Blue against Red', '격구 · 청 대 홍'), 2200);
	update(0, 0);

	const handle: GameHandle = {
		update,
		act(id, arg) {
			if (id === 'places') {
				if (arg === undefined) openPlaces();
				else choosePlace(arg as string | null);
			}
		},
		debug: () => ({
			phase: m.phase,
			score: [...m.score],
			clock: +m.clock.toFixed(2),
			seed,
			ended,
			you: { x: +me().x.toFixed(2), z: +me().z.toFixed(2), yaw: +me().yaw.toFixed(3), speed: +me().speed.toFixed(2), reserve: +me().reserve.toFixed(2), role: me().role, swing: me().swing },
			ball: { x: +m.ball.x.toFixed(2), y: +m.ball.y.toFixed(2), z: +m.ball.z.toFixed(2), vx: +m.ball.vx.toFixed(2), vz: +m.ball.vz.toFixed(2) },
			reach: { ...reach },
			riders: m.riders.map((r) => ({ id: r.id, side: r.side, role: r.role, x: +r.x.toFixed(1), z: +r.z.toFixed(1), speed: +r.speed.toFixed(1) })),
			cam: { dist: +cam.dist.toFixed(1), place: cam.place, yaw: +cam.yaw.toFixed(2) }
		}),
		dispose() {
			for (const rig of rigs) {
				rig.horse.onStep = null;
				rig.dispose();
			}
			tack.dispose();
			place.dispose();
			fx.dispose();
			sun.dispose();
			for (const x of [ballGeo, ballMat, ballTex, blobGeo, blobMat, markGeo, markMat, beaconGeo, beaconMat, pointGeo, pointMat]) x.dispose();
			for (const o of [ball, blob, mark, beacon, point]) o.removeFromParent();
			arrow.remove();
		}
	};
	// for a check in the console: the rules' match and the riders' rigs
	Object.defineProperty(handle, 'peek', { value: { m, rigs }, enumerable: false });
	return handle;

	function me() {
		return m.riders[m.you];
	}
}
