import * as THREE from 'three';
import { L, type GameContext, type GameHandle, type Text } from '../core/types';
import { makeOrbit, stickToWorld } from '../core/camera';
import type { Label } from '../core/labels';
import { daylight } from '../world/kit';
import { loadSite, type GameSite } from '../world/site';
import { makeActor, type Actor } from '../cast/actor';
import type { Clip } from '../cast/moves';
import type { Dress } from '$lib/walk/figure';
import { COURTS, COURT_IDS, SPEED, WATER, emote, greet, greetable, jump, makePilot, makeWorld, move, rise, stepWorld, tally, yawTo, type Person } from './crowd';
import type { CourtId } from './gods';
import { makeIsletMap } from './map';
import { makeCards, type Card } from './impostor';

/**
 * Pavilion of the Gods: the yearly meeting of the three courts on the islet where their waters join,
 * as a lobby to walk about in. You are a servant of one court; the other servants are the crowd's
 * (`crowd.ts`); the gods stand among their kin on their own court's side of the islet, in the hall of
 * dress's figures, and say their own lines from `people.ts` when greeted.
 */

/* ------------------------------------------------------------------ moves of our own */

/** A raised hand, waved twice: the right arm up and swinging out. */
const WAVE: Clip = {
	dur: 1.6,
	keys: [
		[0, {}],
		[0.16, { wx: -2.65, wz: 0.32, we: 0.5, grip: 0 }],
		[0.32, { wx: -2.65, wz: 0.72, we: 0.15, grip: 0 }],
		[0.48, { wx: -2.65, wz: 0.32, we: 0.5, grip: 0 }],
		[0.64, { wx: -2.65, wz: 0.72, we: 0.15, grip: 0 }],
		[0.8, { wx: -2.6, wz: 0.4, we: 0.4, grip: 0 }],
		[1, {}]
	]
};
/** A god's nod to a greeting; and a deeper one to a servant who bowed first. Head and back only, so what they hold stays still. */
const NOD: Clip = {
	dur: 1.1,
	keys: [
		[0, {}],
		[0.35, { pitch: 0.1, headX: 0.32 }],
		[0.6, { pitch: 0.1, headX: 0.32 }],
		[1, {}]
	]
};
const WARM: Clip = {
	dur: 1.6,
	keys: [
		[0, {}],
		[0.35, { pitch: 0.42, headX: 0.3 }],
		[0.66, { pitch: 0.42, headX: 0.3 }],
		[1, {}]
	]
};

const CSS = `
.pv-map{position:absolute;right:max(.8rem,env(safe-area-inset-right,0px));padding:0;border:0;border-radius:50%;background:none;pointer-events:auto;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.35)}
.pv-map canvas{width:100%;height:100%;display:block;border-radius:50%}
.gl.pv{padding:.08rem .45rem;border-radius:999px;background:rgba(14,18,16,.68);color:var(--c,#fff);font-size:.68rem;font-weight:600;letter-spacing:.02em;text-shadow:0 1px 0 rgba(0,0,0,.6)}
.gl.pv.dead{background:rgba(0,0,0,.88)}
.gl.pv.me{border:1px solid var(--c)}
.gl.pv.god{color:#f6f1e6;border:1px solid var(--c);font-size:.74rem}
.gl.pv.god.done::after{content:' ✓';color:var(--c)}
`;

/* ------------------------------------------------------------------ the site, kept across Again */

let kept: { site: GameSite; timer: ReturnType<typeof setTimeout> } | null = null;

async function takeSite(ctx: GameContext): Promise<GameSite> {
	if (kept) {
		clearTimeout(kept.timer);
		const s = kept.site;
		kept = null;
		ctx.scene.add(s.site.root);
		s.site.setEnv(ctx.scene.environment);
		return s;
	}
	return loadSite(ctx, 'threerealms', { year: 600 });
}

/** Lift the site out before the shell clears the scene; free it unless the game starts again at once. */
function keepSite(site: GameSite): void {
	site.site.root.removeFromParent();
	const k = {
		site,
		timer: setTimeout(() => {
			if (kept !== k) return;
			kept = null;
			site.dispose();
		}, 6000)
	};
	if (kept) kept.site.dispose();
	kept = k;
}

/* ------------------------------------------------------------------ the game */

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);

/** `owed`: time not yet given to the figure's joints; `slot`: which frame of a few it takes its turn on. */
type Fig = { p: Person; actor: Actor; label: Label; text: Text; sitting: boolean; yaw: number; phase: number; owed: number; slot: number };
/** `card`: what stands for the god when far off; `far`: the card is showing. */
type GodFig = { actor: Actor; label: Label; greeted: boolean; owed: number; slot: number; card: Card | null; far: boolean };

export async function start(ctx: GameContext): Promise<GameHandle> {
	const { scene, camera, input, hud, sound, labels } = ctx;
	const quality = ctx.quality();
	const sun = daylight(ctx, 'day', {
		shadow: quality === 'low' ? 16 : 26,
		mapSize: quality === 'high' ? 2048 : 1024,
		fog: [340, 4400],
		// the stage keeps this place on a white sky, as the chronicle's board paints it
		tweak: { top: '#eef0f8', horizon: '#ffffff', below: '#e9e6ef', fog: '#f6f5fa', sun: '#fffaf2', sunI: 2.7, hemiSky: '#f4f2fb', hemiI: 1.05 }
	});
	const site = await takeSite(ctx);
	camera.far = 9000;
	camera.updateProjectionMatrix();
	const ground = { height: (x: number, z: number) => site.height(x, z) };

	const auto = ctx.params.auto === '1';
	const asked = ctx.params.court as CourtId | undefined;
	const saved = ctx.save.get<string>('court', 'living');
	let chosen = !!asked && asked in COURTS;
	const court: CourtId = chosen ? asked! : saved in COURTS ? (saved as CourtId) : 'living';
	if (auto) chosen = true;
	const world = makeWorld({ seed: Number(ctx.params.seed) || 600, ground, court, servants: quality === 'low' ? 8 : 12 });
	const me = world.people.find((p) => p.id === 'me')!;

	const style = document.createElement('style');
	style.textContent = CSS;
	ctx.overlay.appendChild(style);
	const texts: { label: Label; text: Text }[] = [];
	let lang = ctx.lang();
	const word = (x: Text) => ctx.t(x.en, x.ko);

	/* ---------------------------------------------------------- the gods, among their kin */

	const gods = new Map<string, GodFig>();
	for (const g of world.gods) {
		const actor = makeActor(g.id, { crowd: true });
		if (!actor.look) console.warn(`pavilion: the hall has no ${g.id}`);
		actor.root.position.set(g.x, g.y, g.z);
		actor.root.rotation.y = g.yaw;
		scene.add(actor.root);
		const label = labels.add(actor.root, word(g.god.name), { lift: actor.height + 0.62, kind: 'pv god', color: COURTS[g.god.court].colour, far: 21 });
		texts.push({ label, text: g.god.name });
		gods.set(g.id, { actor, label, greeted: false, owed: 0, slot: gods.size % 4, card: null, far: false });
	}
	// far off, each god is a card pictured here once from eight sides: thirty cards are one draw, where
	// thirty gods in full are near a thousand. Beyond the sun's shadow box, so no shadow goes missing.
	const cardAt = quality === 'low' ? 26 : 34;
	const cards = makeCards({ renderer: ctx.renderer, scene, sun: sun.sun, hemi: sun.hemi, count: world.gods.length, tile: quality === 'high' ? 80 : quality === 'low' ? 40 : 56 });
	for (const g of world.gods) {
		const gf = gods.get(g.id)!;
		for (let i = 0; i < 4; i++) gf.actor.update(0.25, { speed: 0 });
		gf.card = cards.bake(gf.actor.root, g.home);
	}
	cards.seal();
	const camTo = new THREE.Vector3();

	/* ---------------------------------------------------------- the servants, and you */

	const figs = new Map<string, Fig>();
	const dressOf = (p: Person): Dress => {
		const c = COURTS[p.court];
		return { kind: 'servant', robe: c.robe, trim: c.trim, legs: c.legs, height: p.woman ? 1.6 : 1.7 };
	};
	const figure = (p: Person): Fig => {
		const actor = makeActor(dressOf(p), { crowd: true, weapon: 'none', seed: hash(p.id + p.court), scale: p.kid ? 0.74 : undefined });
		actor.root.position.set(p.x, p.y, p.z);
		actor.root.rotation.y = p.yaw;
		scene.add(actor.root);
		const text = p.id === 'me' ? L('You', '나') : p.name;
		const label = labels.add(actor.root, word(text), {
			lift: actor.height * (p.kid ? 0.74 : 1) + 0.32,
			kind: `pv ${p.court}${p.id === 'me' ? ' me' : ''}`,
			color: COURTS[p.court].colour,
			far: p.id === 'me' ? Infinity : 36
		});
		return { p, actor, label, text, sitting: false, yaw: p.yaw, phase: (hash(p.id) % 100) / 33, owed: 0, slot: hash(p.id) % 4 };
	};
	for (const p of world.people) figs.set(p.id, figure(p));
	const redress = () => {
		const old = figs.get('me')!;
		old.label.remove();
		old.actor.dispose();
		figs.set('me', figure(me));
	};

	/* ---------------------------------------------------------- the pavilion laid for the meeting */

	// cushions round a low table, one to each court on the side of its water, and one more
	const floorY = ground.height(0, 0) + 1.22;
	const own: (THREE.BufferGeometry | THREE.Material)[] = [];
	const laid = new THREE.Group();
	const cushionGeo = new THREE.BoxGeometry(0.95, 0.12, 0.95);
	const tableGeo = new THREE.BoxGeometry(1.3, 0.34, 1.3);
	own.push(cushionGeo, tableGeo);
	const cloth = (color: string) => {
		const m = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
		own.push(m);
		return m;
	};
	const table = new THREE.Mesh(tableGeo, cloth('#5a2c1e'));
	table.position.set(0, floorY + 0.17, 0);
	laid.add(table);
	for (const [a, color] of [
		[6, '#2c8a68'],
		[240, '#17171b'],
		[130, '#e08db3'],
		[305, '#f4f1ea']
	] as [number, string][]) {
		const c = new THREE.Mesh(cushionGeo, cloth(color));
		const r = (a * Math.PI) / 180;
		c.position.set(Math.cos(r) * 1.75, floorY + 0.06, Math.sin(r) * 1.75);
		c.rotation.y = -r;
		laid.add(c);
	}
	laid.traverse((o) => (o.castShadow = o.receiveShadow = true));
	scene.add(laid);

	/* ---------------------------------------------------------- the camera and the map */

	const at = new THREE.Vector3(me.x, me.y, me.z);
	const orbit = makeOrbit(camera, {
		dist: 6.5,
		min: 2.2,
		max: 620,
		pitch: 0.3,
		low: -0.12,
		high: 1.5,
		lift: 1.25,
		lag: 0.08,
		// the pavilion's roof and posts
		blocked: (x, y, z) => Math.abs(x) < 8.3 && Math.abs(z) < 8.3 && y > floorY - 2 && y < floorY + 10.5,
		floor: (x, z) => Math.max(ground.height(x, z), WATER) + 0.3
	});
	orbit.jump(at, me.yaw + Math.PI, 0.3, 6.5);

	const map = makeIsletMap(ctx.overlay, () => openPlaces(), ctx.t('Map of the islet', '섬 지도'));
	const placeMap = () => {
		const v = ctx.view();
		const shell = ctx.overlay.parentElement;
		const top = shell?.querySelector('header.top') as HTMLElement | null;
		const base = ctx.overlay.getBoundingClientRect();
		const below = top ? top.getBoundingClientRect().bottom - base.top + 10 : 58;
		let size = Math.round(Math.max(84, Math.min(132, Math.min(v.w, v.h) * 0.24)));
		// on a short screen the thumbs come up the right side: the map keeps clear of them
		let room = Infinity;
		for (const el of shell?.querySelectorAll('.thumb') ?? []) {
			const r = el.getBoundingClientRect();
			if (r.width && r.right > base.right - size - 16) room = Math.min(room, r.top - base.top - 8 - below);
		}
		size = Math.max(60, Math.min(size, Math.floor(room)));
		map.place(below, size);
	};
	placeMap();

	/* ---------------------------------------------------------- what happens */

	const v3 = new THREE.Vector3();
	const pilot = auto ? makePilot() : null;
	let ended = false;
	/** When the meeting ends on its own, in the game's time: once every god is greeted. */
	let endAt = Infinity;
	let talk: { god: string; until: number; warm: boolean } | null = null;
	const bubbles: { label: Label; text: Text; until: number }[] = [];
	let mapAt = 0;
	let hudKey = '';
	let menu: 'court' | 'places' | null = null;
	let tNow = 0;
	/** What a frame of ours costs, in ms, averaged: for checks (`debug().cost`). */
	const cost = { pose: 0, site: 0, rest: 0 };
	const clock = () => performance.now();
	const avg = (k: keyof typeof cost, ms: number) => (cost[k] += (ms - cost[k]) * 0.05);

	const near = (p: Person, d: number) => Math.hypot(p.x - me.x, p.z - me.z) < d;
	const whereAmI = (): Text => {
		const r = Math.hypot(me.x, me.z);
		if (me.x > 46 && Math.abs(me.z) < 2) return L('The bridge', '다리');
		if (r < 17) return L('The pavilion', '정자');
		const a = Math.atan2(me.z, me.x);
		let best: CourtId = 'living';
		let bd = Infinity;
		for (const c of COURT_IDS) {
			const d = Math.abs(wrap(a - COURTS[c].angle));
			if (d < bd) {
				bd = d;
				best = c;
			}
		}
		return COURTS[best].bank;
	};

	const chooseCourt = () => {
		menu = 'court';
		hud.set({
			menu: {
				id: 'court',
				title: L('Whose servant are you?', '어느 궁의 시종입니까?'),
				text: L('You wear your court’s colours. Greet the gods of every court.', '모시는 궁의 옷을 입습니다. 세 궁의 신들께 두루 인사하세요.'),
				options: COURT_IDS.map((c) => ({
					id: c,
					label: COURTS[c].name,
					note: c === 'living' ? L('Sobyul’s court, in colour', '소별왕의 궁, 색옷') : c === 'dead' ? L('Daebyul’s court, on black', '대별왕의 궁, 검은 옷') : L('A child who tends Hallakgungi’s beds', '할락궁이의 꽃밭을 가꾸는 아이'),
					tint: COURTS[c].colour
				}))
			}
		});
	};

	const openPlaces = () => {
		if (ended || menu === 'court') return;
		menu = 'places';
		hud.set({
			menu: {
				id: 'places',
				title: L('Go to', '어디로 갈까요'),
				cancel: true,
				dock: 'bottom',
				options: world.places.map((p) => ({ id: p.id, label: p.name }))
			}
		});
	};

	const goTo = (id: string) => {
		const place = world.places.find((p) => p.id === id);
		if (!place) return;
		jump(world, me, place);
		at.set(me.x, me.y, me.z);
		orbit.jump(at, me.yaw + Math.PI, Math.max(0.22, Math.min(0.5, orbit.pitch)), Math.min(orbit.dist, 12));
		talk = null;
	};

	const finish = (all: boolean) => {
		if (ended) return;
		ended = true;
		menu = null;
		talk = null;
		const n = tally(world, me);
		hud.set({ menu: null, prompt: null, talk: null });
		ctx.end({
			won: all ? true : null,
			title: all ? L('Every god greeted', '모든 신께 인사를 올렸습니다') : L('You leave the islet', '섬을 떠납니다'),
			text: L(
				`You greeted ${n.greeted} of the ${n.total} gods${n.greeted ? `, and bowed first to ${n.warm}` : ''}. The meeting goes on without you.`,
				`신 ${n.total}분 가운데 ${n.greeted}분께 인사를 올렸습니다${n.greeted ? `. 먼저 절을 올린 분은 ${n.warm}분입니다` : ''}. 모임은 당신 없이도 이어집니다.`
			),
			score: `${n.greeted} / ${n.total}`
		});
	};

	const say = (who: string, line: Text) => {
		const f = figs.get(who);
		if (!f || !near(f.p, 24)) return;
		// at most two at once: the oldest gives way
		if (bubbles.length >= 2) bubbles.shift()!.label.remove();
		const label = labels.add(f.actor.root, word(line), { kind: 'say', lift: f.actor.height * (f.p.kid ? 0.74 : 1) + 0.72 });
		bubbles.push({ label, text: line, until: tNow + 5.5 });
	};

	const read = () => {
		for (const e of world.events) {
			if (e.kind === 'emote') {
				const f = figs.get(e.who);
				if (!f) continue;
				if (e.emote === 'bow') f.actor.play('bow');
				else if (e.emote === 'hail') f.actor.play(WAVE);
			} else if (e.kind === 'say') say(e.who, e.line);
			else if (e.kind === 'greet') {
				const gf = gods.get(e.god);
				const spot = world.gods.find((g) => g.id === e.god)!;
				gf?.actor.play(e.warm ? WARM : NOD);
				if (e.who !== me.id) continue;
				talk = { god: e.god, until: tNow + 7.5, warm: e.warm };
				if (e.first && gf) {
					gf.greeted = true;
					gf.label.el.classList.add('done');
					if (spot.god.motif) sound.music(spot.god.motif);
					else sound.play('bell', 0.5);
				}
				if (e.warm) hud.toast(L(`${spot.god.name.en} returns your bow`, `${spot.god.name.ko}께서 답례하십니다`));
				const n = tally(world, me);
				// the last god's answer is heard before the end
				if (e.first && n.greeted === n.total) endAt = tNow + 2.6;
			}
		}
		world.events.length = 0;
	};

	const control = (dt: number) => {
		const coarse = ctx.view().coarse;
		const k = (code: string) => input.keyPressed(code);
		if (pilot) {
			const m = pilot(world, me);
			move(world, me, m.vx, m.vz, dt);
			if (m.act === 'bow') emote(world, me, 'bow');
			else if (m.act === 'greet' && m.god) greet(world, me, m.god);
		} else {
			const mv = input.move;
			const len = Math.hypot(mv.x, mv.y);
			if (len > 0.06) {
				const run = input.key('ShiftLeft') || input.key('ShiftRight') || (coarse && len > 0.93);
				const sp = run ? SPEED.run : SPEED.walk * (coarse ? Math.min(1, len / 0.8) : 1);
				stickToWorld(mv.x, mv.y, orbit.yaw, v3);
				move(world, me, (v3.x / len) * sp, (v3.z / len) * sp, dt);
			} else me.speed = 0;
		}
		if (k('KeyE') || k('Space') || k('Touch:a') || k('Pad0:a')) {
			const g = greetable(world, me);
			if (g) greet(world, me, g);
			else if (me.doing === 'sit') rise(me);
			else hud.toast(L('No god near enough to greet', '인사드릴 신이 가까이 없습니다'));
		}
		if (k('KeyJ') || k('Touch:b') || k('Pad0:b')) emote(world, me, 'bow');
		if (k('KeyK') || k('Touch:c') || k('Pad0:c')) {
			if (me.doing === 'sit') rise(me);
			else emote(world, me, 'sit');
		}
		if (k('KeyL') || k('Touch:d') || k('Pad0:d')) emote(world, me, 'hail');
		if (k('KeyM')) openPlaces();
	};

	// a figure's joints are what cost, not its place: those out of view wait, those far off move every
	// few frames with the time they were owed, and anyone near is worked every frame
	const view = new THREE.Frustum();
	const viewM = new THREE.Matrix4();
	const ball = new THREE.Sphere();
	let frame = 0;
	/** Every how many frames a figure standing here is worked: 0 while out of view. */
	const every = (x: number, y: number, z: number, h: number): number => {
		ball.center.set(x, y + h * 0.5, z);
		ball.radius = h * 0.75 + 0.5;
		if (!view.intersectsSphere(ball)) return 0;
		const d = camera.position.distanceTo(ball.center);
		return d < 24 ? 1 : d < 48 ? 2 : 4;
	};
	const due = (o: { owed: number; slot: number }, dt: number, x: number, y: number, z: number, h: number, near = false): number => {
		o.owed += dt;
		const e = near ? 1 : every(x, y, z, h);
		if (!e || (frame + o.slot) % e) return 0;
		const owed = Math.min(o.owed, 1);
		o.owed = 0;
		return owed;
	};

	const pose = (dt: number, t: number) => {
		frame++;
		camera.updateMatrixWorld();
		viewM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
		view.setFromProjectionMatrix(viewM);
		for (const f of figs.values()) {
			const p = f.p;
			f.actor.root.position.set(p.x, p.y, p.z);
			f.yaw += wrap(p.yaw - f.yaw) * Math.min(1, dt * 10);
			f.actor.root.rotation.y = f.yaw;
			const sit = p.doing === 'sit';
			if (sit !== f.sitting) {
				f.sitting = sit;
				f.actor.stance(sit ? 'sit' : null);
			}
			// walking off cuts a bow or a wave short
			if (p.speed > 0.4 && f.actor.playing) f.actor.stop();
			const step = due(f, dt, p.x, p.y, p.z, f.actor.height, p === me);
			if (step) f.actor.update(step, { speed: sit ? 0 : p.speed, talk: p.doing === 'chat' && (t * 0.6 + f.phase) % 3 < 1.1 });
		}
		for (const g of world.gods) {
			const gf = gods.get(g.id)!;
			gf.actor.root.rotation.y = g.yaw;
			const dc = camera.position.distanceTo(camTo.set(g.x, g.y + 1, g.z));
			const far = gf.far ? dc > cardAt - 4 : dc > cardAt;
			if (far !== gf.far) {
				gf.far = far;
				gf.actor.root.visible = !far;
				gf.card!.on = far;
			}
			gf.card!.yaw = g.yaw;
			if (far) {
				gf.owed = Math.min(1, gf.owed + dt);
				continue;
			}
			// a glance at a servant passing close
			let look = 0;
			const d = Math.hypot(me.x - g.x, me.z - g.z);
			if (d < 5 && !g.attend) look = Math.max(-0.75, Math.min(0.75, wrap(yawTo(g.x, g.z, me.x, me.z) - g.yaw)));
			const speaking = !!talk && talk.god === g.id && t < talk.until - 4;
			const step = due(gf, dt, g.x, g.y, g.z, gf.actor.height, d < 5);
			if (step) gf.actor.update(step, { speed: 0, talk: g.talking || speaking, look });
		}
	};

	const showHud = () => {
		const n = tally(world, me);
		const g = !ended && !menu ? greetable(world, me) : null;
		const prompt = g
			? me.greeted.includes(g.id)
				? { key: 'E', text: L(`Speak again with ${g.god.name.en}`, `${g.god.name.ko}와 다시 말씀 나누기`) }
				: { key: 'E', text: L(`Greet ${g.god.name.en}`, `${g.god.name.ko}께 인사`) }
			: me.doing === 'sit'
				? { key: 'K', text: L('Get up', '일어나기') }
				: null;
		const spot = talk ? world.gods.find((x) => x.id === talk!.god) : null;
		const say = spot ? { name: spot.god.name, role: spot.god.role, line: spot.god.line } : null;
		const place = whereAmI();
		const key = `${n.greeted}|${prompt?.text.en ?? ''}|${spot?.id ?? ''}|${place.en}|${me.court}|${ended}|${lang}`;
		if (key === hudKey) return;
		hudKey = key;
		hud.set({
			title: place,
			sub: COURTS[me.court].servant,
			lines: [{ label: L('Greetings', '인사'), value: `${n.greeted} / ${n.total}` }],
			prompt,
			talk: say,
			actions: ended
				? []
				: [
						{ id: 'places', label: L('Places', '장소'), key: 'M' },
						{ id: 'leave', label: L('Leave', '떠나기') }
					]
		});
	};

	if (!chosen) chooseCourt();
	else hud.banner(L('The servants arrive first', '시종들이 먼저 와 있습니다'));

	const handle: GameHandle = {
		update(dt, t) {
			// the shell's thumbs may come after the start: place the map again once they are up
			if (tNow < 0.5 && t >= 0.5) placeMap();
			tNow = t;
			if (!ended && t >= endAt) finish(true);
			const c0 = clock();
			if (!ended && menu !== 'court') control(dt);
			stepWorld(world, dt);
			read();
			const c1 = clock();
			pose(dt, t);
			const c2 = clock();
			avg('pose', c2 - c1);
			// a greeting ends when its time is up or you walk away
			if (talk) {
				const g = world.gods.find((x) => x.id === talk!.god)!;
				if (t > talk.until || Math.hypot(me.x - g.x, me.z - g.z) > 6.5) talk = null;
			}
			for (let i = bubbles.length - 1; i >= 0; i--)
				if (t > bubbles[i].until) {
					bubbles[i].label.remove();
					bubbles.splice(i, 1);
				}
			at.set(me.x, me.y, me.z);
			orbit.update(dt, at, input);
			cards.update(camera);
			sun.follow(at);
			const c3 = clock();
			site.tick(t, dt, camera);
			avg('site', clock() - c3);
			if (ctx.lang() !== lang) {
				lang = ctx.lang();
				for (const x of texts) x.label.set(word(x.text));
				for (const f of figs.values()) f.label.set(word(f.text));
				for (const b of bubbles) b.label.set(word(b.text));
				map.name(ctx.t('Map of the islet', '섬 지도'));
				if (menu === 'court') chooseCourt();
			}
			if (t >= mapAt) {
				mapAt = t + 0.1;
				map.draw(world, me.id, orbit.yaw);
			}
			showHud();
			avg('rest', clock() - c0 - cost.pose - cost.site);
		},
		resize() {
			placeMap();
		},
		act(id, arg) {
			if (id === 'court') {
				if (typeof arg !== 'string' || !(arg in COURTS)) return;
				const c = arg as CourtId;
				ctx.save.set('court', c);
				menu = null;
				hud.set({ menu: null });
				if (c !== me.court) {
					me.court = c;
					me.kid = COURTS[c].kid;
					redress();
				}
				goTo(c);
				hudKey = '';
				hud.banner(L('The servants arrive first', '시종들이 먼저 와 있습니다'));
			} else if (id === 'places') {
				if (arg === undefined) return openPlaces();
				menu = null;
				hud.set({ menu: null });
				if (typeof arg === 'string') goTo(arg);
			} else if (id === 'leave') finish(false);
			else if (id === 'look' && typeof arg === 'string') {
				// for checks: 'yaw,pitch,distance'
				const [y, p, d] = arg.split(',').map(Number);
				orbit.jump(at, y, p, d);
			}
		},
		debug: () => {
			const n = tally(world, me);
			return {
				t: world.t,
				court: me.court,
				menu,
				ended,
				greeted: n.greeted,
				total: n.total,
				warm: n.warm,
				me: { x: +me.x.toFixed(2), z: +me.z.toFixed(2), y: +me.y.toFixed(2), doing: me.doing, yaw: +me.yaw.toFixed(2) },
				near: greetable(world, me)?.id ?? null,
				talk: talk?.god ?? null,
				dist: +orbit.dist.toFixed(1),
				cost: { pose: +cost.pose.toFixed(2), site: +cost.site.toFixed(2), rest: +cost.rest.toFixed(2) },
				people: world.people.map((p) => ({ id: p.id, x: +p.x.toFixed(1), z: +p.z.toFixed(1), doing: p.doing })),
				world
			};
		},
		dispose() {
			// the hall paints some pieces' textures afresh for each figure, and actor.dispose() leaves them
			// (Haemosu's 256×512 normal map, one more at every start): free every texture a figure wore.
			// One the hall shares is only sent to the GPU again when next worn.
			const worn = new Set<THREE.Texture>();
			const wear = (root: THREE.Object3D) =>
				root.traverse((x) => {
					const m = (x as THREE.Mesh).material;
					if (!m) return;
					for (const one of Array.isArray(m) ? m : [m]) for (const v of Object.values(one)) if (v && (v as THREE.Texture).isTexture) worn.add(v as THREE.Texture);
				});
			for (const f of figs.values()) {
				wear(f.actor.root);
				f.label.remove();
				f.actor.dispose();
			}
			for (const g of gods.values()) {
				wear(g.actor.root);
				g.label.remove();
				g.actor.dispose();
			}
			for (const t of worn) t.dispose();
			for (const b of bubbles) b.label.remove();
			laid.removeFromParent();
			for (const x of own) x.dispose();
			map.dispose();
			cards.dispose();
			style.remove();
			sun.dispose();
			keepSite(site);
		}
	};
	handle.update(0, 0);
	return handle;
}
