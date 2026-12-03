import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type HudBar } from '../core/types';
import { makeOrbit, stickToWorld } from '../core/camera';
import { daylight, disposeTree, groundDisc, groundPlane } from '../world/kit';
import { makeFx } from '../world/fx';
import { makeActor, type Actor } from '../cast/actor';
import { idle, makeFighter, separate, type Arena, type Fighter } from '../combat/fighter';
import { makeDuelAi, type Ai, type AiLevel } from '../combat/ai';
import type { Pad } from '../core/input';
import { DUELISTS, duelist, type Duelist } from './roster';

/**
 * Samhan Arena: one against one in a training yard, best of three. The player picks a fighter and an
 * opponent from the line; the camera stands at the player's shoulder and keeps the other in view.
 * Everything that makes a blow land or miss lives in `combat/fighter.ts`; this file is the yard, the
 * rounds and the camera.
 */

const RING = 10.4;
const ROUND_SECONDS = 60;
const WINS = 2;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

type Phase = 'pick' | 'intro' | 'fight' | 'over' | 'done';

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, sound, hud } = ctx;
	const sun = daylight(ctx, 'day', { shadow: 17, fog: [45, 260] });
	const fx = makeFx(scene);
	const yard = buildYard();
	scene.add(yard);

	const orbit = makeOrbit(camera, { yaw: 0.5, pitch: 0.2, dist: 9, min: 2.4, max: 22, lift: 0, lag: 0.12, low: 0.03, high: 1.2 });
	const focus = new THREE.Vector3(0, 1.2, 0);
	let userDist = 3.6;
	let peek = 0;
	let pitch = 0.24;
	/** The way from the player to the other, as a camera yaw: the stick is read along it, so up is always toward the foe. */
	let lineYaw = 0;

	/* ---------------------------------------------------------- the line to choose from */

	type Shown = { d: Duelist; actor: Actor; label: { remove(): void } };
	let line: Shown[] = [];
	const showLine = () => {
		DUELISTS.forEach((d, i) => {
			const a = makeActor(d.cast);
			const t = (i - (DUELISTS.length - 1) / 2) * 0.36;
			a.root.position.set(Math.sin(t) * 6.2, 0, -Math.cos(t) * 6.2 + 4.2);
			a.root.rotation.y = -t;
			a.stance(d.stance ?? 'ready');
			scene.add(a.root);
			const label = ctx.labels.add(a.root, ctx.t(d.name.en, d.name.ko), { lift: a.height + 0.28, color: d.tint });
			line.push({ d, actor: a, label });
		});
	};
	const clearLine = () => {
		for (const s of line) {
			s.label.remove();
			s.actor.dispose();
		}
		line = [];
	};

	/* ---------------------------------------------------------- the bout */

	let phase: Phase = 'pick';
	let phaseT = 0;
	let me: Fighter | null = null;
	let foe: Fighter | null = null;
	let meD: Duelist | null = null;
	let foeD: Duelist | null = null;
	let ai: Ai | null = null;
	let level: AiLevel = 'normal';
	let twoPlayers = false;
	let round = 1;
	let wins = [0, 0];
	let clock = ROUND_SECONDS;
	let freeze = 0;
	let slow = 0;
	let roundWinner: Fighter | null = null;
	let hitsLanded = 0;
	let hitsTaken = 0;

	const arena: Arena = {
		fx,
		sound,
		labels: ctx.labels,
		t: ctx.t,
		bound(p) {
			const r = Math.hypot(p.x, p.z);
			if (r > RING) {
				p.x *= RING / r;
				p.z *= RING / r;
			}
		},
		foes: (f) => (f === me ? (foe ? [foe] : []) : me ? [me] : []),
		onHit(info) {
			if (info.kind === 'hit' || info.kind === 'out') {
				freeze = info.move.heavy ? 0.12 : 0.065;
				if (info.from === me) hitsLanded++;
				else hitsTaken++;
			} else if (info.kind === 'parry' || info.kind === 'break') freeze = 0.09;
			if (info.kind === 'out') {
				slow = 1.1;
				roundWinner = info.from;
			}
		}
	};

	const pickSelf = () => {
		hud.set({
			title: L('Samhan Arena', '삼한 겨루기'),
			sub: L('Choose who you are', '누가 될지 고르세요'),
			bars: [],
			menu: {
				id: 'who',
				dock: 'bottom',
				title: L('Choose your fighter', '싸울 사람을 고르세요'),
				options: DUELISTS.map((d) => ({ id: d.id, label: d.name, note: d.trait, tint: d.tint }))
			}
		});
	};
	const pickFoe = () => {
		hud.set({
			sub: L('Choose who stands against you', '맞설 사람을 고르세요'),
			menu: {
				id: 'vs',
				dock: 'bottom',
				title: L('Choose your opponent', '상대를 고르세요'),
				options: [
					...DUELISTS.map((d) => ({ id: d.id, label: d.name, note: d.nation, tint: d.tint })),
					{ id: 'any', label: L('Whoever steps out', '아무나'), note: L('Drawn by lot', '제비뽑기'), tint: '#8a8f98' }
				].filter((o) => o.id !== meD?.id)
			}
		});
	};
	const pickLevel = () => {
		// two at one board need a keyboard each side: not offered where fingers are the pad
		const coarse = window.matchMedia('(pointer: coarse)').matches;
		hud.set({
			sub: L('How hard a bout?', '어느 정도로 겨룰까요?'),
			menu: {
				id: 'level',
				dock: 'bottom',
				title: L('How hard a bout?', '어느 정도로 겨룰까요?'),
				options: [
					{ id: 'easy', label: L('Sparring', '연습'), note: L('Slow to answer, easy to open', '반응이 느리고 틈이 많습니다'), tint: '#7fbf8a' },
					{ id: 'normal', label: L('A fair bout', '맞수'), note: L('Guards half of what it sees', '본 것의 절반은 막습니다'), tint: '#e3b23c' },
					{ id: 'hard', label: L('For the kingdom', '결전'), note: L('Quick, sure, and it turns cuts', '빠르고 정확하며 받아넘깁니다'), tint: '#d9534a' },
					{ id: 'p2', label: L('A second player', '두 사람이서'), note: L('Same keyboard: arrows and , . / M', '같은 자판: 방향키와 , . / M'), tint: '#8fa8ff' }
				].filter((o) => !coarse || o.id !== 'p2')
			}
		});
	};

	const stand = (d: Duelist, x: number, yaw: number, team: number) => {
		const a = makeActor(d.cast);
		scene.add(a.root);
		const f = makeFighter(d, a, team);
		f.reset(x, 0, yaw);
		return f;
	};
	const beginBout = () => {
		clearLine();
		hud.set({ menu: null });
		me = stand(meD!, -2.7, Math.PI / 2, 0);
		foe = stand(foeD!, 2.7, -Math.PI / 2, 1);
		me.target = foe;
		foe.target = me;
		ai = twoPlayers ? null : makeDuelAi(level);
		round = 1;
		wins = [0, 0];
		hitsLanded = hitsTaken = 0;
		sound.music(meD!.motif);
		beginRound();
	};
	const beginRound = () => {
		me!.reset(-2.7, 0, Math.PI / 2);
		foe!.reset(2.7, 0, -Math.PI / 2);
		ai?.reset();
		clock = ROUND_SECONDS;
		roundWinner = null;
		slow = 0;
		phase = 'intro';
		phaseT = 0;
		hud.banner(L(`Round ${round}`, `${round}회전`), 1100);
		sound.play('drum');
	};
	const endRound = (winner: Fighter | null) => {
		phase = 'over';
		phaseT = 0;
		if (winner) {
			wins[winner.team]++;
			winner.win();
			fx.petals(new THREE.Vector3(winner.pos.x, 2.2, winner.pos.z), 40);
			hud.banner(winner.spec.name, 1800);
		} else hud.banner(L('Even', '무승부'), 1500);
	};

	const intentFrom = (pad: Pad, f: Fighter, yaw: number) => {
		const m = pad.move;
		const w = stickToWorld(m.x, m.y, yaw);
		f.intent.mx = w.x;
		f.intent.mz = w.z;
		f.intent.light = pad.pressed('a');
		f.intent.heavy = pad.pressed('b');
		f.intent.guard = pad.held('c');
		f.intent.dodge = pad.pressed('d');
	};

	const bars = (): HudBar[] => {
		if (!me || !foe) return [];
		return [
			{ id: 'me', label: me.spec.name, value: me.health, max: me.spec.health, color: me.spec.tint, side: 'left', sub: { value: me.guard, max: me.spec.guard }, pips: wins[0] },
			{ id: 'foe', label: foe.spec.name, value: foe.health, max: foe.spec.health, color: foe.spec.tint, side: 'right', sub: { value: foe.guard, max: foe.spec.guard }, pips: wins[1] }
		];
	};

	/* ---------------------------------------------------------- begin */

	showLine();
	const who = duelist(ctx.params.who ?? '');
	const vs = duelist(ctx.params.vs ?? '');
	if (who) {
		meD = who;
		foeD = vs ?? DUELISTS.filter((d) => d !== who)[Math.floor(Math.random() * (DUELISTS.length - 1))];
		level = (['easy', 'normal', 'hard'] as const).find((l) => l === ctx.params.level) ?? 'normal';
		twoPlayers = ctx.params.p2 === '1';
		beginBout();
	} else pickSelf();

	let lineT = 0;

	return {
		act(id, arg) {
			if (id === 'who') {
				meD = duelist(String(arg)) ?? DUELISTS[0];
				sound.play('select');
				sound.music(meD.motif);
				pickFoe();
			} else if (id === 'vs') {
				const others = DUELISTS.filter((d) => d !== meD);
				foeD = arg === 'any' ? others[Math.floor(Math.random() * others.length)] : (duelist(String(arg)) ?? others[0]);
				sound.play('select');
				pickLevel();
			} else if (id === 'level') {
				twoPlayers = arg === 'p2';
				if (!twoPlayers) level = (arg as AiLevel) ?? 'normal';
				sound.play('select');
				beginBout();
			}
		},
		update(dt) {
			phaseT += dt;
			fx.update(dt);

			if (phase === 'pick') {
				// the line stands waiting; the camera drifts along it
				lineT += dt;
				for (const s of line) s.actor.update(dt, {});
				// on a tall screen the chooser covers the lower half: look below the line so it stands in the upper half
				const tall = ctx.view().aspect < 1;
				focus.set(0, tall ? -1.9 : 1.15, -1.6);
				orbit.yaw = Math.sin(lineT * 0.22) * (tall ? 0.16 : 0.28);
				orbit.pitch = tall ? 0.16 : 0.1;
				orbit.dist = tall ? 17 : 9.5;
				orbit.update(dt, focus, null);
				sun.follow(focus);
				return;
			}
			if (!me || !foe) return;

			// a struck blow holds the frame for an instant; the last one of a round plays slowly
			if (freeze > 0) freeze -= dt;
			if (slow > 0) slow -= dt;
			const g = dt * (freeze > 0 ? 0.04 : slow > 0 ? 0.3 : 1);

			if (phase === 'intro') {
				me.intent = idle();
				foe.intent = idle();
				if (phaseT > 1.25) {
					phase = 'fight';
					hud.banner(L('Begin!', '시작!'), 650);
					sound.play('drum');
				}
			} else if (phase === 'fight') {
				if (twoPlayers) {
					intentFrom(input.player(1), me, orbit.yaw);
					intentFrom(input.player(2), foe, orbit.yaw);
				} else {
					intentFrom(input, me, lineYaw);
					foe.intent = ai!.think(g, foe, me);
				}
				clock -= g;
				if (roundWinner) endRound(roundWinner);
				else if (clock <= 0) {
					const a = me.health / me.spec.health;
					const b = foe.health / foe.spec.health;
					endRound(Math.abs(a - b) < 0.01 ? null : a > b ? me : foe);
				}
			} else if (phase === 'over') {
				me.intent = idle();
				foe.intent = idle();
				if (phaseT > 2.9) {
					if (wins[0] >= WINS || wins[1] >= WINS) {
						phase = 'done';
						const won = wins[0] >= WINS;
						ctx.end({
							won: twoPlayers ? null : won,
							title: twoPlayers ? L(`${(won ? me : foe).spec.name.en} takes the yard`, `${(won ? me : foe).spec.name.ko}의 승리`) : won ? L('The yard is yours', '수련장은 당신의 것') : L('Beaten, this time', '이번에는 졌습니다'),
							text: L(`${me.spec.name.en} ${wins[0]} : ${wins[1]} ${foe.spec.name.en}`, `${me.spec.name.ko} ${wins[0]} : ${wins[1]} ${foe.spec.name.ko}`),
							score: L(`Blows landed ${hitsLanded} · taken ${hitsTaken}`, `맞힌 횟수 ${hitsLanded} · 맞은 횟수 ${hitsTaken}`)
						});
					} else {
						round++;
						beginRound();
					}
				}
			}

			me.update(g, arena);
			foe.update(g, arena);
			separate(me, foe);

			/* ---- the camera: at the player's shoulder alone, from the side for two */
			const ux = foe.pos.x - me.pos.x;
			const uz = foe.pos.z - me.pos.z;
			const gap = Math.hypot(ux, uz) || 1e-3;
			peek += -input.look.dx * 0.004;
			peek *= Math.max(0, 1 - dt * (Math.hypot(input.move.x, input.move.y) > 0.2 ? 1.6 : 0.25));
			pitch = Math.max(0.04, Math.min(1.1, pitch + input.look.dy * 0.003));
			userDist = Math.max(2.4, Math.min(20, userDist * input.zoom));
			let yawWant: number;
			if (twoPlayers) {
				focus.set((me.pos.x + foe.pos.x) / 2, 1.15, (me.pos.z + foe.pos.z) / 2);
				// stand square to the line between them, on whichever side the camera already is
				const a = Math.atan2(-uz, ux);
				yawWant = Math.abs(wrap(a - orbit.yaw)) < Math.PI / 2 ? a : a + Math.PI;
				orbit.dist = userDist + 1.4 + gap * 0.85;
			} else {
				// behind the player's sword shoulder and well out to the side, so neither hides the other up close
				lineYaw = Math.atan2(-ux, -uz);
				focus.set(me.pos.x + ux * 0.5, 1.15, me.pos.z + uz * 0.5);
				yawWant = lineYaw + 0.78;
				// a tall screen is narrow: stand further back so both stay in frame
				orbit.dist = (userDist + gap * 0.55) * (ctx.view().aspect < 1 ? 1.55 : 1);
			}
			orbit.yaw += wrap(yawWant + peek - orbit.yaw) * Math.min(1, dt * (twoPlayers ? 2.2 : 3.4));
			orbit.pitch = pitch;
			orbit.update(dt, focus, null);
			fx.shake(camera);
			sun.follow(focus);

			const left = Math.max(0, Math.ceil(clock));
			hud.set({
				title: L(`Round ${round}`, `${round}회전`),
				sub: phase === 'fight' ? L(`${left} s`, `${left}초`) : L('The training yard', '수련장'),
				bars: bars()
			});
		},
		debug: () => ({
			phase,
			phaseT,
			round,
			wins,
			clock,
			freeze,
			slow,
			me: me && { state: me.state, health: me.health, guard: me.guard, x: me.pos.x, z: me.pos.z, yaw: me.yaw, intent: { ...me.intent } },
			foe: foe && { state: foe.state, health: foe.health, guard: foe.guard, x: foe.pos.x, z: foe.pos.z, yaw: foe.yaw, intent: { ...foe.intent } }
		}),
		dispose() {
			clearLine();
			me?.dispose();
			foe?.dispose();
			fx.dispose();
			sun.dispose();
			disposeTree(yard);
		}
	};
}

/* ------------------------------------------------------------------ the yard */

function buildYard(): THREE.Group {
	const g = new THREE.Group();
	g.name = 'yard';
	const field = groundPlane(600, 600, 'grass', 9);
	field.position.y = -0.03;
	g.add(field);
	g.add(groundDisc(RING + 1.1, 'earth', 5));

	const stone = new THREE.MeshStandardMaterial({ color: '#b9b4a6', roughness: 0.9 });
	const kerb = new THREE.Mesh(new THREE.TorusGeometry(RING + 1.1, 0.16, 6, 72).rotateX(Math.PI / 2), stone);
	kerb.scale.y = 0.6;
	kerb.position.y = 0.02;
	kerb.receiveShadow = true;
	g.add(kerb);

	// posts and a rope round the ring, a banner on every other post
	const wood = new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.8 });
	const red = new THREE.MeshStandardMaterial({ color: '#8f1f1b', roughness: 0.7 });
	const postGeo = new THREE.CylinderGeometry(0.09, 0.11, 2.6, 8).translate(0, 1.3, 0);
	const capGeo = new THREE.ConeGeometry(0.14, 0.22, 8).translate(0, 2.7, 0);
	const N = 18;
	const R = RING + 1.9;
	const banners = ['#1f4c9e', '#a81b22', '#8d1217', '#c99424', '#f1ede2', '#5a2a82'];
	for (let i = 0; i < N; i++) {
		const a = (i / N) * Math.PI * 2;
		const post = new THREE.Mesh(postGeo, wood);
		post.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
		post.castShadow = true;
		const cap = new THREE.Mesh(capGeo, red);
		cap.position.copy(post.position);
		g.add(post, cap);
		if (i % 2 === 0) {
			const cloth = new THREE.MeshStandardMaterial({ color: banners[(i / 2) % banners.length], roughness: 0.8, side: THREE.DoubleSide });
			const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.7, 4, 8).translate(0.42, 1.65, 0), cloth);
			const p = flag.geometry.attributes.position;
			for (let k = 0; k < p.count; k++) p.setZ(k, Math.sin(p.getX(k) * 5 + p.getY(k) * 2.2 + i) * 0.06 * p.getX(k));
			flag.geometry.computeVertexNormals();
			flag.position.copy(post.position);
			flag.rotation.y = a + Math.PI / 2;
			flag.castShadow = true;
			g.add(flag);
		}
	}
	const rope = new THREE.Mesh(new THREE.TorusGeometry(R, 0.022, 5, N * 4).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#cdb98a', roughness: 1 }));
	rope.position.y = 1.15;
	g.add(rope);

	// a red-arrow gate at the far side and the great drum beside it
	const gate = new THREE.Group();
	const pillar = new THREE.CylinderGeometry(0.16, 0.18, 6.2, 10).translate(0, 3.1, 0);
	for (const s of [-1, 1]) {
		const p = new THREE.Mesh(pillar, red);
		p.position.x = s * 2.6;
		p.castShadow = true;
		gate.add(p);
	}
	for (const y of [5.1, 5.75]) {
		const beam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 0.16), red);
		beam.position.y = y;
		gate.add(beam);
	}
	for (let i = -5; i <= 5; i++) {
		const spike = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, i === 0 ? 1.3 : 0.95, 5), red);
		spike.position.set(i * 0.46, 5.75 + (i === 0 ? 0.3 : 0.12), 0);
		gate.add(spike);
	}
	gate.position.set(0, 0, -(R + 3.5));
	g.add(gate);

	const drum = new THREE.Group();
	const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.7, 24).rotateX(Math.PI / 2), red);
	const skin = new THREE.Mesh(new THREE.CircleGeometry(0.72, 24), new THREE.MeshStandardMaterial({ color: '#e9dfc4', roughness: 0.9 }));
	skin.position.z = 0.351;
	shell.castShadow = true;
	shell.position.y = 1.5;
	skin.position.y = 1.5;
	const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.5).translate(0, 0.06, 0), wood);
	for (const s of [-1, 1]) {
		const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.4, 0.1).translate(s * 0.9, 1.2, 0), wood);
		leg.castShadow = true;
		drum.add(leg);
	}
	drum.add(shell, skin, frame);
	drum.position.set(5.2, 0, -(R + 1.2));
	drum.rotation.y = -0.4;
	g.add(drum);

	// hills on the horizon, greyed by the air
	const hill = new THREE.MeshStandardMaterial({ color: '#6f8a6c', roughness: 1, flatShading: true });
	for (let i = 0; i < 11; i++) {
		const a = (i / 11) * Math.PI * 2 + 0.3;
		const r = 120 + ((i * 37) % 60);
		const h = 28 + ((i * 53) % 34);
		const m = new THREE.Mesh(new THREE.ConeGeometry(h * 2.1, h, 7, 1), hill);
		m.position.set(Math.sin(a) * r, h / 2 - 1, Math.cos(a) * r);
		m.rotation.y = i;
		g.add(m);
	}
	return g;
}
