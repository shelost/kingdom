import * as THREE from 'three';
import { makeActor, type Actor } from '../cast/actor';
import type { Clip, Pose } from '../cast/moves';
import { painted } from '../world/kit';
import { makeHorse, type CoatName, type Horse } from '../jumong/horse';
import { clamp, type Rider } from './match';

/**
 * The hwarang on horseback. Each rider is a plain young figure in their band's coat (`makeActor` with a
 * `Dress`), the feathered cap (the jougwan) with a band of the same colour, a sash, and the long stick
 * (the jangsi) in the right hand; the horse is Jumong's (`jumong/horse.ts`), unchanged, the reins in
 * the left hand. What polo asks of the horse and the figure that they do not do themselves lives here:
 * the stick, carried and swung on either side of the horse, and the lean out of the saddle to the ball.
 */

export type Band = {
	coat: string;
	sash: string;
	/** The saddle cloth, the stick's head and the cap's band. */
	cloth: string;
	horses: CoatName[];
};

/** Blue for side 0 (the stage's banner blue), red for side 1: the two bands, plain from the far end of the field. */
export const BANDS: [Band, Band] = [
	{ coat: '#2f66b8', sash: '#f2e7c8', cloth: '#24508f', horses: ['white', 'bay'] },
	{ coat: '#a8262b', sash: '#1f1a1c', cloth: '#7e1a1e', horses: ['chestnut', 'darkBay'] }
];

const WHITE = '#ece7da';

/** Reins in the left hand; the stick carried upright in the right, as a rider holds it between strokes. */
const CARRY: Pose = { wx: -0.32, wz: 0.24, we: 1.22, wt: 0.12, grip: 0.18, ox: -0.62, oz: 0.06, oe: 1.05, ot: 0.35 };

/**
 * The stroke on the off side: the stick raised up and back over the head, brought down past the horse's
 * right shoulder with the rider leant out of the saddle so the head is on the ball from 0.42 to 0.54 of
 * the swing (the figure eases a few frames behind a clip, so it is there at the halfway mark)
 * (0.9 m ahead of the girth, 1.2 m out: `STROKE.f0`, `STROKE.s0`), and carried through forward and up.
 * The numbers were found by placing the stick's head in the page, not by eye.
 */
/** Holding the stick up to whirl it: the right arm raised over the head, the body sat up. */
const WHIRL_POSE: Pose = { wx: -2.85, wy: 0, wz: 0.32, we: 0.15, wt: 0, grip: 0, ty: 0.15, tz: -0.05, rz: 0.05, pitch: 0 };

export const OFF_SWING: Clip = {
	dur: 0.5,
	keys: [
		[0, { wx: -0.32, wy: 0, wz: 0.24, we: 1.22, wt: 0.12, grip: 0.18, ty: 0, tz: 0, rz: 0, pitch: 0.1 }],
		[0.24, { wx: -2.4, wy: 0, wz: 0.8, we: 0.6, wt: 0, grip: 0.4, ty: -0.5, tz: -0.1, rz: 0.1, pitch: 0.1 }],
		[0.42, { wx: -0.7, wy: 0, wz: 0.4, we: 0.06, wt: -0.3, grip: 1.4, ty: -0.1, tz: -0.3, rz: 0.4, pitch: 0.35 }],
		[0.54, { wx: -0.7, wy: 0, wz: 0.4, we: 0.06, wt: -0.3, grip: 1.4, ty: -0.1, tz: -0.3, rz: 0.4, pitch: 0.35 }],
		[0.74, { wx: -1.7, wy: 0, wz: 0.35, we: 0.3, wt: 0, grip: 0.9, ty: 0.35, tz: -0.1, rz: 0.1, pitch: 0.2 }],
		[1, { wx: -0.32, wy: 0, wz: 0.24, we: 1.22, wt: 0.12, grip: 0.18, ty: 0, tz: 0, rz: 0, pitch: 0.1 }]
	]
};

/** The stroke on the near side: the right arm brought across, the chest turned left, the rider leant out over the horse's left shoulder. */
export const NEAR_SWING: Clip = {
	dur: 0.5,
	keys: [
		[0, { wx: -0.32, wy: 0, wz: 0.24, we: 1.22, wt: 0.12, grip: 0.18, ty: 0, tz: 0, rz: 0, pitch: 0.1 }],
		[0.24, { wx: -2.4, wy: 0.9, wz: 0.1, we: 0.6, wt: 0, grip: 0.4, ty: 0.7, tz: 0.1, rz: -0.1, pitch: 0.1 }],
		[0.42, { wx: -1.0, wy: 0.8, wz: 0.3, we: 0.06, wt: 0, grip: 1.4, ty: 0.9, tz: 0.3, rz: -0.45, pitch: 0.5 }],
		[0.54, { wx: -1.0, wy: 0.8, wz: 0.3, we: 0.06, wt: 0, grip: 1.4, ty: 0.9, tz: 0.3, rz: -0.45, pitch: 0.5 }],
		[0.74, { wx: -1.7, wy: 0.6, wz: 0.2, we: 0.3, wt: 0, grip: 0.9, ty: 0.5, tz: 0.1, rz: -0.1, pitch: 0.2 }],
		[1, { wx: -0.32, wy: 0, wz: 0.24, we: 1.22, wt: 0.12, grip: 0.18, ty: 0, tz: 0, rz: 0, pitch: 0.1 }]
	]
};

/** What every rider wears that the hall does not make: shared shapes, materials by band. */
export type Tack = {
	cap(side: 0 | 1): THREE.Group;
	sash(side: 0 | 1): THREE.Group;
	stick(side: 0 | 1): THREE.Group;
	dispose(): void;
};

export function makeTack(): Tack {
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};
	const std = (color: string, roughness = 0.7, side: THREE.Side = THREE.FrontSide) => keep(new THREE.MeshStandardMaterial({ color, roughness, side }));

	// the jougwan: a black peaked cap, a band in the band's colour, two pheasant feathers standing from its sides
	const black = std('#15131a', 0.62);
	const capGeo = keep(
		new THREE.LatheGeometry(
			[
				[0.094, 0.168],
				[0.09, 0.2],
				[0.074, 0.25],
				[0.05, 0.3],
				[0.026, 0.335],
				[0.001, 0.348]
			].map(([r, y]) => new THREE.Vector2(r, y)),
			18
		)
	);
	const bandGeo = keep(new THREE.TorusGeometry(0.093, 0.009, 6, 22).rotateX(Math.PI / 2));
	const featherMap = keep(
		painted(64, (c, s) => {
			c.clearRect(0, 0, s, s);
			c.beginPath();
			c.moveTo(s * 0.5, s);
			c.bezierCurveTo(s * 0.98, s * 0.8, s * 0.86, s * 0.25, s * 0.5, 0);
			c.bezierCurveTo(s * 0.14, s * 0.25, s * 0.02, s * 0.8, s * 0.5, s);
			c.closePath();
			c.fillStyle = '#9a6a34';
			c.fill();
			c.save();
			c.clip();
			c.strokeStyle = '#3a2412';
			c.lineWidth = 3.2;
			for (let y = 4; y < s; y += 7.5) {
				c.beginPath();
				c.moveTo(0, y + 5);
				c.lineTo(s * 0.5, y);
				c.lineTo(s, y + 5);
				c.stroke();
			}
			c.restore();
			c.strokeStyle = '#e8d6a8';
			c.lineWidth = 2;
			c.beginPath();
			c.moveTo(s * 0.5, s);
			c.lineTo(s * 0.5, 2);
			c.stroke();
		})
	);
	const quill = keep(new THREE.MeshStandardMaterial({ map: featherMap, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 }));
	const featherGeo = keep(new THREE.PlaneGeometry(0.05, 0.46, 1, 6).translate(0, 0.23, 0));
	{
		// a feather bows back under its own length
		const pos = featherGeo.attributes.position;
		for (let i = 0; i < pos.count; i++) pos.setZ(i, -0.5 * pos.getY(i) * pos.getY(i));
		featherGeo.computeVertexNormals();
	}

	// the sash, knotted at the left hip with its two ends hanging
	const sashRing = keep(new THREE.TorusGeometry(0.155, 0.03, 6, 20).rotateX(Math.PI / 2));
	const sashTail = keep(new THREE.PlaneGeometry(0.06, 0.34).translate(0, -0.17, 0));

	// the jangsi: a painted shaft, and at its end a stick of green wood bent round into a loop and bound to it,
	// "like a cow's nose ring" (소코뚜레), about nine chon across, that scoops and flings the ball
	const shaftGeo = keep(new THREE.CylinderGeometry(0.011, 0.016, 1.3, 6).translate(0, 0.57, 0));
	const headGeo = keep(new THREE.TorusGeometry(0.1, 0.012, 5, 20).scale(1, 1.25, 1).translate(0, 1.33, 0));
	const bindGeo = keep(new THREE.CylinderGeometry(0.02, 0.02, 0.09, 6).translate(0, 1.19, 0));
	const cane = std('#7a5a34', 0.55);

	const bandMats = BANDS.map((b) => std(b.cloth, 0.55, THREE.DoubleSide));
	const sashMats = BANDS.map((b) => std(b.sash, 0.75, THREE.DoubleSide));

	const shadowed = (g: THREE.Group) => {
		g.traverse((x) => (x.castShadow = true));
		return g;
	};

	return {
		cap(side) {
			const g = new THREE.Group();
			const cap = new THREE.Mesh(capGeo, black);
			cap.scale.set(1, 1, 1.12);
			cap.position.z = -0.008;
			cap.rotation.x = -0.1;
			const band = new THREE.Mesh(bandGeo, bandMats[side]);
			band.scale.set(1, 1, 1.12);
			band.position.set(0, 0.174, -0.008);
			band.rotation.x = -0.1;
			g.add(cap, band);
			for (const s of [-1, 1]) {
				const f = new THREE.Mesh(featherGeo, quill);
				f.position.set(s * 0.07, 0.215, -0.012);
				f.rotation.set(-0.16, s * -0.5, s * -0.36);
				g.add(f);
			}
			return shadowed(g);
		},
		sash(side) {
			const g = new THREE.Group();
			const ring = new THREE.Mesh(sashRing, sashMats[side]);
			ring.scale.set(1, 1, 0.82);
			g.add(ring);
			for (const s of [0, 1]) {
				const t = new THREE.Mesh(sashTail, sashMats[side]);
				t.position.set(0.13 + s * 0.035, 0, 0.06);
				t.rotation.set(0.15, 0.9, 0.1 - s * 0.2);
				g.add(t);
			}
			return shadowed(g);
		},
		stick(side) {
			// the whole stick sits on a pivot, so it can be whirled round the forearm (userData.spin)
			const g = new THREE.Group();
			const spin = new THREE.Group();
			const shaft = new THREE.Mesh(shaftGeo, cane);
			const head = new THREE.Mesh(headGeo, cane);
			const bind = new THREE.Mesh(bindGeo, bandMats[side]);
			spin.add(shaft, head, bind);
			spin.position.y = -0.06;
			g.add(spin);
			g.userData.spin = spin;
			return shadowed(g);
		},
		dispose() {
			for (const x of own) x.dispose();
		}
	};
}

export type Rig = {
	horse: Horse;
	actor: Actor;
	root: THREE.Group;
	/** Each frame, from the rules' rider. */
	update(dt: number, r: Rider): void;
	/** Swing the stick on this side: 1 off (right), -1 near (left). */
	swing(side: 1 | -1): void;
	dispose(): void;
};

/** One hwarang on one horse, in the colours of side `side`; `nth` picks the horse within the band. */
export function makeRig(tack: Tack, side: 0 | 1, nth: number, seed: number): Rig {
	const band = BANDS[side];
	const horse = makeHorse({ coat: band.horses[nth % band.horses.length], tack: { cloth: band.cloth, trim: '#d9b45a', saddle: 'tree', stirrups: true }, seed });
	const actor = makeActor(
		{ kind: 'official', robe: band.coat, trim: WHITE, legs: WHITE, height: 1.64, hat: false, hem: -0.42, beard: false },
		{ weapon: 'none', seed: seed * 3 + 1 }
	);
	actor.sockets.head.add(tack.cap(side));
	// the sash goes round the waist: the hip socket sits at the left hip, so it is set back to the middle
	const sash = tack.sash(side);
	sash.position.set(-0.19, 0.02, -0.05);
	actor.sockets.hip.add(sash);
	const stick = tack.stick(side);
	const spin = stick.userData.spin as THREE.Group;
	actor.sockets.hand.add(stick);
	let whirl = 0;
	horse.mount(actor, actor.sockets.off);
	horse.root.traverse((x) => {
		if ((x as THREE.Mesh).isMesh) x.castShadow = true;
	});

	const pose: Pose = {};
	return {
		horse,
		actor,
		root: horse.root,
		update(dt, r) {
			horse.root.position.set(r.x, 0, r.z);
			horse.root.rotation.y = r.yaw;
			const v = Math.max(0, r.speed);
			// into the turn: the horse's lean is + to its left, and a turn of + is to the right
			const lean = clamp((-r.turn * v) / 13, -1, 1);
			horse.update(dt, { speed: v, lean, head: r.burst > 0 ? -0.4 : 0 });
			horse.riderPose(pose);
			Object.assign(pose, CARRY);
			if (r.wind >= 0) {
				// the whirl: the arm up and the stick swept round over the head, faster as it winds
				Object.assign(pose, WHIRL_POSE);
				whirl += dt * (9 + 9 * r.wind);
				spin.rotation.z = whirl;
			} else if (whirl) {
				whirl = 0;
				spin.rotation.z = 0;
			}
			actor.stance(pose);
			actor.update(dt, { speed: 0 });
		},
		swing(s) {
			actor.play(s > 0 ? OFF_SWING : NEAR_SWING);
		},
		dispose() {
			horse.dismount();
			actor.dispose();
			horse.dispose();
		}
	};
}
