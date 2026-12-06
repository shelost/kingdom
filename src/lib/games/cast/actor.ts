import * as THREE from 'three';
import { makeFigure, type Dress, type Figure, type FigurePose } from '$lib/walk/figure';
import { castLook, castMats, figureMats, plainSword, plainSpear, plainBow, type CastLook, type WeaponKind } from './kits';
import { CHANNELS, CLIPS, STANCES, sample, type Channel, type Clip, type ClipName, type Pose, type StanceName } from './moves';
import type { RelicMats } from '$lib/stage/build/relicModels';

/**
 * A character on its feet. `makeActor('yushin')` gives the hall's Yushin: his colours, his headband,
 * the Treasure Sword in his hand. It walks and runs by itself from a speed, holds a stance, and plays
 * moves (`play('slash1')`). Games move `root` and say what the body is doing; the actor does the rest.
 *
 * The body under the clothes is the walk's jointed figure today. When the hall's own clothed body is
 * rigged it replaces what is inside this file, and games do not change.
 */

export type ActorState = {
	/** Metres a second along the facing; the legs step to it. */
	speed?: number;
	/** Above 0 rising, below 0 falling, 0 on the ground. */
	air?: number;
	swim?: boolean;
	talk?: boolean;
	/** Turn the head this far (radians) from the body's facing. */
	look?: number;
	/** A kick of the off leg, 0..1 through the swing; a bow from the waist, 0..1 down and up. */
	kick?: number;
	bow?: number;
	/** Metres a second the feet met the ground at, on the frame they land: the knees give. */
	land?: number;
};

export type ActorOpts = {
	/** Where the weapon is: in the fist, at the hip, or left behind. In the hand if unset. */
	weapon?: 'hand' | 'hip' | 'none';
	/** Give a different weapon from the hall's. */
	arm?: { kind: WeaponKind; make?: (m: RelicMats) => THREE.Group };
	/** Face and gait variety for a crowd. */
	seed?: number;
	/** Keep the body's shared materials: cheaper for a crowd, but it cannot flash or fade. */
	crowd?: boolean;
	/** Scale the whole figure (a child, a giant). */
	scale?: number;
};

export type Actor = {
	id: string;
	look: CastLook | null;
	root: THREE.Group;
	/** Standing height in metres. */
	height: number;
	weaponKind: WeaponKind;
	/** How far the weapon reaches from the body's centre, in metres. */
	reach: number;
	/** Places to hang things: the fists, the head, the back, the left hip. */
	sockets: { hand: THREE.Group; off: THREE.Group; head: THREE.Group; back: THREE.Group; hip: THREE.Group };
	weapon: THREE.Object3D | null;
	update(dt: number, s?: ActorState): void;
	/** Hold a stance until told otherwise; null lets the arms swing free. */
	stance(name: StanceName | Pose | null): void;
	/** Play a move over the stance. `speed` 2 plays it in half the time. */
	play(name: ClipName | Clip, o?: { speed?: number; onDone?: () => void }): void;
	stop(): void;
	/** The move playing now and how far through it is (0..1), or null. */
	readonly playing: { name: string; k: number } | null;
	/** World position of the weapon's point, and of the fist. */
	tip(out?: THREE.Vector3): THREE.Vector3;
	fist(out?: THREE.Vector3): THREE.Vector3;
	/** Leave a bright arc behind the weapon while on. */
	trail(on: boolean, color?: string): void;
	/** Light the whole figure for a moment: struck, or charged. */
	flash(color?: string, seconds?: number): void;
	/** Turn to ink: 0 is whole, 1 is gone. */
	ink(k: number): void;
	dispose(): void;
};

const ANIM: Partial<Record<Channel, keyof FigurePose>> = { hipW: 'hipL', hipO: 'hipR', kneeW: 'kneeL', kneeO: 'kneeR', bob: 'bob', pitch: 'pitch', headX: 'headX', roll: 'roll', twist: 'twist' };
const GROUPS: Record<string, Channel[]> = {
	W: ['wx', 'wy', 'wz', 'we', 'wt'],
	O: ['ox', 'oy', 'oz', 'oe', 'ot'],
	T: ['ty', 'tz'],
	R: ['rx', 'ry', 'rz', 'lift'],
	S: ['splay'],
	G: ['grip', 'gripY']
};
const REST: Partial<Record<Channel, number>> = { wz: 0.1, oz: 0.1, we: 0.12, oe: 0.12 };
/** Channels a stance may set for standing still; a walking body takes its legs back. */
const LEGS: Channel[] = ['hipW', 'hipO', 'kneeW', 'kneeO', 'bob', 'roll', 'twist'];
/** How a thing is carried when no stance says otherwise: a blade low at the side, a pole upright, a bow at the hip. */
const CARRY: Record<string, Pose> = {
	sword: { wx: 0.06, wz: 0.16, we: 0.3, wt: 0.05, grip: 0.95 },
	pole: { wx: -0.12, wz: 0.22, we: 1.3, wt: 0, grip: 0.08 },
	staff: { wx: -0.12, wz: 0.22, we: 1.3, wt: 0, grip: 0.08 },
	bow: { ox: 0.05, oz: 0.14, oe: 0.35, ot: 0.1 }
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** How much of a shawl shows. */
const SHEER = 0.72;

const PLAIN: Record<string, Dress> = {
	soldier: { kind: 'guard', robe: '#8f2a26', height: 1.72 },
	official: { kind: 'official', robe: '#3a5f9a', height: 1.72, beard: true },
	lady: { kind: 'lady', robe: '#c9a0b4', trim: '#f4e9dc', height: 1.6 },
	monk: { kind: 'monk', robe: '#8b8378', height: 1.7 },
	servant: { kind: 'servant', robe: '#cfc6b0', height: 1.66 }
};

/** A character of the hall by id, or a plain figure from a `Dress` (`makeActor({ kind: 'guard', robe: '#8f2a26' })`). */
export function makeActor(who: string | Dress, o: ActorOpts = {}): Actor {
	const look = typeof who === 'string' ? castLook(who) : null;
	const dress: Dress = typeof who === 'string' ? (look?.dress ?? PLAIN[who] ?? PLAIN.official) : who;
	const seed = o.seed ?? (typeof who === 'string' ? [...who].reduce((a, c) => a + c.charCodeAt(0), 0) : 1);
	const fig: Figure = makeFigure(figureMats(), dress, seed);
	const J = fig.joints;
	const mats = castMats();
	const own: (THREE.Material | THREE.BufferGeometry)[] = [];
	const keep = <T extends THREE.Material | THREE.BufferGeometry>(x: T): T => {
		own.push(x);
		return x;
	};
	const root = fig.root;
	if (o.scale) root.scale.setScalar(o.scale);

	/* ---------------------------------------------------------- the body's own materials */

	// each actor gets its own copies of the cloth and skin, so one can flash or fade without the rest
	const bodyMats: { mat: THREE.MeshStandardMaterial; color: THREE.Color }[] = [];
	if (!o.crowd) {
		const copies = new Map<THREE.Material, THREE.Material>();
		root.traverse((obj) => {
			const mesh = obj as THREE.Mesh;
			if (!mesh.isMesh) return;
			const src = mesh.material as THREE.Material;
			let c = copies.get(src);
			if (!c) {
				c = keep(src.clone());
				copies.set(src, c);
				const std = c as THREE.MeshStandardMaterial;
				if (std.color) bodyMats.push({ mat: std, color: std.color.clone() });
			}
			mesh.material = c;
		});
	}

	/* ---------------------------------------------------------- what the hall adds */

	const pieces: THREE.Object3D[] = [];
	const shadow = (g: THREE.Object3D) => {
		g.traverse((x) => {
			x.castShadow = true;
			// a see-through jewel makes the renderer draw the whole world a second time to show through it;
			// on a figure in a game it is a few pixels, so jade and garnet here are polished stone
			const m = (x as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
			if (m && !Array.isArray(m) && m.transmission > 0) m.transmission = 0;
		});
		return g;
	};
	// cloth and hair made here belong to this figure alone: they flash and fade to ink with the body
	const fades = <T extends THREE.MeshStandardMaterial>(m: T): T => {
		if (!o.crowd) bodyMats.push({ mat: m, color: m.color.clone() });
		return m;
	};
	const cloth = (color: string, rough = 0.8, side: THREE.Side = THREE.DoubleSide) => fades(keep(new THREE.MeshStandardMaterial({ color, roughness: rough, side })));

	const headSocket = new THREE.Group();
	J.head.add(headSocket);
	// the walk head is a little broader than the hall's, so what sits on it is let out to match
	const HEAD_TOP = 0.232;
	if (look?.head) {
		const piece = shadow(look.head.make(mats));
		const s = look.head.scale;
		piece.scale.set(s * 1.17, s * 1.06, s * 1.05);
		piece.position.y = HEAD_TOP - (look.head.seat === 'cap' ? 0.048 : look.head.seat === 'crown' ? 0.075 : 0.083) * 1.06 + look.head.lift;
		headSocket.add(piece);
		pieces.push(piece);
	}
	if (look) {
		const hairMat = fades(keep(new THREE.MeshStandardMaterial({ color: look.hairColor, roughness: 0.45, side: THREE.DoubleSide })));
		if (look.hair === 'topknot') {
			const knot = new THREE.Mesh(keep(new THREE.SphereGeometry(0.034, 12, 10)), hairMat);
			knot.scale.set(1, 1.2, 1);
			knot.position.set(0, HEAD_TOP + 0.03, -0.014);
			const tie = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.02, 0.028, 0.03, 10)), hairMat);
			tie.position.set(0, HEAD_TOP + 0.004, -0.014);
			J.head.add(shadow(knot), tie);
		} else if (look.hair === 'loose') {
			// hair down the back to the shoulder blades, a shell behind the skull
			const pts: THREE.Vector2[] = [];
			for (let i = 0; i <= 10; i++) {
				const t = i / 10;
				pts.push(new THREE.Vector2(0.094 + Math.sin(t * Math.PI) * 0.014 - t * 0.012, 0.2 - t * 0.5));
			}
			const sheet = new THREE.Mesh(keep(new THREE.LatheGeometry(pts, 18, Math.PI * 0.5 + 0.35, Math.PI - 0.7)), hairMat);
			sheet.rotation.y = Math.PI / 2;
			sheet.scale.set(1.12, 1, 0.95);
			sheet.position.set(0, 0, -0.012);
			J.head.add(shadow(sheet));
		} else if (look.hair === 'braid') {
			const braid = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.022, 0.012, 0.52, 8)), hairMat);
			braid.position.set(0, -0.14, -0.105);
			braid.rotation.x = 0.12;
			J.head.add(shadow(braid));
		}
		if (look.headband) {
			const silk = cloth(look.headband, 0.6);
			const band = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.094, 0.096, 0.026, 28, 1, true)), silk);
			band.scale.set(1, 1, 1.1);
			band.position.set(0, 0.166, -0.004);
			band.rotation.x = -0.12;
			const tails = new THREE.Mesh(keep(new THREE.PlaneGeometry(0.03, 0.3).translate(0, -0.15, 0)), silk);
			tails.position.set(0.012, 0.16, -0.108);
			tails.rotation.x = 0.35;
			const tails2 = tails.clone();
			tails2.position.x = -0.014;
			tails2.rotation.x = 0.5;
			J.head.add(band, tails, tails2);
		}
		if (look.mask?.kind === 'patch') {
			// a cord round the head and a patch over the right eye
			const mat = cloth(look.mask.color, 0.7);
			const cord = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.094, 0.093, 0.007, 28, 1, true)), mat);
			cord.scale.set(1, 1, 1.1);
			cord.position.set(0, 0.112, 0.002);
			const patch = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 12, 8)), mat);
			patch.scale.set(0.02, 0.017, 0.008);
			patch.position.set(-0.034, 0.108, 0.094);
			patch.rotation.y = -0.36;
			J.head.add(cord, patch);
		} else if (look.mask) {
			const y = look.mask.kind === 'eyeband' ? 0.108 : 0.04;
			const band = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.093, 0.091, look.mask.kind === 'eyeband' ? 0.034 : 0.06, 28, 1, true)), cloth(look.mask.color, 0.7));
			band.scale.set(1, 1, 1.1);
			band.position.set(0, y, 0.002);
			J.head.add(band);
		}
	}

	let cape: THREE.Mesh | null = null;
	/** A shawl's cloth: see-through even on a whole figure. */
	let sheer: THREE.Material | null = null;
	if (look?.cape) {
		// hung from the shoulders round the back: long for a cloak, a pelt on the shoulders for fur
		const fur = look.cape.kind === 'fur';
		const top = 0.47;
		const bottom = Math.min(top - 0.2, look.cape.hem / (fig.height / 1.72) - 1.0);
		const rows = 8;
		const cols = 14;
		const arc = fur ? 2.5 : 1.9;
		const pos: number[] = [];
		const idx: number[] = [];
		for (let j = 0; j <= rows; j++) {
			const t = j / rows;
			const y = top + (bottom - top) * t;
			const r = 0.205 + t * (fur ? 0.03 : 0.11);
			for (let i = 0; i <= cols; i++) {
				const a = (i / cols - 0.5) * 2 * arc;
				pos.push(Math.sin(a) * r * 1.02, y - Math.abs(Math.sin(a)) * 0.02, -Math.cos(a) * r * 0.86 - 0.01 + (fur ? 0 : Math.sin(i * 2.1) * 0.006 * t));
				if (j < rows && i < cols) {
					const p = j * (cols + 1) + i;
					idx.push(p, p + 1, p + cols + 1, p + 1, p + cols + 2, p + cols + 1);
				}
			}
		}
		const geo = keep(new THREE.BufferGeometry());
		geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		geo.setIndex(idx);
		geo.computeVertexNormals();
		const mat = cloth(look.cape.color, fur ? 1 : 0.7);
		if (look.cape.kind === 'shawl') {
			mat.transparent = true;
			mat.opacity = SHEER;
			mat.depthWrite = false;
			sheer = mat;
		}
		cape = new THREE.Mesh(geo, mat);
		cape.castShadow = true;
		const pivot = new THREE.Group();
		pivot.position.y = top;
		cape.position.y = -top;
		pivot.add(cape);
		J.spine.add(pivot);
		cape.userData.pivot = pivot;
	}

	/* ---------------------------------------------------------- sockets and the weapon */

	const socket = (parent: THREE.Object3D, x: number, y: number, z: number) => {
		const g = new THREE.Group();
		g.position.set(x, y, z);
		parent.add(g);
		return g;
	};
	const hand = socket(J.arms[0].elbow, 0, -0.325, 0.012);
	const off = socket(J.arms[1].elbow, 0, -0.325, 0.012);
	const back = socket(J.spine, 0, 0.3, -0.16);
	const hip = socket(J.hips, 0.19, 0.06, 0.05);
	hand.rotation.x = off.rotation.x = Math.PI / 2;

	const where = o.weapon ?? 'hand';
	const arm = o.arm ?? look?.weapon;
	let weapon: THREE.Object3D | null = null;
	let weaponKind: WeaponKind = 'none';
	let weaponLength = 0;
	let gripRest = 0;
	const tipLocal = new THREE.Vector3();
	if (arm && where !== 'none') {
		weaponKind = arm.kind;
		const make = arm.make ?? (arm.kind === 'pole' || arm.kind === 'staff' ? (m: RelicMats) => plainSpear(m) : arm.kind === 'bow' ? (m: RelicMats) => plainBow(m) : (m: RelicMats) => plainSword(m));
		const model = shadow(make(mats));
		const box = new THREE.Box3().setFromObject(model);
		const holder = new THREE.Group();
		holder.add(model);
		if (weaponKind === 'bow') {
			// the bow lies level with its grip above the string: stand it on end in the off hand, string to the body
			weaponLength = box.max.x - box.min.x;
			const grip = new THREE.Vector3(0, 0.156, 0);
			const basis = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0));
			holder.quaternion.setFromRotationMatrix(basis);
			holder.position.copy(grip).applyQuaternion(holder.quaternion).negate();
			off.add(holder);
			tipLocal.set(0, weaponLength / 2, 0);
		} else {
			weaponLength = box.max.y - box.min.y;
			// a sword is held a hand above its butt; a pole a third of the way up
			const grip = weaponKind === 'sword' ? Math.min(0.16, weaponLength * 0.155) : weaponLength * 0.36;
			if (where === 'hip' && weaponKind === 'sword') {
				// ring up and forward, point down and behind, as it hangs in the hall
				model.rotation.y = Math.PI / 2;
				holder.rotation.x = Math.PI + 0.42;
				hip.add(holder);
			} else {
				model.position.y = -grip - box.min.y;
				model.rotation.y = Math.PI / 2;
				hand.add(holder);
				gripRest = weaponKind === 'pole' || weaponKind === 'staff' ? 0.2 : 0.35;
			}
			tipLocal.set(0, weaponLength - grip, 0);
		}
		weapon = holder;
		pieces.push(holder);
	}
	if (look?.back && where !== 'none') {
		// more blades fanned across the back, hilts above the shoulders and points meeting at the belt
		const n = look.back.length;
		look.back.forEach((make, i) => {
			const blade = shadow(make(mats));
			const at = i < n / 2 ? i - n / 2 : i - n / 2 + 1;
			const holder = new THREE.Group();
			holder.add(blade);
			holder.rotation.z = Math.PI - at * 0.2;
			holder.position.set(at * 0.13, 0.42 - Math.abs(at) * 0.02, 0.005 - (i % 2) * 0.012);
			back.add(holder);
			pieces.push(holder);
		});
	}

	/* ---------------------------------------------------------- pose layers */

	const carry: Pose | null = weapon && where === 'hand' ? (CARRY[weaponKind] ?? null) : null;
	let stance: Pose | null = null;
	let clip: Clip | null = null;
	let clipName = '';
	let clipT = 0;
	let clipSpeed = 1;
	let clipDone: (() => void) | undefined;
	const target: Pose = {};
	const cur: Partial<Record<Channel, number>> = {};
	const weight: Record<string, number> = { W: 0, O: 0, T: 0, R: 0, S: 0, G: 0 };
	const over: Partial<FigurePose> = {};

	/* ---------------------------------------------------------- the arc behind a blade */

	const TRAIL = 14;
	let trailOn = false;
	let trailMesh: THREE.Mesh | null = null;
	let trailPos: Float32Array | null = null;
	let trailAlpha: Float32Array | null = null;
	let trailLen = 0;
	const tA = new THREE.Vector3();
	const tB = new THREE.Vector3();

	const tipWorld = (out = new THREE.Vector3()) => {
		const from = weaponKind === 'bow' ? off : hand;
		return from.localToWorld(out.copy(tipLocal));
	};

	let flashT = 0;
	let flashLen = 0.12;
	const flashColor = new THREE.Color('#ffffff');
	let inked = 0;
	const INK = new THREE.Color('#0b0a0e');

	const actor: Actor = {
		id: typeof who === 'string' ? who : 'figure',
		look,
		root,
		height: fig.height * (o.scale ?? 1),
		weaponKind,
		reach: weaponKind === 'none' ? 0.75 : weaponKind === 'bow' ? 0.8 : 0.55 + tipLocal.y * 0.9,
		sockets: { hand, off, head: headSocket, back, hip },
		weapon,
		stance(name) {
			stance = name == null ? null : typeof name === 'string' ? STANCES[name] : name;
		},
		play(name, opt = {}) {
			clip = typeof name === 'string' ? CLIPS[name] : name;
			clipName = typeof name === 'string' ? name : 'custom';
			clipT = 0;
			clipSpeed = opt.speed ?? 1;
			clipDone = opt.onDone;
		},
		stop() {
			clip = null;
			clipDone = undefined;
		},
		get playing() {
			return clip ? { name: clipName, k: Math.min(1, clipT / clip.dur) } : null;
		},
		tip: tipWorld,
		fist(out = new THREE.Vector3()) {
			return hand.getWorldPosition(out);
		},
		trail(on, color = '#ffffff') {
			trailOn = on;
			if (on && !trailMesh && root.parent) {
				trailPos = new Float32Array(TRAIL * 2 * 3);
				trailAlpha = new Float32Array(TRAIL * 2);
				const geo = keep(new THREE.BufferGeometry());
				geo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
				geo.setAttribute('alpha', new THREE.BufferAttribute(trailAlpha, 1));
				const idx: number[] = [];
				for (let i = 0; i < TRAIL - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
				geo.setIndex(idx);
				const mat = keep(
					new THREE.ShaderMaterial({
						transparent: true,
						depthWrite: false,
						side: THREE.DoubleSide,
						blending: THREE.AdditiveBlending,
						uniforms: { uColor: { value: new THREE.Color(color) } },
						vertexShader: 'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
						fragmentShader: 'uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor, vA * 0.42); }'
					})
				);
				trailMesh = new THREE.Mesh(geo, mat);
				trailMesh.frustumCulled = false;
				trailMesh.renderOrder = 4;
				root.parent.add(trailMesh);
			}
			if (on && trailMesh) ((trailMesh.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Color).set(color);
			if (on) trailLen = 0;
		},
		flash(color = '#ffffff', seconds = 0.12) {
			flashColor.set(color);
			flashLen = seconds;
			flashT = seconds;
		},
		ink(k) {
			inked = Math.max(0, Math.min(1, k));
			const dark = Math.min(1, inked * 1.7);
			const alpha = 1 - Math.max(0, (inked - 0.35) / 0.65);
			for (const b of bodyMats) {
				const thin = b.mat === sheer;
				b.mat.color.copy(b.color).lerp(INK, dark);
				b.mat.transparent = thin || inked > 0;
				b.mat.opacity = thin ? alpha * SHEER : alpha;
				b.mat.depthWrite = !thin && alpha > 0.5;
			}
			// what the hall lent (the hat, the weapon, the blades on the back) wears the hall's shared
			// metals and silks, which cannot fade for one figure: it goes as the body starts to thin
			for (const p of pieces) p.visible = inked < 0.4;
			if (cape) cape.visible = inked < 0.8;
		},
		update(dt, s = {}) {
			const speed = s.speed ?? 0;
			// what is asked of each channel: how the weapon is carried, the stance, then the move over it
			for (const ch of CHANNELS) delete target[ch];
			if (carry) Object.assign(target, carry);
			if (stance) {
				Object.assign(target, stance);
				// a stance plants the feet only while they are still
				if (Math.abs(speed) > 0.3 || (s.air ?? 0) !== 0) for (const ch of LEGS) delete target[ch];
			}
			if (clip) {
				clipT += dt * clipSpeed;
				const k = clipT / clip.dur;
				if (k >= 1 && !clip.loop && !clip.hold) {
					const done = clipDone;
					clip = null;
					clipDone = undefined;
					done?.();
				} else {
					if (k >= 1 && clip.hold && clipDone) {
						const done = clipDone;
						clipDone = undefined;
						done();
					}
					sample(clip, clip.loop ? k % 1 : Math.min(1, k), target);
				}
			}
			for (const key of Object.keys(over) as (keyof FigurePose)[]) delete over[key];
			for (const ch of Object.keys(ANIM) as Channel[]) if (target[ch] !== undefined) over[ANIM[ch]!] = target[ch]!;
			fig.animate(dt, { speed, air: s.air ?? 0, swim: s.swim, talk: s.talk, look: s.look, kick: s.kick, bow: s.bow, land: s.land, over, rate: clip ? 24 : 14 });

			// arms, chest, the whole body and the grip: ease toward what is asked, and let go when nothing asks
			const rate = Math.min(1, dt * (clip ? 32 : 14));
			for (const g of Object.keys(GROUPS)) {
				const chans = GROUPS[g];
				const asked = chans.some((ch) => target[ch] !== undefined);
				for (const ch of chans) {
					const want = target[ch] ?? REST[ch] ?? (ch === 'grip' ? gripRest : 0);
					cur[ch] = weight[g] < 0.02 && asked ? want : lerp(cur[ch] ?? want, want, rate);
				}
				weight[g] = lerp(weight[g], asked ? 1 : 0, Math.min(1, dt * (asked ? 20 : 9)));
			}
			const c = cur as Record<Channel, number>;
			const A = J.arms[0];
			const B = J.arms[1];
			A.shoulder.rotation.set(lerp(A.shoulder.rotation.x, c.wx, weight.W), c.wy * weight.W, lerp(A.shoulder.rotation.z, -c.wz, weight.W));
			A.elbow.rotation.x = lerp(A.elbow.rotation.x, -c.we, weight.W);
			A.elbow.rotation.y = lerp(A.elbow.rotation.y, c.wt, weight.W);
			B.shoulder.rotation.set(lerp(B.shoulder.rotation.x, c.ox, weight.O), -c.oy * weight.O, lerp(B.shoulder.rotation.z, c.oz, weight.O));
			B.elbow.rotation.x = lerp(B.elbow.rotation.x, -c.oe, weight.O);
			B.elbow.rotation.y = lerp(B.elbow.rotation.y, -c.ot, weight.O);
			J.spine.rotation.y += c.ty * weight.T;
			J.spine.rotation.z += c.tz * weight.T;
			// the eyes stay on what is ahead while the chest turns under them
			J.neck.rotation.y -= c.ty * weight.T * 0.8;
			J.body.rotation.x = lerp(J.body.rotation.x, c.rx, weight.R);
			J.body.rotation.y = c.ry * weight.R;
			J.body.rotation.z = c.rz * weight.R;
			J.body.position.y = c.lift * weight.R;
			J.legs[0].hip.rotation.z = -c.splay * weight.S;
			J.legs[1].hip.rotation.z = c.splay * weight.S;
			if (weaponKind !== 'bow') {
				hand.rotation.x = Math.PI / 2 + lerp(gripRest, c.grip, weight.G);
				hand.rotation.y = c.gripY * weight.G;
			}

			if (cape) {
				const pivot = cape.userData.pivot as THREE.Group;
				const lean = Math.min(0.75, Math.abs(speed) * 0.075) + Math.max(0, J.spine.rotation.x) * 0.6;
				pivot.rotation.x = lerp(pivot.rotation.x, -lean, Math.min(1, dt * 6)) + Math.sin(performance.now() * 0.004 + seed) * 0.004;
			}

			if (flashT > 0) {
				flashT = Math.max(0, flashT - dt);
				const k = flashT / flashLen;
				for (const b of bodyMats) {
					b.mat.emissive?.copy(flashColor);
					b.mat.emissiveIntensity = k * 0.45;
				}
			}

			if (trailMesh && trailPos && trailAlpha) {
				if (trailOn) {
					root.updateWorldMatrix(true, true);
					tipWorld(tA);
					hand.localToWorld(tB.set(0, tipLocal.y * 0.25, 0));
					trailPos.copyWithin(6, 0, (TRAIL - 1) * 6);
					trailPos.set([tA.x, tA.y, tA.z, tB.x, tB.y, tB.z], 0);
					trailLen = Math.min(TRAIL, trailLen + 1);
				} else trailLen = Math.max(0, trailLen - 1);
				for (let i = 0; i < TRAIL; i++) {
					const a = i < trailLen ? 1 - i / TRAIL : 0;
					trailAlpha[i * 2] = a;
					trailAlpha[i * 2 + 1] = a * 0.2;
					if (i >= trailLen && trailLen > 0) {
						// collapse unused segments onto the last live one so no stray triangle shows
						const src = (trailLen - 1) * 6;
						trailPos.copyWithin(i * 6, src, src + 6);
					}
				}
				trailMesh.visible = trailLen > 1;
				const g = trailMesh.geometry;
				g.attributes.position.needsUpdate = true;
				g.attributes.alpha.needsUpdate = true;
			}
		},
		dispose() {
			trailMesh?.removeFromParent();
			root.removeFromParent();
			// the hat, the weapon and the blades on the back are modelled afresh for each figure (the hall
			// keeps no store of shapes), so their geometry is this figure's to free; their materials are
			// the hall's shared ones and stay. The body's own shapes are the walk's shared store and stay too.
			for (const p of pieces)
				p.traverse((x) => {
					(x as THREE.Mesh).geometry?.dispose();
				});
			fig.dispose();
			for (const x of own) x.dispose();
		}
	};
	return actor;
}
