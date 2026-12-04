import * as THREE from 'three';
import type { Dress } from '$lib/walk/figure';
import { makeActor, type Actor } from '../cast/actor';
import { plainBow, plainSpear } from '../cast/kits';
import { disposeTree, painted, speckle } from '../world/kit';
import type { Fx } from '../world/fx';
import { makeHorse, type Horse } from '../jumong/horse';
import { faceAlong, type SideView } from '../world/sideon';
import type { Level } from './level';
import { foeBox, type Sim, type SimEvent } from './sim';
import type { World } from './lands';

/**
 * The lands' own ways, drawn: riders and soldiers, hurdles across the road, skins of air, fire vents,
 * mud brick that gives way, the bodhi seat and its lotus leaves, palm-leaf sutras, and the weapon a land
 * puts in his hand with what it shoots. Like `things.ts` it reads a `Sim` and decides nothing.
 */

export type Ways = {
	update(dt: number, t: number, sim: Sim, view: SideView, k: number, at: THREE.Vector3): void;
	on(e: SimEvent, sim: Sim): void;
	dispose(): void;
};

const TOWARD = 0.42;

/** Who comes at him, by the land: Xiongnu horsemen, Qin's black-clad infantry, Illyrian raiders off the sea. */
const FOE_DRESS: Record<string, { rider: Dress; soldier: Dress }> = {
	bukjeok: {
		rider: { kind: 'servant', robe: '#6a4a32', trim: '#d8c8a8', legs: '#3a2a1e', height: 1.72, beard: true },
		soldier: { kind: 'guard', robe: '#6a4a32', trim: '#d8c8a8', armour: '#7a6a4a', height: 1.72, beard: true, spear: true }
	},
	huaxia: {
		rider: { kind: 'guard', robe: '#1c1c22', trim: '#8a2a22', armour: '#3a3a40', height: 1.76 },
		soldier: { kind: 'guard', robe: '#1c1c22', trim: '#8a2a22', armour: '#4a4a52', height: 1.76, spear: true }
	},
	bulim: {
		rider: { kind: 'guard', robe: '#7a3a2a', trim: '#e0c890', armour: '#a8844a', height: 1.74, beard: true },
		soldier: { kind: 'guard', robe: '#7a3a2a', trim: '#e0c890', armour: '#a8844a', height: 1.74, beard: true, spear: true }
	}
};
const ANY_FOE = { rider: FOE_DRESS.bukjeok.rider, soldier: { kind: 'guard', robe: '#4a4a52', armour: '#6a6f77', height: 1.74, spear: true } as Dress };

export function buildWays(level: Level, sim0: Sim, root: THREE.Group, world: World, hero: Actor, horse: Horse | null, fx: Fx): Ways {
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const std = (color: string, rough = 0.9, more: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough, ...more }));
	const glow = (color: string, opacity = 1) => keep(new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, toneMapped: false }));
	const v = new THREE.Vector3();
	const heading = level.file.heading;
	const stop = level.file.stop;
	const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = root) => {
		const m = new THREE.Mesh(geo, mat);
		m.castShadow = true;
		parent.add(m);
		return m;
	};

	/* ------------------------------------------------------------ his weapon, and what it shoots */

	const weapon = level.file.weapon;
	const bronze = std('#b8863a', 0.4, { metalness: 0.6 });
	const wood = std('#6a4428', 0.85);
	const string = std('#e8dcc0', 0.9);
	if (weapon) {
		const g = new THREE.Group();
		if (weapon === 'dagger') {
			// the slender bronze dagger of the peninsula: a narrow blade with a ridge, a separate hilt with a pommel
			mesh(keep(new THREE.BoxGeometry(0.035, 0.34, 0.012).translate(0, 0.2, 0)), bronze, g);
			mesh(keep(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 6)), std('#3a2a1e'), g);
			mesh(keep(new THREE.SphereGeometry(0.03, 8, 6).translate(0, -0.07, 0)), bronze, g);
		} else if (weapon === 'crossbow') {
			// a Warring States crossbow: a wooden stock, the bronze lock under it, a bow of wood and horn across the front
			mesh(keep(new THREE.BoxGeometry(0.06, 0.06, 0.62).translate(0, 0, 0.18)), wood, g);
			mesh(keep(new THREE.BoxGeometry(0.05, 0.1, 0.1).translate(0, -0.06, 0.02)), bronze, g);
			const arc = mesh(keep(new THREE.TorusGeometry(0.34, 0.018, 5, 14, Math.PI * 0.7)), wood, g);
			arc.rotation.set(Math.PI / 2, 0, Math.PI * 0.15 + Math.PI);
			arc.position.z = 0.62;
			mesh(keep(new THREE.BoxGeometry(0.58, 0.008, 0.008).translate(0, 0, 0.36)), string, g);
		} else if (weapon === 'bow') {
			g.add(plainBow({ wood: wood, metal: bronze, cord: string } as never, '#3a2a1a'));
		} else {
			// a sling: two cords and a pouch, a lead bullet in it
			mesh(keep(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4).translate(0, -0.25, 0)), string, g);
			mesh(keep(new THREE.SphereGeometry(0.045, 8, 6).scale(1, 0.7, 1).translate(0, -0.5, 0)), std('#6a4a2a'), g);
		}
		g.traverse((o) => (o.castShadow = true));
		(weapon === 'bow' && horse ? hero.sockets.hand : hero.sockets.off).add(g);
	}
	const shotGeo =
		weapon === 'sling'
			? keep(new THREE.SphereGeometry(0.07, 8, 6).scale(1.4, 1, 1))
			: keep(new THREE.CylinderGeometry(0.018, 0.018, weapon === 'crossbow' ? 0.45 : 0.75, 5).rotateZ(Math.PI / 2));
	const shotMat = weapon === 'sling' ? std('#8a8a90', 0.4, { metalness: 0.7 }) : std('#d8c8a0', 0.7);
	const shots = Array.from({ length: 10 }, () => {
		const m = new THREE.Mesh(shotGeo, shotMat);
		m.visible = false;
		root.add(m);
		return m;
	});
	// the dagger's stroke: a brief bright arc ahead of him
	const slash = new THREE.Mesh(keep(new THREE.RingGeometry(0.9, 1.25, 18, 1, -0.9, 1.8)), glow('#ffe2a0', 0.75));
	slash.visible = false;
	root.add(slash);

	/* ------------------------------------------------------------ riders and soldiers */

	const dress = FOE_DRESS[stop] ?? ANY_FOE;
	const foes = sim0.foes.map((f, i) => {
		const rider = f.spot.kind === 'rider';
		const actor = makeActor(rider ? dress.rider : dress.soldier, {
			seed: 40 + i * 7,
			weapon: 'hand',
			arm: rider && stop === 'bukjeok' ? { kind: 'bow', make: (m) => plainBow(m) } : { kind: 'pole', make: (m) => plainSpear(m, 2.2, stop === 'huaxia' ? '#111' : '#b3201f', stop === 'huaxia') }
		});
		let mount: Horse | null = null;
		if (rider) {
			mount = makeHorse({ coat: (['bay', 'dun', 'black', 'grey', 'chestnut'] as const)[i % 5], tack: { cloth: stop === 'huaxia' ? '#1a1a20' : '#6a2a1a', trim: '#d8c090' }, scale: 0.86, seed: 11 + i });
			mount.mount(actor, actor.sockets.off);
			root.add(mount.root);
			actor.root.position.set(0, 0, 0);
		} else root.add(actor.root);
		return { actor, mount, pose: {}, was: '', fade: 0 };
	});

	/* ------------------------------------------------------------ hurdles */

	const hurdleMats = { stone: std(world.stone, 0.95, { flatShading: true }), wood: std('#5a3e26', 0.9), felt: std('#d8ccb0', 1), red: std('#8a2a1a', 0.9) };
	const rockGeo = keep(new THREE.DodecahedronGeometry(0.4, 0));
	const hurdles = level.hurdles.map((hd, i) => {
		const g = new THREE.Group();
		g.position.set(hd.x, hd.y, 0);
		if (stop === 'bukjeok') {
			if (hd.tall) {
				// a felt-roofed wagon of the steppe camps, on two spoked wheels
				mesh(keep(new THREE.BoxGeometry(1.1, 0.5, 1.4).translate(0, 0.75, 0)), hurdleMats.wood, g);
				mesh(keep(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 12, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 1.0, 0)), hurdleMats.felt, g);
				for (const z of [-0.75, 0.75]) mesh(keep(new THREE.TorusGeometry(0.38, 0.06, 5, 12).translate(0, 0.4, z)), hurdleMats.wood, g);
			} else {
				// a fallen pack saddle and a heap of stones
				for (let j = 0; j < 4; j++) {
					const r = mesh(rockGeo, hurdleMats.stone, g);
					r.position.set((j - 1.5) * 0.22, 0.22 + (j % 2) * 0.2, (j % 3) * 0.2 - 0.2);
					r.scale.setScalar(0.7 + (j % 3) * 0.15);
				}
				mesh(keep(new THREE.BoxGeometry(0.7, 0.18, 0.9).translate(0, 0.5, 0.3)), hurdleMats.red, g);
			}
		} else if (hd.tall) {
			// a barricade of sharpened stakes
			for (let j = 0; j < 5; j++) {
				const s = mesh(keep(new THREE.ConeGeometry(0.08, 2.2, 5).translate(0, 1.1, 0)), hurdleMats.wood, g);
				s.position.z = (j - 2) * 0.35;
				s.rotation.x = j % 2 ? 0.35 : -0.35;
			}
		} else {
			for (let j = 0; j < 3; j++) {
				const r = mesh(rockGeo, hurdleMats.stone, g);
				r.position.set((j - 1) * 0.25, 0.3, (j - 1) * 0.3);
				r.scale.setScalar(0.85 + ((i + j) % 3) * 0.1);
			}
		}
		root.add(g);
		return g;
	});

	/* ------------------------------------------------------------ skins of air */

	const skinMat = std('#a8805a', 0.8, { emissive: '#3a6a8a', emissiveIntensity: 0.25 });
	const haloMat = glow('#bfe8ff', 0.35);
	const airs = level.airs.map((a) => {
		// a goatskin blown full and tied at the neck, as the herders carry them
		const g = new THREE.Group();
		mesh(keep(new THREE.SphereGeometry(0.28, 12, 9).scale(1, 0.8, 0.8)), skinMat, g);
		mesh(keep(new THREE.CylinderGeometry(0.05, 0.08, 0.16, 6).translate(0.3, 0.06, 0).rotateZ(-0.6)), skinMat, g);
		mesh(keep(new THREE.TorusGeometry(0.06, 0.015, 4, 8).rotateY(Math.PI / 2).translate(0.36, 0.13, 0)), string, g);
		const h = new THREE.Mesh(keep(new THREE.RingGeometry(0.42, 0.56, 20)), haloMat);
		h.position.z = -0.05;
		g.add(h);
		g.position.set(a.x, a.y, 0);
		root.add(g);
		return g;
	});

	/* ------------------------------------------------------------ fire vents */

	const flameMat = glow('#ffb040', 0.85);
	const coreMat = glow('#fff0b0', 0.9);
	const crackMat = std('#2a1a12', 1, { emissive: '#ff5010', emissiveIntensity: 0.6 });
	const flameGeo = keep(new THREE.ConeGeometry(0.42, 1, 8, 1, true).translate(0, 0.5, 0));
	const vents = level.vents.map((vt) => {
		const g = new THREE.Group();
		g.position.set(vt.x, vt.y, 0);
		const crack = mesh(keep(new THREE.BoxGeometry(0.9, 0.06, 1.0).translate(0, 0.02, 0)), crackMat, g);
		crack.castShadow = false;
		const outer = new THREE.Mesh(flameGeo, flameMat);
		const inner = new THREE.Mesh(flameGeo, coreMat);
		inner.scale.set(0.5, 0.7, 0.5);
		outer.renderOrder = inner.renderOrder = 3;
		g.add(outer, inner);
		const light = new THREE.PointLight('#ff8a30', 0, 7, 1.6);
		light.position.y = 1.2;
		g.add(light);
		root.add(g);
		return { outer, inner, light };
	});

	/* ------------------------------------------------------------ mud brick that gives way */

	const brick = keep(
		new THREE.MeshStandardMaterial({
			roughness: 0.95,
			map: painted(64, (g, s) => {
				g.fillStyle = '#c89a68';
				g.fillRect(0, 0, s, s);
				speckle(g, s, 200, '#dcb482', '#9a6e44', 1, 5);
				g.strokeStyle = 'rgba(70,40,20,0.55)';
				g.lineWidth = 2;
				for (const y of [s / 2, s]) {
					g.beginPath();
					g.moveTo(0, y - 1);
					g.lineTo(s, y - 1);
					g.stroke();
				}
				for (const [x, y] of [[s / 2, 0], [0, s / 2], [s, s / 2]]) {
					g.beginPath();
					g.moveTo(x, y);
					g.lineTo(x, y + s / 2);
					g.stroke();
				}
			})
		})
	);
	const brickGeo = keep(new THREE.BoxGeometry(1, 0.42, 1.4).translate(0, -0.21, 0));
	const crumbles = level.crumbles.map(([cx, cy]) => {
		const m = mesh(brickGeo, brick);
		m.position.set(cx + 0.5, cy + 1, 0);
		m.receiveShadow = true;
		return m;
	});

	/* ------------------------------------------------------------ the bodhi seat and its lotus */

	const seatStone = std('#b8a27a', 0.6);
	const lotusLeaf = std('#3f8a4a', 0.8, { side: THREE.DoubleSide });
	const lotusPink = std('#f29ab8', 0.6, { emissive: '#f29ab8', emissiveIntensity: 0.3 });
	const calmMat = glow('#ffe6a0', 0);
	const seats = level.seats.map((st) => {
		const g = new THREE.Group();
		g.position.set(st.x, st.y, 0);
		// a polished stone throne under a pipal tree, like the one Ashoka set where the Buddha sat
		mesh(keep(new THREE.BoxGeometry(1.4, 0.16, 1.1).translate(0, 0.08, -0.2)), seatStone, g);
		for (let j = 0; j < 7; j++) {
			const p = mesh(keep(new THREE.BoxGeometry(0.08, 0.6, 0.08).translate(0, 0.3, 0)), seatStone, g);
			p.position.set(-1.2 + j * 0.4, 0, -1.4);
		}
		mesh(keep(new THREE.BoxGeometry(2.6, 0.08, 0.1).translate(0, 0.58, -1.4)), seatStone, g);
		const trunk = mesh(keep(new THREE.CylinderGeometry(0.22, 0.4, 4.6, 8).translate(0, 2.3, 0)), std('#7a6a58', 0.9), g);
		trunk.position.set(0.4, 0, -2.6);
		const crown = std('#3f7a3a', 0.9, { flatShading: true });
		for (const [x, y, z, r] of [[0.4, 5.0, -2.6, 2.2], [-1.4, 4.4, -2.2, 1.6], [2.1, 4.5, -2.4, 1.7], [0.6, 6.2, -2.8, 1.5]] as const) {
			const c = mesh(keep(new THREE.IcosahedronGeometry(r, 1).scale(1, 0.7, 0.8)), crown, g);
			c.position.set(x, y, z);
		}
		const halo = new THREE.Mesh(keep(new THREE.RingGeometry(0.85, 1.05, 32)), calmMat);
		halo.position.set(0, 1.25, 0.1);
		g.add(halo);
		root.add(g);
		const leaves = st.lotus.map(([cx, cy]) => {
			const l = new THREE.Group();
			mesh(keep(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 16).translate(0, -0.02, 0)), lotusLeaf, l);
			if ((cx + cy) % 3 === 0) {
				for (let j = 0; j < 5; j++) {
					const p = mesh(keep(new THREE.SphereGeometry(0.1, 6, 5).scale(0.6, 1.3, 0.4)), lotusPink, l);
					p.position.set(Math.cos(j * 1.25) * 0.12 - 0.3, 0.12, Math.sin(j * 1.25) * 0.12 - 0.3);
					p.rotation.z = j;
				}
			}
			l.position.set(cx + 0.5, cy + 1, 0);
			l.scale.setScalar(0.01);
			l.visible = false;
			root.add(l);
			return l;
		});
		return { halo, leaves, grow: 0 };
	});

	/* ------------------------------------------------------------ palm-leaf sutras, and the keeping they give */

	const leafMat = std('#d8c08a', 0.7, { emissive: '#f0c860', emissiveIntensity: 0.3 });
	const sutras = level.sutras.map((u) => {
		// a bundle of palm leaves, cut long and narrow, bound between boards with a cord through them
		const g = new THREE.Group();
		for (let j = 0; j < 4; j++) mesh(keep(new THREE.BoxGeometry(0.62, 0.025, 0.13).translate(0, j * 0.03, 0)), leafMat, g);
		for (const y of [-0.03, 0.13]) mesh(keep(new THREE.BoxGeometry(0.64, 0.025, 0.14).translate(0, y, 0)), wood, g);
		mesh(keep(new THREE.TorusGeometry(0.05, 0.01, 4, 8).rotateX(Math.PI / 2).translate(0, 0.05, 0)), std('#c3161c'), g);
		const h = new THREE.Mesh(keep(new THREE.RingGeometry(0.42, 0.52, 20)), glow('#f0c860', 0.4));
		h.position.z = -0.05;
		g.add(h);
		g.position.set(u.x, u.y, 0);
		root.add(g);
		return g;
	});
	const aura = new THREE.Mesh(keep(new THREE.SphereGeometry(1.05, 20, 14).scale(0.75, 1.15, 0.5)), glow('#f6d27a', 0.18));
	aura.visible = false;
	aura.renderOrder = 5;
	root.add(aura);

	return {
		update(dt, t, sim, view, k, at) {
			/* ---- shots, and the dagger's stroke */
			for (let i = 0; i < shots.length; i++) {
				const o = sim.shots[i];
				const m = shots[i];
				m.visible = !!o;
				if (!o) continue;
				m.position.set(o.x, o.y, 0);
				m.rotation.z = Math.atan2(o.vy, o.vx);
			}
			slash.visible = sim.strikeT >= 0;
			if (slash.visible) {
				const u = sim.strikeT / 0.28;
				slash.position.set(at.x + sim.body.face * 0.9, at.y + 1.1, 0.2);
				slash.rotation.set(0, sim.body.face < 0 ? Math.PI : 0, -0.6 + u * 1.2);
				(slash.material as THREE.MeshBasicMaterial).opacity = 0.8 * (1 - u);
			}

			/* ---- riders and soldiers */
			for (let i = 0; i < foes.length; i++) {
				const f = sim.foes[i];
				const d = foes[i];
				const body = d.mount ? d.mount.root : d.actor.root;
				const show = f.state !== 'gone' && f.x > view.left - 6 && f.x < view.right + 6;
				body.visible = show;
				if (!show) continue;
				body.position.set(f.x, f.y + (d.mount ? 0.04 : 0), d.mount ? -0.1 : -0.05);
				faceAlong(body, f.dir, dt, TOWARD, 10);
				const moving = f.state === 'go' ? (f.spot.kind === 'rider' ? 9 : 2) : 0;
				if (f.state !== d.was) {
					d.was = f.state;
					if (f.state === 'down') {
						d.actor.play('fall');
						d.actor.flash('#ffd0a0', 0.3);
					}
				}
				if (f.state === 'down') {
					d.fade = Math.min(1, f.t / 1.2);
					d.actor.ink(Math.max(0, (d.fade - 0.4) / 0.6));
					d.mount?.ink(Math.max(0, (d.fade - 0.4) / 0.6));
				}
				if (d.mount) {
					d.mount.update(dt, { speed: f.state === 'down' ? 0 : moving, stumble: f.state === 'down' ? Math.min(1, f.t * 1.5) : 0 });
					d.actor.stance(Object.assign(d.mount.riderPose(d.pose), { ox: -0.9, oe: 0.4 }));
					d.actor.update(dt, { speed: 0 });
				} else d.actor.update(dt, { speed: f.state === 'down' ? 0 : moving });
			}

			/* ---- skins and sutras bob; taken, they are gone */
			for (let i = 0; i < airs.length; i++) {
				airs[i].visible = !sim.airTaken[i];
				airs[i].position.y = level.airs[i].y + Math.sin(t * 2 + i) * 0.08;
				airs[i].rotation.y = Math.sin(t * 1.3 + i) * 0.5;
			}
			for (let i = 0; i < sutras.length; i++) {
				sutras[i].visible = !sim.sutraTaken[i];
				sutras[i].position.y = level.sutras[i].y + Math.sin(t * 1.8 + i) * 0.08;
				sutras[i].rotation.y = t * 0.8 + i;
			}
			aura.visible = sim.shield > 0 && (sim.shield > 1.5 || Math.floor(t * 8) % 2 === 0);
			if (aura.visible) {
				aura.position.set(at.x, at.y + (horse ? 1.6 : 0.95), 0);
				aura.scale.setScalar(1 + Math.sin(t * 5) * 0.04);
			}

			/* ---- fire vents: a flicker in the crack, then the flame */
			for (let i = 0; i < vents.length; i++) {
				const s = sim.vents[i];
				const d = vents[i];
				const h = s.state === 'on' ? 2.7 + Math.sin(t * 31 + i) * 0.25 : s.state === 'warn' ? 0.35 + Math.sin(t * 40 + i) * 0.12 : 0.001;
				d.outer.scale.set(s.state === 'on' ? 1 : 0.5, h, s.state === 'on' ? 1 : 0.5);
				d.inner.scale.set(0.5, h * 0.7, 0.5);
				d.outer.visible = d.inner.visible = s.state !== 'off';
				d.light.intensity = s.state === 'on' ? 6 : s.state === 'warn' ? 1.2 : 0;
			}

			/* ---- mud brick shakes, then is gone */
			for (let i = 0; i < crumbles.length; i++) {
				const c = sim.crumbles[i];
				const m = crumbles[i];
				m.visible = c.state !== 'gone';
				m.position.x = c.cx + 0.5 + (c.state === 'shake' ? Math.sin(t * 70 + i) * 0.05 : 0);
			}

			/* ---- the seat glows while he is still; the lotus comes up */
			for (let i = 0; i < seats.length; i++) {
				const s = sim.seats[i];
				const d = seats[i];
				(d.halo.material as THREE.MeshBasicMaterial).opacity = s.lit ? 0.25 + Math.sin(t * 2) * 0.08 : Math.min(0.9, s.calm * 0.8);
				d.halo.scale.setScalar(s.lit ? 1 : 0.6 + s.calm * 0.4);
				if (s.lit && d.grow < 1) d.grow = Math.min(1, d.grow + dt * 1.6);
				for (let j = 0; j < d.leaves.length; j++) {
					const l = d.leaves[j];
					const u = Math.max(0, Math.min(1, d.grow * 1.6 - j * 0.04));
					l.visible = u > 0;
					l.scale.setScalar(Math.max(0.01, u));
					l.position.y = level.seats[i].lotus[j][1] + 1 - (1 - u) * 0.6 + Math.sin(t * 1.5 + j) * 0.02;
				}
			}
			void k;
		},
		on(e) {
			if (e.kind === 'shoot') hero.play(weapon === 'dagger' ? 'thrust' : weapon === 'sling' ? 'throw' : 'shoot', { speed: 2.2 });
			else if (e.kind === 'fell') fx.sparks(v.set(e.x, e.y + 1.2, 0.2), 8, '#ffd0a0');
		},
		dispose() {
			for (const d of foes) {
				disposeTree(d.actor.root);
				d.actor.dispose();
				d.mount?.dispose();
			}
			for (const x of own) x.dispose();
			brick.map?.dispose();
			for (const h of hurdles) h.removeFromParent();
		}
	};
}

export { foeBox };
