import * as THREE from 'three';
import { crowBlade, type CrowBladeId } from '$lib/stage/build/relicSwords';
import { castMats } from '../cast/kits';
import { FIVE, FIVE_TOTAL, crowAt, type CrowAt } from './rules';

/**
 * The Five Crows as a picture: the five blades of the relic hall loose in the air, each wheeling
 * flat and drawing a stroke of its own direction's colour behind it. Out along five spokes, round
 * a fifth of the ring each, and home. Where they are at any moment is `crowAt` in the rules; this
 * file only puts the swords and the strokes there.
 */

/** The five by the direction each keeps, in the order they leave him, with the colour of its stroke (the hall's ribbons). */
export const FIVE_BLADES: { id: CrowBladeId; color: string; en: string; ko: string }[] = [
	{ id: 'centre', color: '#e2ad2c', en: 'Centre', ko: '중앙' },
	{ id: 'east', color: '#2c68cc', en: 'East', ko: '동' },
	{ id: 'south', color: '#c7262d', en: 'South', ko: '남' },
	{ id: 'west', color: '#f6f1e4', en: 'West', ko: '서' },
	{ id: 'north', color: '#0f0e13', en: 'North', ko: '북' }
];

export type Crows = {
	/** True from the throw until the last stroke has dried. */
	readonly flying: boolean;
	/** Throw them from a place. `yaw` is the turn of the throw, `limits` how much of its sweep each may make. */
	begin(x: number, z: number, yaw: number, limits: readonly number[]): void;
	/** Put the five where they are `t` seconds after the throw. */
	update(t: number, dt: number): void;
	/** Where blade `i` is now, on the ground plane. */
	at(i: number, out: THREE.Vector3): THREE.Vector3;
	dispose(): void;
};

const N = 20;
const SCALE = 1.7;
const HEIGHT = 1.2;
const SPIN = 27;
const HALF = 0.4;

type Loose = {
	holder: THREE.Group;
	stroke: THREE.Mesh;
	pos: Float32Array;
	alpha: Float32Array;
	len: number;
	last: THREE.Vector3;
	side: THREE.Vector3;
};

export function makeCrows(scene: THREE.Scene): Crows {
	const group = new THREE.Group();
	group.name = 'five-crows';
	scene.add(group);
	const mats = castMats();
	const own: (THREE.BufferGeometry | THREE.Material)[] = [];
	const box = new THREE.Box3();

	const blades: Loose[] = FIVE_BLADES.map((b) => {
		const model = crowBlade(mats, b.id);
		model.traverse((x) => {
			x.castShadow = true;
		});
		// the hall stands them point up: lay each flat and hold it by its middle, so it wheels
		box.setFromObject(model);
		model.rotation.z = -Math.PI / 2;
		model.position.x = -(box.min.y + box.max.y) / 2;
		const holder = new THREE.Group();
		holder.add(model);
		holder.scale.setScalar(SCALE);
		holder.visible = false;
		group.add(holder);

		const pos = new Float32Array(N * 2 * 3);
		const alpha = new Float32Array(N * 2);
		// which edge of the stroke a point is on, so the brush can thin toward both
		const edge = new Float32Array(N * 2);
		for (let i = 0; i < N; i++) edge[i * 2 + 1] = 1;
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
		geo.setAttribute('edge', new THREE.BufferAttribute(edge, 1));
		const idx: number[] = [];
		for (let i = 0; i < N - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
		geo.setIndex(idx);
		const mat = new THREE.ShaderMaterial({
			transparent: true,
			depthWrite: false,
			side: THREE.DoubleSide,
			uniforms: { uColor: { value: new THREE.Color(b.color) } },
			vertexShader: 'attribute float alpha; attribute float edge; varying float vA; varying float vE; void main(){ vA = alpha; vE = edge; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
			// a loaded brush: full in the middle, thinning to both edges, with the bristles showing as it dries toward the tail
			fragmentShader:
				'uniform vec3 uColor; varying float vA; varying float vE; void main(){ float m = 1.0 - pow(abs(vE * 2.0 - 1.0), 2.6); float hair = 0.5 + 0.5 * sin(vE * 41.0 + sin(vE * 13.0) * 2.0); float a = vA * m * mix(0.55 + 0.45 * hair, 1.0, vA); gl_FragColor = vec4(uColor, a * 0.92);\n#include <colorspace_fragment>\n}'
		});
		own.push(geo, mat);
		const stroke = new THREE.Mesh(geo, mat);
		stroke.frustumCulled = false;
		stroke.renderOrder = 4;
		stroke.visible = false;
		group.add(stroke);
		return { holder, stroke, pos, alpha, len: 0, last: new THREE.Vector3(), side: new THREE.Vector3(1, 0, 0) };
	});

	let on = false;
	let x0 = 0;
	let z0 = 0;
	let yaw0 = 0;
	let dry = 0;
	const limits = [1, 1, 1, 1, 1];
	const c: CrowAt = { angle: 0, k: 0, swept: 0 };
	const p = new THREE.Vector3();

	const place = (i: number, t: number, out: THREE.Vector3) => {
		crowAt(i, t, yaw0, limits[i], c);
		const r = c.k * FIVE.radius;
		return out.set(x0 + Math.sin(c.angle) * r, HEIGHT + Math.sin(c.k * Math.PI) * 0.12, z0 + Math.cos(c.angle) * r);
	};

	/** Lay the newest edge of a stroke at the blade, and fade and narrow the rest toward its tail. */
	const draw = (b: Loose, at: THREE.Vector3 | null) => {
		if (at) {
			const moved = b.len === 0 ? Infinity : at.distanceTo(b.last);
			if (moved > 1e-4 && moved < Infinity) b.side.set(at.z - b.last.z, 0, -(at.x - b.last.x)).normalize();
			// a new edge only once the blade has travelled a hand: a held frame adds none
			if (moved > 0.16) {
				b.pos.copyWithin(6, 0, (N - 1) * 6);
				b.len = Math.min(N, b.len + 1);
				b.last.copy(at);
			}
			if (b.len > 0) {
				b.pos[0] = at.x + b.side.x * HALF;
				b.pos[1] = at.y;
				b.pos[2] = at.z + b.side.z * HALF;
				b.pos[3] = at.x - b.side.x * HALF;
				b.pos[4] = at.y;
				b.pos[5] = at.z - b.side.z * HALF;
			}
		} else b.len = Math.max(0, b.len - 1);
		for (let i = 0; i < N; i++) {
			const a = i < b.len ? Math.pow(1 - i / N, 1.4) : 0;
			b.alpha[i * 2] = a;
			b.alpha[i * 2 + 1] = a;
			if (i >= b.len && b.len > 0) {
				const src = (b.len - 1) * 6;
				b.pos.copyWithin(i * 6, src, src + 6);
			}
		}
		b.stroke.visible = b.len > 1;
		const g = b.stroke.geometry;
		g.attributes.position.needsUpdate = true;
		g.attributes.alpha.needsUpdate = true;
	};

	return {
		get flying() {
			return on;
		},
		begin(x, z, yaw, lim) {
			on = true;
			x0 = x;
			z0 = z;
			yaw0 = yaw;
			dry = 0;
			for (let i = 0; i < 5; i++) {
				limits[i] = lim[i] ?? 1;
				blades[i].len = 0;
				blades[i].side.set(Math.cos(yaw + i * 1.2566), 0, -Math.sin(yaw + i * 1.2566));
			}
		},
		update(t, dt) {
			if (!on) return;
			const out = t >= FIVE.wind && t < FIVE_TOTAL;
			for (let i = 0; i < 5; i++) {
				const b = blades[i];
				b.holder.visible = out;
				if (out) {
					place(i, t, p);
					b.holder.position.copy(p);
					b.holder.rotation.y = t * SPIN + i * 1.3;
					draw(b, p);
				} else draw(b, null);
			}
			if (t >= FIVE_TOTAL) {
				// home: the strokes dry behind them
				dry += dt;
				if (dry > 0.5 || blades.every((b) => b.len === 0)) {
					on = false;
					for (const b of blades) {
						b.len = 0;
						b.stroke.visible = false;
						b.holder.visible = false;
					}
				}
			}
		},
		at: (i, out) => out.copy(blades[i].holder.position),
		dispose() {
			for (const b of blades) b.holder.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
			for (const x of own) x.dispose();
			group.removeFromParent();
		}
	};
}
