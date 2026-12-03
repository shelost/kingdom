import * as THREE from 'three';
import { crowBlade } from '$lib/stage/build/relicSwords';
import { makeActor, type Actor } from '../cast/actor';
import { castMats } from '../cast/kits';
import { STANCES, type Clip, type ClipName, type Pose, type StanceName } from '../cast/moves';
import type { Labels, Label } from '../core/labels';
import { faceAlong, makeBlob, makeRibbon, type Blob, type Ribbon } from '../world/sideon';
import type { Text } from '../core/types';
import type { MoveId } from './fighters';
import { PLATS } from './stage';
import { HALF, type Bout, type Fighter, type State } from './rules';

/**
 * The fighters as people: the cast's own figures, in the hall's dress, moved by what the rules say
 * each is doing. Blows the cast has no clip for (a cut upward, a low reap, a rising cut, a chop
 * from the air, the bow swung like a staff) are made here as poses on a timeline.
 */

const R = STANCES.ready;
const TAU = Math.PI * 2;
/** The figure turns about this point when thrown head over heels. */
const PIVOT = 0.9;

const OWN: Record<string, Clip> = {
	upcut: {
		dur: 0.46,
		keys: [
			[0, R],
			[0.28, { wx: 0.35, wz: 0.3, we: 0.6, wt: 0.2, grip: 1.45, ty: -0.45, pitch: 0.18, hipW: -0.55, kneeW: 0.85, hipO: 0.25, kneeO: 0.5, bob: -0.13 }],
			[0.45, { wx: -3.0, wz: 0.25, we: 0.2, wt: 0, grip: 0.2, ty: 0.3, pitch: -0.18, ox: -0.6, oz: 0.5, hipW: -0.2, kneeW: 0.2, hipO: 0.1, kneeO: 0.1, bob: 0.03 }],
			[0.66, { wx: -2.9, wz: 0.3, we: 0.3, grip: 0.1, ty: 0.3, pitch: -0.12 }],
			[1, R]
		]
	},
	reap: {
		dur: 0.48,
		keys: [
			[0, R],
			[0.26, { wx: -1.2, wy: -0.8, wz: 1.0, we: 0.3, grip: 1.4, ty: -0.9, pitch: 0.35, hipW: -1.0, kneeW: 1.4, hipO: 0.2, kneeO: 1.2, bob: -0.42 }],
			[0.42, { wx: -1.3, wy: 0.9, wz: 0.9, we: 0.2, grip: 1.4, ty: 0.9, pitch: 0.35, hipW: -1.0, kneeW: 1.4, hipO: 0.2, kneeO: 1.2, bob: -0.42 }],
			[0.62, { wx: -1.2, wy: 1.6, wz: 0.7, we: 0.3, ty: 1.4, pitch: 0.3, hipW: -1.0, kneeW: 1.4, hipO: 0.2, kneeO: 1.2, bob: -0.42 }],
			[1, R]
		]
	},
	spike: {
		dur: 0.5,
		keys: [
			[0, R],
			[0.32, { wx: -2.9, wz: 0.2, we: 0.8, grip: -0.5, ox: -2.7, oz: 0.2, oe: 0.9, pitch: -0.25, hipW: -0.6, kneeW: 1.0, hipO: -0.6, kneeO: 1.0 }],
			[0.5, { wx: -0.3, wz: 0.1, we: 0.1, grip: 1.6, ox: -0.3, oe: 0.3, pitch: 0.6, hipW: -0.9, kneeW: 1.2, hipO: -0.3, kneeO: 0.6 }],
			[0.72, { wx: -0.1, we: 0.1, grip: 1.7, pitch: 0.62 }],
			[1, R]
		]
	},
	risecut: {
		dur: 0.6,
		keys: [
			[0, R],
			[0.08, { wx: 0.2, wz: 0.3, we: 0.7, grip: 1.5, pitch: 0.25, hipW: -0.8, kneeW: 1.3, hipO: -0.3, kneeO: 1.0, bob: -0.25 }],
			[0.3, { wx: -3.05, wz: 0.15, we: 0.1, grip: 0.1, pitch: -0.2, ty: 0.2, hipW: -0.3, kneeW: 0.4, hipO: 0.3, kneeO: 0.9, ox: -0.4, oz: 0.7 }],
			[0.75, { wx: -3.0, wz: 0.2, we: 0.15, grip: 0.15, pitch: -0.1, hipW: -0.6, kneeW: 0.9, hipO: 0.2, kneeO: 1.3 }],
			[1, R]
		]
	},
	whirl: {
		dur: 0.6,
		keys: [
			[0, { ...R, ry: 0 }],
			[0.18, { wx: -1.5, wz: 1.3, we: 0.1, grip: 1.3, ox: -1.4, oz: 1.3, oe: 0.2, ry: TAU * 0.6, hipW: -0.4, kneeW: 0.7, hipO: -0.2, kneeO: 0.7, pitch: 0 }],
			[0.8, { wx: -1.4, wz: 1.2, we: 0.1, grip: 1.3, ox: -1.4, oz: 1.3, ry: TAU * 2 }],
			[1, { ...R, ry: TAU * 2 }]
		]
	},
	bowcut: {
		dur: 0.41,
		keys: [
			[0, R],
			[0.25, { ox: -1.2, oy: -0.9, oz: 1.0, oe: 0.3, ty: -0.6, pitch: 0.05 }],
			[0.5, { ox: -1.5, oy: 0.9, oz: 0.6, oe: 0.2, ty: 0.7, pitch: 0.15, hipO: -0.5, kneeO: 0.6 }],
			[1, R]
		]
	},
	bowsmash: {
		dur: 0.46,
		keys: [
			[0, R],
			[0.35, { ox: -2.8, oz: 0.2, oe: 0.9, wx: -2.6, wz: 0.2, we: 1.0, pitch: -0.2 }],
			[0.5, { ox: -1.0, oz: 0.1, oe: 0.2, wx: -0.9, we: 0.3, pitch: 0.45, hipW: -0.7, kneeW: 0.9, hipO: 0.4, kneeO: 0.2, bob: -0.14 }],
			[0.75, { ox: -0.8, wx: -0.8, pitch: 0.45, bob: -0.14 }],
			[1, R]
		]
	},
	bowup: {
		dur: 0.4,
		keys: [
			[0, R],
			[0.25, { ox: 0.3, oz: 0.3, oe: 0.4, pitch: 0.15, bob: -0.1 }],
			[0.45, { ox: -3.0, oz: 0.2, oe: 0.1, pitch: -0.15, ty: 0.2 }],
			[0.65, { ox: -2.9, oe: 0.2 }],
			[1, R]
		]
	},
	stomp: {
		dur: 0.44,
		keys: [
			[0, R],
			[0.3, { hipW: -1.4, kneeW: 2.0, hipO: -1.4, kneeO: 2.0, pitch: 0.2, wx: -0.8, ox: -0.8 }],
			[0.45, { hipW: 0.1, kneeW: 0.05, hipO: 0.1, kneeO: 0.05, pitch: -0.1, wx: -2.5, ox: -2.5 }],
			[0.7, { hipW: 0.1, kneeW: 0.1, hipO: 0.1, kneeO: 0.1 }],
			[1, R]
		]
	},
	vault: {
		dur: 0.5,
		keys: [
			[0, R],
			[0.15, { hipW: -1.6, kneeW: 2.2, hipO: -1.6, kneeO: 2.2, wx: -2.6, ox: -2.6, pitch: 0.4 }],
			[0.7, { hipW: -1.6, kneeW: 2.2, hipO: -1.6, kneeO: 2.2, wx: -1.0, ox: -1.0, pitch: 0.4 }],
			[1, R]
		]
	}
};

/** Thrown: limbs flung out, the body loose. */
const TUMBLE: Pose = { wx: -2.4, wz: 1.1, we: 0.4, ox: -2.2, oz: 1.2, oe: 0.4, hipW: -0.9, kneeW: 1.3, hipO: -0.2, kneeO: 0.7, pitch: -0.25, headX: -0.3, grip: 1 };

export type Figure = {
	f: Fighter;
	actor: Actor;
	rig: THREE.Group;
	tint: string;
	label: Label;
	/** The light thrown up by a guard, and by a fighter just back and not yet touchable. */
	ward: THREE.Mesh;
	wardMat: THREE.MeshBasicMaterial;
	/** How brightly the ward shows a blow it has just taken. */
	wardHit: number;
	blob: Blob;
	trail: Ribbon;
	trailMat: THREE.MeshBasicMaterial;
	xy: Float32Array;
	n: number;
	trailT: number;
	stance: string;
	state: State | '';
	move: MoveId | null;
	t: number;
	spin: number;
	was: boolean;
	swish: boolean;
	/** The bout is his: nothing more is played over the cheer. */
	cheering: boolean;
	/** Yeon Gesomun's blade in flight, if he is Yeon Gesomun. */
	blade: THREE.Group | null;
};

export type Figures = {
	list: Figure[];
	/** A blow has thrown him: a streak follows him for a while. */
	launch(slot: number): void;
	/** A guard took a blow. */
	ward(slot: number): void;
	/** The bout is won: he raises his weapon. */
	cheer(slot: number): void;
	update(b: Bout, alpha: number, dt: number, time: number): void;
	dispose(): void;
};

const TRAIL = 22;

function setStance(g: Figure, name: StanceName | 'tumble'): void {
	if (g.stance === name) return;
	g.stance = name;
	g.actor.stance(name === 'tumble' ? TUMBLE : name);
}

function play(g: Figure, name: string, speed: number): void {
	const own = OWN[name];
	g.actor.play(own ?? (name as ClipName), { speed });
}

/** The highest floor under a point, or far below if there is none. */
function floorUnder(x: number, y: number): number {
	let best = -1e4;
	for (const p of PLATS) if (x >= p.x0 - HALF && x <= p.x1 + HALF && p.y <= y + 0.05 && p.y > best) best = p.y;
	return best;
}

export function makeFigures(scene: THREE.Scene, b: Bout, tints: [string, string], tags: [Text, Text], labels: Labels, say: (x: Text) => string, lang: () => string): Figures {
	const wardGeo = new THREE.SphereGeometry(1, 20, 14);
	// the arrows: a shaft, an iron head and white fletching, one set for every slot a shot can take
	const shaftGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.9, 5);
	const headGeo = new THREE.ConeGeometry(0.045, 0.16, 6).translate(0, 0.53, 0);
	const fletchGeo = new THREE.PlaneGeometry(0.07, 0.2).translate(0, -0.36, 0);
	const shaftMat = new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.8 });
	const headMat = new THREE.MeshStandardMaterial({ color: '#cfc8bb', roughness: 0.35, metalness: 0.7 });
	const fletchMat = new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.9, side: THREE.DoubleSide });
	const arrows: THREE.Group[] = b.shots.map(() => {
		const g = new THREE.Group();
		g.add(new THREE.Mesh(shaftGeo, shaftMat), new THREE.Mesh(headGeo, headMat));
		const a = new THREE.Mesh(fletchGeo, fletchMat);
		const c = new THREE.Mesh(fletchGeo, fletchMat);
		c.rotation.y = Math.PI / 2;
		g.add(a, c);
		g.visible = false;
		scene.add(g);
		return g;
	});

	const list: Figure[] = b.f.map((f, i) => {
		const actor = makeActor(f.id);
		const rig = new THREE.Group();
		actor.root.position.y = -PIVOT;
		rig.add(actor.root);
		scene.add(rig);
		actor.root.traverse((o) => {
			if ((o as THREE.Mesh).isMesh) o.castShadow = true;
		});
		const wardMat = new THREE.MeshBasicMaterial({ color: tints[i], transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
		const ward = new THREE.Mesh(wardGeo, wardMat);
		ward.visible = false;
		ward.renderOrder = 5;
		scene.add(ward);
		const blob = makeBlob(0.5);
		scene.add(blob.mesh);
		const trail = makeRibbon(TRAIL, tints[i], 0.2);
		const trailMat = trail.mesh.material as THREE.MeshBasicMaterial;
		trailMat.transparent = true;
		trailMat.depthWrite = false;
		scene.add(trail.mesh);
		let blade: THREE.Group | null = null;
		if (f.id === 'gesomun') {
			blade = new THREE.Group();
			const sword = crowBlade(castMats(), 'centre');
			sword.position.y = -0.45;
			blade.add(sword);
			blade.visible = false;
			scene.add(blade);
		}
		const label = labels.add(rig, say(tags[i]), { lift: actor.height - PIVOT + 0.34, color: tints[i], kind: 'name' });
		actor.stance('ready');
		return {
			f,
			actor,
			rig,
			tint: tints[i],
			label,
			ward,
			wardMat,
			wardHit: 0,
			blob,
			trail,
			trailMat,
			xy: new Float32Array(TRAIL * 2),
			n: 0,
			trailT: 0,
			stance: 'ready',
			state: '',
			move: null,
			t: 0,
			spin: 0,
			was: true,
			swish: false,
			cheering: false,
			blade
		};
	});

	let spoken = lang();

	const enter = (g: Figure) => {
		const f = g.f;
		switch (f.state) {
			case 'free':
				setStance(g, 'ready');
				break;
			case 'attack': {
				const m = f.spec.moves[f.move as MoveId];
				setStance(g, 'ready');
				play(g, m.clip, m.rate);
				break;
			}
			case 'flinch':
				play(g, 'hit', 1.2);
				break;
			case 'tumble':
				g.actor.stop();
				setStance(g, 'tumble');
				break;
			case 'down':
				g.actor.stop();
				setStance(g, 'down');
				break;
			case 'rise':
				setStance(g, 'ready');
				play(g, 'rise', 2.3);
				break;
			case 'guard':
				g.actor.stop();
				setStance(g, 'guard');
				break;
			case 'broken':
				setStance(g, 'ready');
				play(g, 'stagger', 0.6);
				break;
		}
	};

	return {
		list,
		launch(slot) {
			const g = list[slot];
			g.trailT = 0.75;
			g.n = 0;
		},
		ward(slot) {
			list[slot].wardHit = 0.18;
		},
		cheer(slot) {
			const g = list[slot];
			g.actor.stop();
			setStance(g, 'ready');
			g.actor.play('cheer');
			g.cheering = true;
		},
		update(bout, alpha, dt, time) {
			if (lang() !== spoken) {
				spoken = lang();
				list.forEach((g, i) => g.label.set(say(tags[i])));
			}
			for (const g of list) {
				const f = g.f;
				const vis = f.state !== 'dead' && f.state !== 'out';
				g.rig.visible = vis;
				g.label.show(vis);
				if (!vis) {
					g.blob.mesh.visible = false;
					g.ward.visible = false;
					g.trail.mesh.visible = false;
					g.trailT = 0;
					g.state = f.state;
					if (g.swish) ((g.swish = false), g.actor.trail(false));
					continue;
				}
				const fresh = f.state === 'attack' && (f.move !== g.move || f.t < g.t);
				if (!g.cheering && (f.state !== g.state || fresh)) enter(g);
				g.state = f.state;
				g.move = f.move;
				g.t = f.t;

				let x = f.px + (f.x - f.px) * alpha;
				const y = f.py + (f.y - f.py) * alpha;
				// a blow landing shivers the one it lands on
				if (f.lag > 0 && (f.state === 'flinch' || f.state === 'tumble' || f.state === 'guard')) x += Math.sin(time * 95) * 0.06;
				g.rig.position.set(x, y + PIVOT, 0);

				const s = f.state;
				const sp = Math.hypot(f.vx, f.vy);
				if (s === 'tumble') {
					if (sp > 9) g.spin += dt * Math.min(15, sp * 0.42) * (f.vx >= 0 ? -1 : 1);
					else g.spin += (Math.round(g.spin / TAU) * TAU - g.spin) * Math.min(1, dt * 6);
				} else if (s === 'attack' && f.id === 'jumong' && f.move === 'rise' && f.t < 0.42) {
					g.spin = -f.face * (f.t / 0.42) * TAU;
				} else g.spin += (Math.round(g.spin / TAU) * TAU - g.spin) * Math.min(1, dt * 12);
				g.rig.rotation.z = g.spin;

				faceAlong(g.actor.root, f.face, dt, 0.42, s === 'attack' ? 30 : 13);
				const land = f.grounded && !g.was;
				g.was = f.grounded;
				g.actor.update(dt, {
					speed: f.grounded && s === 'free' ? Math.abs(f.vx) : 0,
					air: f.grounded ? 0 : f.vy,
					land: land ? 7 : 0
				});

				// a strong blow leaves its arc
				const m = s === 'attack' && f.move ? f.spec.moves[f.move] : null;
				const swish = !!m?.strong && m.strikes.some((st) => f.t >= st.from - 0.06 && f.t <= st.to + 0.04);
				if (swish !== g.swish) {
					g.swish = swish;
					g.actor.trail(swish, g.tint);
				}

				// the guard, or the grace of a fighter just back
				g.wardHit = Math.max(0, g.wardHit - dt);
				if (s === 'guard') {
					g.ward.visible = true;
					g.ward.position.set(x, y + 0.95, 0);
					g.ward.scale.setScalar(0.5 + 0.62 * f.guard + g.wardHit * 0.6);
					g.wardMat.color.set(g.tint);
					g.wardMat.opacity = 0.2 + 0.25 * (1 - f.guard) + g.wardHit * 2;
				} else if (f.safe > 0.15 && s !== 'down' && s !== 'rise') {
					g.ward.visible = true;
					g.ward.position.set(x, y + 0.95, 0);
					g.ward.scale.setScalar(1.05);
					g.wardMat.color.set('#ffe9b0');
					g.wardMat.opacity = 0.1 + 0.07 * Math.sin(time * 12);
				} else g.ward.visible = false;

				const floor = floorUnder(x, y);
				g.blob.place(x, floor, y - floor);

				// the streak behind a thrown man
				if (g.trailT > 0) {
					g.trailT -= dt;
					if (g.n < TRAIL) g.n++;
					g.xy.copyWithin(2, 0, (TRAIL - 1) * 2);
					g.xy[0] = x;
					g.xy[1] = y + PIVOT;
					const k = Math.max(0, Math.min(1, g.trailT / 0.4));
					g.trailMat.opacity = 0.75 * k;
					g.trail.set(g.xy, g.n, 0.34 * (0.4 + 0.6 * k));
				} else g.trail.mesh.visible = false;

				// Yeon Gesomun's hand is empty while his blade is in the air
				if (g.blade && g.actor.weapon) {
					let out = false;
					for (const sh of bout.shots) if (sh.live && sh.by === f.slot && sh.kind === 'blade') out = true;
					g.actor.weapon.visible = !out;
				}
			}

			// what is in the air
			for (let i = 0; i < bout.shots.length; i++) {
				const sh = bout.shots[i];
				const arrow = arrows[i];
				const blade = list[sh.by].blade;
				const x = sh.px + (sh.x - sh.px) * alpha;
				const y = sh.py + (sh.y - sh.py) * alpha;
				if (sh.live && sh.kind === 'arrow') {
					arrow.visible = true;
					arrow.position.set(x, y, 0);
					arrow.rotation.z = Math.atan2(sh.vy, sh.vx) - Math.PI / 2;
				} else arrow.visible = false;
				if (blade && sh.kind === 'blade') {
					if (sh.live) {
						blade.visible = true;
						blade.position.set(x, y, 0);
						blade.rotation.z -= dt * 24 * (sh.vx >= 0 ? 1 : -1);
					} else if (!bout.shots.some((o) => o.live && o.kind === 'blade' && o.by === sh.by)) blade.visible = false;
				}
			}
		},
		dispose() {
			for (const g of list) {
				g.label.remove();
				g.actor.dispose();
				g.rig.removeFromParent();
				g.ward.removeFromParent();
				g.wardMat.dispose();
				g.blob.dispose();
				g.trail.dispose();
				if (g.blade) {
					// the blade's metal is the cast's, shared: only its shapes are ours to free
					g.blade.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
					g.blade.removeFromParent();
				}
			}
			for (const a of arrows) a.removeFromParent();
			for (const x of [wardGeo, shaftGeo, headGeo, fletchGeo]) x.dispose();
			for (const x of [shaftMat, headMat, fletchMat]) x.dispose();
		}
	};
}
