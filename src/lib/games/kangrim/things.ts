import * as THREE from 'three';
import type { Dress } from '$lib/walk/figure';
import type { GameContext } from '../core/types';
import type { Label } from '../core/labels';
import { makeActor, type Actor } from '../cast/actor';
import { plainSword } from '../cast/kits';
import type { Pose } from '../cast/moves';
import { disposeTree, painted, speckle } from '../world/kit';
import type { Fx } from '../world/fx';
import { STEP, floorBelow } from './physics';
import type { Level } from './level';
import { LASH_REACH, type Sim, type SimEvent } from './sim';
import { faceAlong, makeBlob, makeRibbon, type Blob, type SideView } from '../world/sideon';
import { bankEast } from './scene';
import { makeHorse, type Horse } from '../jumong/horse';
import { worldOf } from './lands';
import { buildWays } from './ways';

/**
 * Everything in a level that the rules move, drawn: Kangrim and his cord, road money, road ghosts,
 * hooks, cairns, the keepers with their gates and lifts, rafts and falling stones. It reads a `Sim`
 * each frame and draws what it finds; it decides nothing.
 */

export type Things = {
	root: THREE.Group;
	hero: Actor;
	/** Where his feet are drawn this frame. */
	readonly at: THREE.Vector3;
	update(dt: number, t: number, sim: Sim, view: SideView): void;
	on(e: SimEvent, sim: Sim): void;
	dispose(): void;
};

const RED = '#e3261c';
const TOWARD = 0.42;
/** How far behind the play plane those he meets stand, so he passes in front of them. */
const ASIDE = -0.75;

/** How each keeper is dressed, by the id its level gives it. Plain figures: none of them is a named person of the hall. */
const DRESS: Record<string, Dress> = {
	post: { kind: 'servant', robe: '#8a6a45', trim: '#d9cfb6', legs: '#6a5236', height: 1.68, beard: true, grey: true },
	seonang: { kind: 'lady', robe: '#f2eee4', trim: '#c8301e', skirt: '#2b5fb3', height: 1.62 },
	gate: { kind: 'guard', robe: '#34465f', trim: '#c9b36a', armour: '#6a6f77', height: 1.8, beard: true, grey: true, spear: true }
};
const PLAIN: Dress = { kind: 'official', robe: '#5a5f6a', height: 1.72, beard: true };

/** Hanging from the cord: the cord arm straight up, the other out for balance, the legs trailing. */
const HANG: Pose = { wx: -3.0, wz: 0.1, we: 0.08, wt: 0, ox: 0.35, oz: 0.3, oe: 0.45, hipW: 0.3, kneeW: 0.55, hipO: -0.2, kneeO: 0.75, pitch: 0.05 };

export function buildThings(ctx: GameContext, level: Level, sim0: Sim, fx: Fx, waterY: number | null): Things {
	const root = new THREE.Group();
	root.name = 'things';
	ctx.scene.add(root);
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const std = (color: string, rough = 0.9, more: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough, ...more }));
	const v = new THREE.Vector3();
	const dummy = new THREE.Object3D();
	const heading = level.file.heading;
	const world = worldOf(level.file.stop);

	/* ------------------------------------------------------------ Kangrim, and the cord */

	// the living Kangrim of the canon's mortal look: orange-red po, white balloon sleeves and trousers, a white
	// headband over a black topknot, the right eye bound in red silk, a ring-pommel sword at the hip; never the reaper
	const hero = makeActor(
		{ kind: 'official', robe: '#d9481f', trim: '#f4efe4', legs: '#f1ece2', height: 1.78, beard: true, hat: false },
		{ weapon: 'hip', seed: 31, arm: { kind: 'sword', make: (m) => plainSword(m, 0.84, '#9aa0a6', '#7a1a1c') } }
	);
	{
		const cloth = (c: string) => keep(new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, side: THREE.DoubleSide }));
		const head = hero.sockets.head;
		const hair = keep(new THREE.MeshStandardMaterial({ color: '#141216', roughness: 0.45 }));
		const knot = new THREE.Mesh(keep(new THREE.SphereGeometry(0.034, 12, 10)), hair);
		knot.scale.set(1, 1.2, 1);
		knot.position.set(0, 0.262, -0.014);
		const band = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.094, 0.096, 0.026, 28, 1, true)), cloth('#f6f2ea'));
		band.scale.set(1, 1, 1.1);
		band.position.set(0, 0.166, -0.004);
		band.rotation.x = -0.12;
		// a red silk wrap over the right eye only: a slanting band, its knot behind
		const wrap = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.095, 0.095, 0.03, 28, 1, true)), cloth('#c3161c'));
		wrap.scale.set(1, 1, 1.1);
		wrap.position.set(0, 0.13, 0.002);
		wrap.rotation.z = 0.55;
		head.add(knot, band, wrap);
		// white balloon sleeves, a dark sash
		const white = cloth('#f4f1ea');
		for (const a of [0, 1]) {
			let elbow: THREE.Object3D | null = hero.sockets.hand.parent;
			if (a) elbow = hero.sockets.off.parent;
			const shoulder = elbow?.parent;
			for (const j of [shoulder, elbow]) j?.children.forEach((c) => {
				const mesh = c as THREE.Mesh;
				if (mesh.isMesh && c.position.y > -0.2) mesh.material = white;
			});
		}
		const sash = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.2, 0.2, 0.07, 24, 1, true)), cloth('#1b2133'));
		sash.scale.set(1, 1, 0.82);
		sash.position.set(0, 0.04, 0);
		hero.sockets.hip.parent?.add(sash);
	}
	const rig = new THREE.Group();
	rig.add(hero.root);
	root.add(rig);
	hero.root.rotation.y = heading * (Math.PI / 2 - TOWARD);
	const GRIP = sim0.body.grip;
	hero.root.position.y = -GRIP;
	const at = new THREE.Vector3(sim0.body.x, sim0.body.y, 0);
	// a ride: he sits a steppe horse, and the horse carries the facing and the feet
	let horse: Horse | null = null;
	const seatPose: Pose = {};
	if (level.file.mode === 'ride') {
		horse = makeHorse({ coat: 'dun', tack: { cloth: '#8a3a22', trim: '#e6d3a0' }, scale: 0.88, seed: 5 });
		root.add(horse.root);
		horse.mount(hero, hero.sockets.off);
		horse.root.rotation.y = heading * (Math.PI / 2 - TOWARD);
		hero.root.rotation.y = 0;
		hero.root.position.y = 0;
	}
	const ways = buildWays(level, sim0, root, world, hero, horse, fx);
	let airT = 0;
	const vis = () => (horse ? horse.root.visible : rig.visible);

	const coil = new THREE.Mesh(keep(new THREE.TorusGeometry(0.075, 0.02, 6, 14)), keep(new THREE.MeshBasicMaterial({ color: RED, toneMapped: false })));
	coil.rotation.x = Math.PI / 2;
	coil.position.set(0, -0.02, 0.02);
	hero.sockets.hand.add(coil);
	const cord = makeRibbon(12, RED, 0.3);
	const tail = makeRibbon(5, RED, 0.3);
	root.add(cord.mesh, tail.mesh);
	const cordXY = new Float32Array(24);
	const tailXY = new Float32Array(10);
	const shadow = makeBlob(0.62);
	root.add(shadow.mesh);
	let lean = 0;
	let sway = 0;
	let wasRoped = false;
	let lostT = -1;

	/* ------------------------------------------------------------ the red thread he leaves along the road */

	// laid in runs of a few hundred points; a fall or a journey starts a new run, and the oldest runs are reused
	const RUN = 160;
	const RUNS = 60;
	const runs: ReturnType<typeof makeRibbon>[] = [];
	let run: ReturnType<typeof makeRibbon> | null = null;
	let runNext = 0;
	const runXY = new Float32Array((RUN + 1) * 2);
	let runN = 0;
	const lay = (px: number, py: number) => {
		if (!run) {
			if (runs.length < RUNS) {
				run = makeRibbon(RUN + 1, RED, 0.55);
				root.add(run.mesh);
				runs.push(run);
			} else run = runs[runNext++ % RUNS];
			runN = 0;
		}
		if (runN > 0 && Math.hypot(px - runXY[runN * 2 - 2], py - runXY[runN * 2 - 1]) < 0.22) {
			runXY[runN * 2] = px;
			runXY[runN * 2 + 1] = py;
			run.set(runXY, runN + 1, 0.05);
			return;
		}
		runXY[runN * 2] = px;
		runXY[runN * 2 + 1] = py;
		runN++;
		run.set(runXY, runN, 0.05);
		if (runN === RUN) {
			// a full run: the next begins where this one ends, so the thread never parts
			run = null;
			lay(px, py);
		}
	};
	const cut = () => {
		run = null;
		runN = 0;
	};

	/* ------------------------------------------------------------ road money */

	// the money of each land: Yan's knife money in the east, punch-marked silver bars in India, round silver
	// in Persia and the Greek west, and on the road of the dead the holed coin the living put in a coffin
	let coinGeo: THREE.BufferGeometry;
	if (world.coin === 'knife') {
		const k = new THREE.Shape();
		k.moveTo(0.34, 0.05);
		k.quadraticCurveTo(0.05, 0.12, -0.2, 0.06);
		k.lineTo(-0.2, -0.02);
		k.quadraticCurveTo(0.05, 0.02, 0.34, -0.06);
		k.closePath();
		const ring = new THREE.Shape();
		ring.absarc(-0.29, 0.02, 0.08, 0, Math.PI * 2, false);
		const eye = new THREE.Path();
		eye.absarc(-0.29, 0.02, 0.04, 0, Math.PI * 2, true);
		ring.holes.push(eye);
		coinGeo = keep(new THREE.ExtrudeGeometry([k, ring], { depth: 0.04, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -0.02).scale(1.05, 1.6, 1));
	} else if (world.coin === 'bar') {
		coinGeo = keep(new THREE.BoxGeometry(0.34, 0.2, 0.05));
	} else if (world.coin === 'round') {
		coinGeo = keep(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 18).rotateX(Math.PI / 2));
	} else {
		const coinShape = new THREE.Shape();
		coinShape.absarc(0, 0, 0.21, 0, Math.PI * 2, false);
		const hole = new THREE.Path();
		hole.moveTo(-0.06, -0.06);
		hole.lineTo(-0.06, 0.06);
		hole.lineTo(0.06, 0.06);
		hole.lineTo(0.06, -0.06);
		hole.closePath();
		coinShape.holes.push(hole);
		coinGeo = keep(new THREE.ExtrudeGeometry(coinShape, { depth: 0.04, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, -0.02));
	}
	const coins = new THREE.InstancedMesh(coinGeo, std(world.metal, 0.35, { metalness: 0.45, emissive: new THREE.Color(world.metal).multiplyScalar(0.7), emissiveIntensity: 0.75 }), Math.max(1, level.coins.length));
	coins.count = level.coins.length;
	coins.frustumCulled = false;
	coins.castShadow = true;
	root.add(coins);
	/** Seconds since each coin was taken, or -1. */
	const coinGone = new Float32Array(level.coins.length).fill(-1);

	/* ------------------------------------------------------------ road ghosts */

	const wispPts: THREE.Vector2[] = [];
	for (let i = 0; i <= 12; i++) {
		const k = i / 12;
		// a round head drawn out into a tail
		const r = k < 0.35 ? Math.sin((k / 0.35) * Math.PI * 0.5) * 0.3 : 0.3 * Math.pow(1 - (k - 0.35) / 0.65, 1.4);
		wispPts.push(new THREE.Vector2(Math.max(0.001, r), 0.34 - k * 1.05));
	}
	const wispGeo = keep(new THREE.LatheGeometry(wispPts, 14));
	const wispMat = keep(new THREE.MeshBasicMaterial({ color: '#e9f0f3', transparent: true, opacity: 0.55, depthWrite: false }));
	const coreMat = keep(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, depthWrite: false }));
	const veilGeo = keep(new THREE.CircleGeometry(1, 16));
	const veilMat = keep(new THREE.MeshBasicMaterial({ color: '#4a5560', transparent: true, opacity: 0.42, depthWrite: false }));
	const knotGeo = keep(new THREE.TorusKnotGeometry(0.17, 0.034, 44, 5, 2, 3));
	const redMat = keep(new THREE.MeshBasicMaterial({ color: RED, toneMapped: false }));
	const ghosts = sim0.ghosts.map(() => {
		const g = new THREE.Group();
		const wisp = new THREE.Group();
		const outer = new THREE.Mesh(wispGeo, wispMat);
		const inner = new THREE.Mesh(wispGeo, coreMat);
		inner.scale.setScalar(0.55);
		inner.position.y = 0.06;
		const veil = new THREE.Mesh(veilGeo, veilMat);
		veil.scale.set(0.12, 0.16, 1);
		veil.position.set(0, 0.1, 0.27);
		outer.renderOrder = 2;
		inner.renderOrder = 3;
		veil.renderOrder = 3;
		wisp.add(outer, inner, veil);
		const knot = new THREE.Mesh(knotGeo, redMat);
		knot.visible = false;
		g.add(wisp, knot);
		root.add(g);
		return { g, wisp, knot, was: 'drift' as string };
	});

	/* ------------------------------------------------------------ hooks: an iron ring on a pine that leans over the gap */

	const iron = std('#34343a', 0.5, { metalness: 0.6 });
	const timber0 = std('#6b4a30', 0.88);
	const bark = std('#74483a', 0.92);
	const needles = std('#2f5a3a', 0.95, { flatShading: true });
	const ringGeo = keep(new THREE.TorusGeometry(0.21, 0.045, 8, 18));
	const haloGeo = keep(new THREE.RingGeometry(0.3, 0.5, 28));
	const clumpGeo = keep(new THREE.IcosahedronGeometry(1, 1).scale(1, 0.42, 0.85));
	const hooks = level.hooks.map((hk) => {
		const ring = new THREE.Mesh(ringGeo, iron);
		ring.position.set(hk.x, hk.y, 0);
		ring.castShadow = true;
		const haloMat = keep(new THREE.MeshBasicMaterial({ color: '#ffd66b', transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false, fog: false }));
		const halo = new THREE.Mesh(haloGeo, haloMat);
		halo.position.set(hk.x, hk.y, 0.05);
		halo.renderOrder = 4;
		root.add(ring, halo);
		// the pine stands on the nearest ground east of the hook and leans out to it
		if (world.hook === 'none') return { halo, haloMat };
		if (world.hook === 'beam' || world.hook === 'mast') {
			// a post standing up out of the ground, or the mast of a ship below, with an arm out over the gap
			const foot = hk.y - 12;
			const pole = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.16, 0.2, hk.y + 1.4 - foot, 7).translate(0, (hk.y + 1.4 - foot) / 2, 0)), world.hook === 'mast' ? bark : timber0);
			pole.position.set(hk.x + 1.6, foot, -1.6);
			const arm = new THREE.Mesh(keep(new THREE.BoxGeometry(2.2, 0.16, 0.16)), world.hook === 'mast' ? bark : timber0);
			arm.position.set(hk.x + 0.6, hk.y + 1.2, -1.2);
			arm.rotation.y = 0.5;
			const line = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.02, 0.02, 1.0, 4)), redMat);
			line.position.set(hk.x, hk.y + 0.7, 0);
			pole.castShadow = arm.castShadow = true;
			root.add(pole, arm, line);
			return { halo, haloMat };
		}
		const bank = bankEast(level, hk.x, (waterY ?? 0) + 0.4);
		const base = bank ? new THREE.Vector3(bank.x + 1.3, bank.y - 0.3, -3.7) : new THREE.Vector3(hk.x + 4, hk.y - 6, -3.7);
		const tip = new THREE.Vector3(hk.x + 0.9, hk.y + 1.5, -1.5);
		const curve = new THREE.CatmullRomCurve3([base, new THREE.Vector3(base.x - 0.3, base.y + 2.8, base.z + 0.4), new THREE.Vector3((base.x + tip.x) / 2 + 0.4, (base.y + tip.y) / 2 + 1.6, -2.5), tip]);
		const trunk = new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 14, 0.2, 7)), bark);
		trunk.castShadow = true;
		root.add(trunk);
		for (const [dx, dy, dz, s] of [
			[0.2, 0.75, 0, 1.9],
			[-1.4, 0.2, 0.4, 1.3],
			[1.5, -0.1, -0.3, 1.2]
		]) {
			if (world.hook === 'bough') break;
			const c = new THREE.Mesh(clumpGeo, needles);
			c.position.set(tip.x + dx, tip.y + dy, tip.z + dz);
			c.scale.setScalar(s);
			c.castShadow = true;
			root.add(c);
		}
		const bough = (a: THREE.Vector3, b: THREE.Vector3, r: number, mat: THREE.Material) => {
			const len = a.distanceTo(b);
			const m = new THREE.Mesh(keep(new THREE.CylinderGeometry(r, r * 1.25, len, 6)), mat);
			m.position.copy(a).add(b).multiplyScalar(0.5);
			m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
			m.castShadow = true;
			root.add(m);
		};
		const over = new THREE.Vector3(hk.x, hk.y + 0.7, 0);
		bough(tip, over, 0.085, bark);
		bough(over, new THREE.Vector3(hk.x, hk.y + 0.2, 0), 0.02, redMat);
		return { halo, haloMat };
	});

	/* ------------------------------------------------------------ cairns: a traveller's pile of stones, rags tied on once he has passed */

	const stoneGeo = keep(new THREE.IcosahedronGeometry(1, 1));
	const greys = [std('#8f8b80', 0.95, { flatShading: true }), std('#a39f93', 0.95, { flatShading: true }), std('#77736a', 0.95, { flatShading: true })];
	const stripGeo = keep(new THREE.PlaneGeometry(0.1, 0.62).translate(0, -0.31, 0));
	const five = ['#c3161c', '#f1ede2', '#c3161c', '#f1ede2', '#c3161c'].map((c) => keep(new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })));
	const stick = std('#5a4028');
	const stickGeo = keep(new THREE.CylinderGeometry(0.025, 0.035, 2.3, 5).translate(0, 1.15, 0));
	const cairns = level.checkpoints.map((c, n) => {
		const g = new THREE.Group();
		let y = 0;
		[0.56, 0.47, 0.4, 0.31, 0.24, 0.16].forEach((r, i) => {
			const s = new THREE.Mesh(stoneGeo, greys[(i + n) % 3]);
			s.scale.set(r * 1.25, r * 0.62, r * 1.1);
			s.position.set(Math.sin(i * 2.4 + n) * 0.07, y + r * 0.5, Math.cos(i * 1.7 + n) * 0.06);
			s.rotation.y = i * 1.3 + n;
			s.castShadow = true;
			s.receiveShadow = true;
			y += r * 0.98;
			g.add(s);
		});
		const pole = new THREE.Mesh(stickGeo, stick);
		pole.position.set(0.34, 0, -0.1);
		pole.rotation.z = -0.1;
		const rags = new THREE.Group();
		rags.position.set(0.57, 2.24, -0.1);
		const strips = five.map((m, i) => {
			const s = new THREE.Mesh(stripGeo, m);
			s.position.set((i - 2) * 0.035, -i * 0.05, i * 0.012);
			rags.add(s);
			return s;
		});
		rags.visible = false;
		g.add(pole, rags);
		g.position.set(c.x, c.y, -1.35);
		root.add(g);
		return { g, rags, strips };
	});

	/* ------------------------------------------------------------ the keepers, their gates and their lifts */

	const timber = std('#6b4a30', 0.88);
	const planks = keep(
		new THREE.MeshStandardMaterial({
			roughness: 0.85,
			map: painted(128, (g, s) => {
				g.fillStyle = '#7a3f2c';
				g.fillRect(0, 0, s, s);
				speckle(g, s, 500, '#9a5a3e', '#4d2518', 2, 11);
				g.strokeStyle = 'rgba(20,10,6,0.6)';
				g.lineWidth = 2;
				for (let i = 0; i <= 4; i++) {
					g.beginPath();
					g.moveTo((i * s) / 4, 0);
					g.lineTo((i * s) / 4, s);
					g.stroke();
				}
				g.fillStyle = '#2a2a30';
				for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) g.fillRect((i + 0.5) * (s / 4) - 3, (j + 0.5) * (s / 4) - 3, 6, 6);
			})
		})
	);
	const wicker = keep(
		new THREE.MeshStandardMaterial({
			roughness: 0.95,
			map: painted(128, (g, s) => {
				g.fillStyle = '#8a7046';
				g.fillRect(0, 0, s, s);
				g.lineWidth = 2;
				for (let i = 0; i < 26; i++) {
					g.strokeStyle = i % 2 ? '#5f4a2a' : '#b09866';
					g.beginPath();
					g.moveTo(0, (i * s) / 26);
					for (let x = 0; x <= s; x += 16) g.lineTo(x, (i * s) / 26 + Math.sin(x * 0.2 + i) * 2);
					g.stroke();
				}
			})
		})
	);
	const thatch = std('#b59a5a', 0.98);
	const spiritRed = std('#8a1418', 0.7);
	const roofTile = std('#4b4f55', 0.8);
	const cloudMat = keep(new THREE.MeshStandardMaterial({ color: '#f6f8fa', roughness: 1, transparent: true, opacity: 0.94, emissive: '#aab4bd', emissiveIntensity: 0.35 }));
	const puffGeo = keep(new THREE.IcosahedronGeometry(1, 2));
	const cakeMat = [std('#f3ecdd'), std('#7a3d2a')];
	const cake = new THREE.Group();
	const cakeGeo = keep(new THREE.BoxGeometry(0.26, 0.07, 0.26));
	[0, 1, 0].forEach((m, i) => {
		const layer = new THREE.Mesh(cakeGeo, cakeMat[m]);
		layer.position.y = i * 0.07;
		cake.add(layer);
	});
	cake.visible = false;
	root.add(cake);
	let cakeT = -1;
	const cakeFrom = new THREE.Vector3();
	const cakeTo = new THREE.Vector3();

	const coarse = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
	const keepers = level.guardians.map((g, i) => {
		const actor = makeActor(g.spec.cast ?? g.spec.dress ?? DRESS[g.spec.id] ?? PLAIN, { seed: 7 + i * 13, weapon: g.spec.cast ? 'hip' : undefined });
		actor.root.position.set(g.x, g.y, ASIDE);
		// they face the way he comes from
		actor.root.rotation.y = -heading * (Math.PI / 2 - TOWARD);
		root.add(actor.root);
		const name = ctx.labels.add(actor.root, ctx.t(g.spec.name.en, g.spec.name.ko), { lift: actor.height + 0.22, kind: 'name', far: 70 });
		// a gate across the road: two posts, a roofed beam, and a leaf that swings back out of his way
		let leaf: THREE.Group | null = null;
		if (g.barrier.length) {
			const cx = g.barrier[0][0] + 0.5;
			const y0 = Math.min(...g.barrier.map((c) => c[1]));
			const tall = Math.max(...g.barrier.map((c) => c[1])) + 1 - y0;
			const kind = g.spec.gate ?? (g.spec.id === 'gate' ? 'stone' : 'wicker');
			const grand = kind === 'pass' || kind === 'stone' || kind === 'spirit';
			const gate = new THREE.Group();
			gate.position.set(cx, y0, 0);
			const postGeo = keep(new THREE.CylinderGeometry(0.17, 0.2, tall + 0.5, 8).translate(0, (tall + 0.5) / 2, 0));
			for (const z of [-1.45, 1.05]) {
				const p = new THREE.Mesh(postGeo, timber);
				p.position.z = z;
				gate.add(p);
			}
			const beam = new THREE.Mesh(keep(new THREE.BoxGeometry(0.3, 0.26, 3.5)), timber);
			beam.position.set(0, tall + 0.35, -0.2);
			gate.add(beam);
			// a small roof over the beam, its ridge running across the road
			const roofShape = new THREE.Shape();
			roofShape.moveTo(-1.25, 0);
			roofShape.quadraticCurveTo(-0.5, 0.25, 0, 0.75);
			roofShape.quadraticCurveTo(0.5, 0.25, 1.25, 0);
			roofShape.lineTo(1.05, -0.12);
			roofShape.lineTo(-1.05, -0.12);
			roofShape.closePath();
			const roof = new THREE.Mesh(keep(new THREE.ExtrudeGeometry(roofShape, { depth: 4.1, bevelEnabled: false }).translate(0, 0, -2.05)), kind === 'spirit' ? spiritRed : grand ? roofTile : thatch);
			roof.position.set(0, tall + 0.6, -0.2);
			gate.add(roof);
			leaf = new THREE.Group();
			leaf.position.set(0, 0, -1.3);
			const panel = new THREE.Mesh(keep(new THREE.BoxGeometry(grand ? 0.34 : 0.22, tall - 0.1, 2.25).translate(0, tall / 2, 1.14)), grand ? planks : wicker);
			leaf.add(panel);
			gate.add(leaf);
			if (grand) {
				// the wall the gate stands in, running back from the road
				const wall = new THREE.Mesh(keep(new THREE.BoxGeometry(0.9, tall * 0.72, 34).translate(0, tall * 0.36 - 1, -18.6)), std(kind === 'pass' ? '#b89a6a' : kind === 'spirit' ? '#241c22' : '#b7ac98', 0.95));
				const coping = new THREE.Mesh(keep(new THREE.BoxGeometry(1.2, 0.2, 34).translate(0, tall * 0.72 - 1, -18.6)), roofTile);
				gate.add(wall, coping);
			} else if (kind === 'palisade') {
				// a village palisade running back from the gate: sharpened stakes, close set
				const stakes = new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.11, 0.13, tall + 0.6, 6).translate(0, (tall + 0.6) / 2 - 0.4, 0)), timber, 60);
				for (let j = 0; j < 60; j++) {
					dummy.position.set((j % 2) * 0.08, 0, -1.9 - j * 0.28);
					dummy.rotation.set(0, 0, 0);
					dummy.scale.set(1, 0.85 + ((j * 37) % 11) / 40, 1);
					dummy.updateMatrix();
					stakes.setMatrixAt(j, dummy.matrix);
				}
				gate.add(stakes);
			}
			gate.traverse((o) => {
				o.castShadow = true;
				o.receiveShadow = true;
			});
			root.add(gate);
		}
		let cloud: THREE.Group | null = null;
		if (g.lift) {
			cloud = new THREE.Group();
			for (const [x, y, z, sx, sy] of [
				[0, 0, 0, 1.5, 0.3],
				[-1.0, -0.02, 0.25, 0.85, 0.26],
				[1.05, -0.03, -0.2, 0.8, 0.25],
				[0.3, -0.08, 0.7, 0.9, 0.22],
				[-0.4, -0.06, -0.7, 1.0, 0.22]
			]) {
				const p = new THREE.Mesh(puffGeo, cloudMat);
				p.position.set(x, y - 0.3, z);
				p.scale.set(sx, sy, 1.05);
				cloud.add(p);
			}
			cloud.visible = false;
			root.add(cloud);
		}
		return { actor, name, say: null as Label | null, said: '', leaf, cloud, swing: 0, puff: 0, was: 'hungry' as string };
	});
	const say = (k: (typeof keepers)[number], text: string) => {
		if (k.said === text) return;
		k.say?.remove();
		k.say = text ? ctx.labels.add(k.actor.root, text, { lift: k.actor.height + (coarse ? 0.62 : 0.66), kind: 'say', far: 70 }) : null;
		k.said = text;
	};

	/* ------------------------------------------------------------ rafts on their ferry ropes */

	// what carries him across, by the land: a log raft on a ferry rope, a boat, an elephant wading the Ganga,
	// a cloud, a lotus leaf, or a slab of stone that drifts over the drop. The rules are the same raft.
	const logGeo = keep(new THREE.CylinderGeometry(0.12, 0.12, 1, 7).rotateZ(Math.PI / 2));
	const logMat = std('#8b6a45', 0.9);
	const rope = std('#3d3226', 0.9);
	const hide = std('#7f7a76', 0.95);
	const leafMat = std('#3f8a4a', 0.8, { side: THREE.DoubleSide });
	const petal = std('#f29ab8', 0.6, { emissive: '#f29ab8', emissiveIntensity: 0.25 });
	const slabMat = std(world.stone, 0.95, { flatShading: true });
	const rafts = sim0.rafts.map((r) => {
		const g = new THREE.Group();
		const wdt = r.spot.w;
		const kind = r.spot.float ? (world.raft === 'logs' || world.raft === 'boat' || world.raft === 'elephant' ? 'slab' : world.raft) : world.raft;
		const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
			const m = new THREE.Mesh(geo, mat);
			m.position.set(x, y, z);
			m.castShadow = true;
			m.receiveShadow = true;
			g.add(m);
			return m;
		};
		if (kind === 'boat') {
			const hull = new THREE.Shape();
			hull.moveTo(-wdt / 2 - 0.5, 0.05);
			hull.quadraticCurveTo(-wdt / 2, -0.55, 0, -0.6);
			hull.quadraticCurveTo(wdt / 2, -0.55, wdt / 2 + 0.6, 0.25);
			hull.lineTo(-wdt / 2 - 0.5, 0.05);
			add(keep(new THREE.ExtrudeGeometry(hull, { depth: 1.7, bevelEnabled: false }).translate(0, -0.02, -0.85)), logMat);
			add(keep(new THREE.BoxGeometry(wdt, 0.06, 1.5)), timber, 0, -0.03, 0);
			add(keep(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6).translate(0, 1.3, 0)), timber, 0.3, 0, -0.9);
		} else if (kind === 'elephant') {
			// a war elephant of Magadha wading, its back under the deck, its head up and out the way he goes
			const ahead = heading * (wdt / 2 + 0.45);
			add(keep(new THREE.SphereGeometry(1, 16, 10).scale(wdt * 0.56, 0.95, 0.9)), hide, 0, -1.0, -0.2);
			add(keep(new THREE.SphereGeometry(0.62, 14, 10)), hide, ahead, 0.15, -0.2);
			for (const z of [-0.62, 0.22]) {
				const ear = add(keep(new THREE.CircleGeometry(0.5, 12)), hide, ahead - heading * 0.25, 0.2, z);
				ear.rotation.y = Math.PI / 2;
				(ear.material as THREE.Material).side = THREE.DoubleSide;
			}
			const trunk = add(keep(new THREE.CylinderGeometry(0.09, 0.2, 1.3, 7)), hide, ahead + heading * 0.5, -0.45, -0.2);
			trunk.rotation.z = heading * 0.35;
			for (const z of [-0.45, 0.05]) {
				const tusk = add(keep(new THREE.ConeGeometry(0.05, 0.6, 6)), std('#f2ead8', 0.5), ahead + heading * 0.45, -0.2, z);
				tusk.rotation.z = heading * -1.9;
			}
			add(keep(new THREE.BoxGeometry(wdt * 0.95, 0.1, 1.4)), std('#b0402a', 0.8), 0, -0.05, -0.2);
			add(keep(new THREE.BoxGeometry(wdt * 0.95, 0.25, 0.08)), std('#e0b040', 0.6), 0, 0.12, -0.9);
		} else if (kind === 'cloud') {
			for (const [x, y, z, sx] of [
				[0, -0.3, 0, 1.4],
				[-0.9, -0.33, 0.3, 0.85],
				[0.95, -0.33, -0.2, 0.8]
			]) {
				const p = add(puffGeo, cloudMat, x, y, z);
				p.scale.set(sx, 0.3, 1);
			}
		} else if (kind === 'lotus') {
			add(keep(new THREE.CircleGeometry(wdt * 0.55, 18).rotateX(-Math.PI / 2)), leafMat, 0, -0.04, -0.1);
			for (let j = 0; j < 6; j++) {
				const pt = add(keep(new THREE.SphereGeometry(0.16, 8, 6).scale(0.6, 1.2, 0.35)), petal, -wdt * 0.32 + Math.cos(j) * 0.12, 0.12, -0.7 + Math.sin(j) * 0.12);
				pt.rotation.z = j;
			}
		} else if (kind === 'slab') {
			add(keep(new THREE.BoxGeometry(wdt, 0.36, 1.6).translate(0, -0.2, 0)), slabMat);
		} else {
			for (let i = 0; i < 7; i++) {
				const log = add(logGeo, logMat, 0, -0.12, -0.9 + i * 0.3);
				log.scale.x = wdt - (i % 2) * 0.16;
			}
			for (const x of [-wdt / 2 + 0.3, wdt / 2 - 0.3]) {
				const tie = add(logGeo, logMat, x, -0.01, 0);
				tie.rotation.y = Math.PI / 2;
				tie.scale.set(2.1, 0.55, 0.55);
			}
			const high = 2.05;
			add(keep(new THREE.CylinderGeometry(0.04, 0.05, high, 6).translate(0, high / 2, 0)), timber, 0, 0, -1.0);
			// the rope it is hauled along, bank to bank
			const x0 = r.spot.min - wdt / 2 - 1.4;
			const x1 = r.spot.max + wdt / 2 + 1.4;
			const line = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.022, 0.022, x1 - x0, 5).rotateZ(Math.PI / 2)), rope);
			line.position.set((x0 + x1) / 2, r.spot.y + high, -1.0);
			root.add(line);
			for (const x of [x0, x1]) {
				const post = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.07, 0.09, 3.4, 6).translate(0, -1.5, 0)), timber);
				post.position.set(x, r.spot.y + high + 0.1, -1.0);
				post.castShadow = true;
				root.add(post);
			}
		}
		root.add(g);
		return g;
	});


	/* ------------------------------------------------------------ stones from above, and where they will land */

	// on the steppe what comes down is a volley of arrows, not stones
	const arrows = world.fall === 'arrow';
	const rockGeo = keep(arrows ? new THREE.CylinderGeometry(0.025, 0.025, 1.1, 5) : new THREE.IcosahedronGeometry(0.44, 0));
	const rockMat = std(world.stone, 0.95, { flatShading: true, ...(world.ember ? { emissive: '#ff6a1a', emissiveIntensity: 0.7 } : {}) });
	const stones = Array.from({ length: 12 }, () => {
		const m = new THREE.Mesh(rockGeo, rockMat);
		m.visible = false;
		m.castShadow = true;
		root.add(m);
		return m;
	});
	const marks: Blob[] = Array.from({ length: stones.length + sim0.droppers.length + 3 }, () => {
		const b = makeBlob(0.6);
		b.mesh.visible = false;
		root.add(b.mesh);
		return b;
	});

	/* ------------------------------------------------------------ the one he fights, and the waves he sends */

	const bossSpec = level.file.boss;
	const bossActor = bossSpec ? makeActor(bossSpec.cast ?? bossSpec.dress ?? PLAIN, { seed: 91, scale: bossSpec.scale ?? 1.8 }) : null;
	let bossLabel: Label | null = null;
	let bossWas = '';
	let bossFace = 1;
	if (bossActor && bossSpec && level.boss) {
		bossActor.root.position.set(level.boss.x, level.boss.y, -0.25);
		bossActor.root.rotation.y = (Math.PI / 2 - TOWARD);
		root.add(bossActor.root);
		bossLabel = ctx.labels.add(bossActor.root, ctx.t(bossSpec.name.en, bossSpec.name.ko), { lift: bossActor.height * (bossSpec.scale ?? 1.8) / 1.7 + 0.3, kind: 'name', far: 90 });
	}
	const waveMat = std('#8a8576', 0.95, { flatShading: true });
	const waveGeo = keep(new THREE.DodecahedronGeometry(0.5, 0));
	const waves = bossSpec
		? Array.from({ length: 5 }, () => {
				const g = new THREE.Group();
				for (let i = 0; i < 4; i++) {
					const m = new THREE.Mesh(waveGeo, waveMat);
					m.position.set((i - 1.5) * 0.28, 0.1, (i % 2 ? 0.25 : -0.25));
					m.scale.set(0.6, 0.9 + (i % 3) * 0.3, 0.7);
					m.castShadow = true;
					g.add(m);
				}
				g.visible = false;
				root.add(g);
				return g;
			})
		: [];

	/* ------------------------------------------------------------ each frame */

	const things: Things = {
		root,
		hero,
		at,
		update(dt, t, sim, view) {
			const b = sim.body;
			const k = Math.max(0, Math.min(1, sim.acc / STEP));
			const x = sim.lastX + (b.x - sim.lastX) * k;
			const y = sim.lastY + (b.y - sim.lastY) * k;
			at.set(x, y, 0);

			/* ---- Kangrim */
			const roped = !!b.rope;
			if (!horse && roped !== wasRoped) {
				hero.stance(roped ? HANG : null);
				wasRoped = roped;
			}
			let want = 0;
			if (b.rope) want = Math.atan2(b.rope.hx - x, b.rope.hy - (y + GRIP));
			lean += (want - lean) * Math.min(1, dt * (roped ? 16 : 9));
			rig.position.set(x, y + GRIP, 0);
			rig.rotation.z = -lean;
			if (sim.phase !== 'lost') faceAlong(horse ? horse.root : hero.root, b.face, dt, TOWARD);
			const airborne = !b.grounded && !roped;
			const fallen = sim.phase === 'fallen' || sim.sunk;
			const blink = sim.invuln > 0 && sim.phase === 'play' && Math.floor(t * 14) % 2 === 0;
			if (horse) {
				airT = airborne ? airT + dt : 0;
				horse.root.position.set(x, y + 0.04, 0);
				horse.update(dt, { speed: Math.abs(b.vx), jump: airborne ? Math.min(1, airT / 0.8) : null, lean: 0 });
				hero.stance(Object.assign(horse.riderPose(seatPose), { ox: -0.7, oe: 1.2, ot: 0.4, oz: 0.05 }));
				hero.update(dt, { speed: 0 });
				horse.root.visible = !fallen && !blink;
				rig.visible = false;
			} else {
				hero.update(dt, { speed: roped ? 0 : Math.abs(b.vx), air: airborne ? (b.vy > 0 ? 1 : -1) : 0 });
				rig.visible = !fallen && !blink;
			}
			if (sim.phase === 'lost' && !sim.sunk) {
				if (lostT < 0) {
					lostT = 0;
					hero.play('fall');
				}
				lostT += dt;
				const gone = Math.max(0, Math.min(1, (lostT - 0.5) / 1.1));
				hero.ink(gone);
				horse?.ink(gone);
				// the actor's ink leaves the hat and what hangs at the hip; when the rest is gone, so are they
				if (gone >= 1) {
					rig.visible = false;
					if (horse) horse.root.visible = false;
				}
			}
			if (sim.phase === 'play' && !fallen && !sim.sunk) lay(x, y + 0.08);
			const ground = floorBelow(sim.world, x, y + 0.3);
			shadow.place(x, ground, y - ground);
			if (fallen || sim.phase === 'lost') shadow.mesh.visible = false;

			/* ---- the cord: a tail from his fist always, a lash ahead, or a line to the hook */
			hero.root.updateWorldMatrix(true, true);
			hero.fist(v);
			const fx0 = v.x;
			const fy0 = v.y;
			sway += (-b.vx * 0.035 - sway) * Math.min(1, dt * 7);
			for (let i = 0; i < 5; i++) {
				tailXY[i * 2] = fx0 + sway * i * i * 0.22 + Math.sin(t * 5 + i * 0.9) * 0.012 * i;
				tailXY[i * 2 + 1] = fy0 - i * 0.13;
			}
			tail.set(tailXY, vis() && !roped && !sim.lash ? 5 : 0, 0.05);
			if (b.rope && vis()) {
				cordXY[0] = fx0;
				cordXY[1] = fy0;
				cordXY[2] = b.rope.hx;
				cordXY[3] = b.rope.hy;
				cord.set(cordXY, 2, 0.07);
			} else if (sim.lash && vis()) {
				const p = Math.min(1, sim.lash.t / 0.3);
				const reach = (LASH_REACH + 0.1) * Math.sin(p * Math.PI) ** 0.7;
				for (let i = 0; i < 12; i++) {
					const u = i / 11;
					cordXY[i * 2] = fx0 + sim.lash.dir * reach * u;
					cordXY[i * 2 + 1] = fy0 + (1.15 + y - fy0) * u * 0.6 + Math.sin(u * 9 - p * 14) * 0.16 * u * (1 - p * 0.6);
				}
				cord.set(cordXY, 12, 0.07);
			} else cord.set(cordXY, 0);

			/* ---- road money turns in the light; a coin taken leaps and is gone */
			for (let i = 0; i < level.coins.length; i++) {
				const c = level.coins[i];
				if (sim.taken[i] && coinGone[i] < 0) coinGone[i] = 0;
				if (!sim.taken[i]) coinGone[i] = -1;
				let s = 1;
				let up = 0;
				if (coinGone[i] >= 0) {
					coinGone[i] += dt;
					const g = Math.min(1, coinGone[i] / 0.28);
					s = 1 - g;
					up = g * 0.9;
				}
				if (c.x < view.left - 2 || c.x > view.right + 2) s = 0;
				dummy.position.set(c.x, c.y + up + Math.sin(t * 2.2 + c.x * 0.7) * 0.05, 0);
				dummy.rotation.set(0, t * 2.6 + c.x * 0.5, 0);
				dummy.scale.setScalar(s);
				dummy.updateMatrix();
				coins.setMatrixAt(i, dummy.matrix);
			}
			coins.instanceMatrix.needsUpdate = true;

			/* ---- road ghosts */
			for (let i = 0; i < ghosts.length; i++) {
				const g = sim.ghosts[i];
				const d = ghosts[i];
				if (g.state === 'gone') {
					if (d.was !== 'gone') {
						fx.motes(v.set(g.x, g.y - 0.2, 0.2), 16, '#f6edd6');
						fx.motes(v.set(g.x, g.y - 0.2, 0.2), 6, RED);
					}
					d.g.visible = false;
				} else {
					d.g.visible = true;
					d.g.position.set(g.x, g.y, 0.1);
					if (g.state === 'bound') {
						const u = Math.min(1, g.t / 0.3);
						d.wisp.scale.setScalar(1 - u);
						d.wisp.visible = u < 1;
						d.knot.visible = true;
						d.knot.scale.setScalar(1.7 - 0.9 * Math.min(1, g.t / 0.5));
						d.knot.rotation.set(g.t * 5, g.t * 7, 0);
						d.g.position.y = g.y + Math.sin(g.t * 20) * 0.03 * (1 - u);
					} else {
						d.wisp.visible = true;
						d.knot.visible = false;
						d.wisp.scale.set(1, 1 + Math.sin(g.t * 3.1) * 0.06, 1);
						d.wisp.rotation.z += (-g.dir * 0.3 - d.wisp.rotation.z) * Math.min(1, dt * 4);
					}
				}
				d.was = g.state;
			}

			/* ---- hooks glint; the one the cord would catch burns */
			for (let i = 0; i < hooks.length; i++) {
				const on = sim.nearHook === i || sim.hook === i;
				const hk = hooks[i];
				const to = on ? 0.95 : 0.22 + Math.sin(t * 3 + i) * 0.08;
				hk.haloMat.opacity += (to - hk.haloMat.opacity) * Math.min(1, dt * 12);
				hk.halo.scale.setScalar(on ? 1.25 + Math.sin(t * 12) * 0.1 : 1);
			}

			/* ---- cairns */
			for (let i = 0; i < cairns.length; i++) {
				const c = cairns[i];
				c.rags.visible = sim.reached[i];
				if (!c.rags.visible) continue;
				for (let j = 0; j < c.strips.length; j++) c.strips[j].rotation.z = 0.35 + Math.sin(t * 3.2 + j * 0.8 + i) * 0.28;
			}

			/* ---- keepers */
			for (let i = 0; i < keepers.length; i++) {
				const kp = keepers[i];
				const st = sim.keepers[i];
				const g = level.guardians[i];
				const near = Math.abs(g.x - x) < 9 && Math.abs(g.y - y) < 4;
				kp.actor.update(dt, { talk: near && st.state === 'hungry', look: near ? Math.max(-0.5, Math.min(0.5, (x - g.x) * 0.02)) : 0 });
				if (st.state !== kp.was) {
					if (st.state === 'eating') kp.actor.play('bow', { speed: 1.5 });
					else if (st.state === 'fed') kp.actor.play(g.lift ? 'cast' : 'point');
					kp.was = st.state;
				}
				say(kp, st.state === 'hungry' && near ? ctx.t(g.spec.asks.en, g.spec.asks.ko) : st.state === 'fed' && near && sim.t - (kp.puff || sim.t) < 7 ? ctx.t(g.spec.thanks.en, g.spec.thanks.ko) : '');
				if (st.state === 'fed' && !kp.puff) kp.puff = sim.t;
				if (st.state === 'hungry') kp.puff = 0;
				if (kp.leaf) {
					const open = st.state === 'fed' ? 1 : st.state === 'eating' ? Math.max(0, Math.min(1, (st.t - 0.5) / 0.75)) : 0;
					kp.swing += (open - kp.swing) * Math.min(1, dt * 9);
					const e = kp.swing * kp.swing * (3 - 2 * kp.swing);
					// it swings back the way he is going
					kp.leaf.rotation.y = heading * e * (Math.PI / 2);
				}
			}
			for (const l of sim.lifts) {
				const cl = keepers[l.keeper].cloud;
				if (!cl) continue;
				const p = sim.world.platforms[l.platform];
				cl.visible = p.on;
				if (!p.on) continue;
				cl.position.set(p.px + (p.x - p.px) * k, p.py + (p.y - p.py) * k, 0);
				const s = cl.scale.x + (1 - cl.scale.x) * Math.min(1, dt * 3);
				cl.scale.setScalar(cl.scale.x < 0.05 ? 0.06 : s);
				for (let j = 0; j < cl.children.length; j++) cl.children[j].position.y = -0.3 + Math.sin(t * 1.3 + j * 1.9) * 0.035 - (j ? 0.03 * j : 0);
			}

			/* ---- the rice cake on its way from his hands to theirs */
			if (cakeT >= 0) {
				cakeT += dt;
				const u = Math.min(1, cakeT / 0.55);
				cake.visible = u < 1;
				cake.position.lerpVectors(cakeFrom, cakeTo, u);
				cake.position.y += Math.sin(u * Math.PI) * 0.55;
				cake.rotation.y = u * 5;
				if (u >= 1) cakeT = -1;
			}

			/* ---- rafts */
			for (let i = 0; i < rafts.length; i++) {
				const p = sim.world.platforms[sim.rafts[i].platform];
				rafts[i].position.set(p.px + (p.x - p.px) * k, p.y, 0);
			}

			/* ---- the boss, and his waves */
			if (bossActor && sim.boss) {
				const bs = sim.boss;
				bossFace = x >= bs.x ? 1 : -1;
				faceAlong(bossActor.root, bossFace, dt, TOWARD, 6);
				bossActor.root.position.set(bs.x, bs.y, -0.25);
				if (bs.state !== bossWas) {
					bossWas = bs.state;
					if (bs.state === 'wind') bossActor.play('heavy', { speed: 0.9 });
					else if (bs.state === 'dazed') {
						bossActor.stop();
						bossActor.stance('kneel');
					} else if (bs.state === 'hit') {
						bossActor.stance(null);
						bossActor.play('stagger');
						bossActor.flash('#ffd0a0', 0.4);
					} else if (bs.state === 'down') {
						bossActor.stance(null);
						bossActor.play('fall');
					} else bossActor.stance(null);
				}
				bossActor.update(dt, { talk: false });
				for (let i = 0; i < waves.length; i++) {
					const w = bs.waves[i];
					const g = waves[i];
					g.visible = !!w && w.wait <= 0;
					if (!g.visible) continue;
					g.position.set(w.x, bs.y + 0.05, 0);
					for (let j = 0; j < g.children.length; j++) g.children[j].rotation.set(t * 3 + j, t * 2 + j * 2, 0);
					g.scale.y = 0.8 + Math.sin(t * 22 + i) * 0.1;
				}
			}

			/* ---- stones, and their shadows on the path */
			let m = 0;
			for (let i = 0; i < stones.length; i++) {
				const o = sim.stones[i];
				const mesh = stones[i];
				mesh.visible = !!o;
				if (!o) continue;
				mesh.position.set(o.x, o.y, 0);
				if (arrows) mesh.rotation.set(0, 0, 0.15);
				else mesh.rotation.set(o.y * 1.7, o.y * 0.9, 0);
				const gy = floorBelow(sim.world, o.x, o.y);
				marks[m].place(o.x, gy, (o.y - gy) * 0.45);
				m++;
			}
			for (let i = 0; i < sim.droppers.length && m < marks.length; i++) {
				const d = sim.droppers[i];
				if (!d.warned || Math.abs(d.x - x) > 34) continue;
				const gy = floorBelow(sim.world, d.x, d.y);
				marks[m].place(d.x, gy, 6 + d.clock * 4);
				m++;
			}
			if (sim.boss) {
				for (const r of sim.boss.rocks) {
					if (m >= marks.length) break;
					const gy = floorBelow(sim.world, r.x, sim.boss.y + 6);
					marks[m].place(r.x, gy, 6 + Math.max(0, r.clock) * 4);
					m++;
				}
			}
			for (; m < marks.length; m++) marks[m].mesh.visible = false;
			ways.update(dt, t, sim, view, k, at);
		},
		on(e, sim) {
			ways.on(e, sim);
			if (e.kind === 'cord') hero.play('throw', { speed: 1.9 });
			else if (e.kind === 'hurt') {
				hero.play('hit');
				hero.flash('#ff5a4a', 0.25);
			} else if (e.kind === 'give') {
				hero.play('place', { speed: 1.25 });
				const kp = keepers[e.n];
				hero.fist(cakeFrom);
				kp.actor.fist(cakeTo);
				cakeTo.y = Math.max(cakeTo.y, level.guardians[e.n].y + 1.05);
				cakeT = 0;
			} else if (e.kind === 'respawn') {
				lean = 0;
				cut();
				hero.stop();
				hero.ink(0);
				lostT = -1;
				(horse ? horse.root : hero.root).rotation.y = sim.body.face * (Math.PI / 2 - TOWARD);
			}
		},
		dispose() {
			// an actor's own dispose takes it out of the scene but leaves its hat and the small things at its hip
			// on the card (ten geometries for Kangrim alone), so free the whole figure first
			for (const k of keepers) {
				k.name.remove();
				k.say?.remove();
				disposeTree(k.actor.root);
				k.actor.dispose();
			}
			if (bossActor) {
				bossLabel?.remove();
				disposeTree(bossActor.root);
				bossActor.dispose();
			}
			ways.dispose();
			horse?.dispose();
			disposeTree(hero.root);
			hero.dispose();
			cord.dispose();
			tail.dispose();
			for (const r of runs) r.dispose();
			shadow.dispose();
			for (const b of marks) b.dispose();
			for (const x of own) x.dispose();
			for (const m of [planks, wicker]) m.map?.dispose();
			root.removeFromParent();
		}
	};
	return things;
}
