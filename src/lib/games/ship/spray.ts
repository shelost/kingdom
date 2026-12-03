import * as THREE from 'three';

/**
 * Soft points on the sea: the wake behind every hull, spray where a bow strikes, and wood chips
 * where a plank goes. Sized in metres, so they read from the stern and from far above alike (the
 * shared `makeFx` is sized for people on foot). Never blood: a ram throws splinters and white water.
 */

export type Spray = {
	/** A puff of foam that spreads and fades on the water. */
	foam(x: number, z: number, size: number, life: number): void;
	/** Water thrown up: `n` drops from a point, with a push along (vx, vz). */
	burst(x: number, y: number, z: number, n: number, color: string, speed: number, size: number, vx?: number, vz?: number): void;
	/** 0..1: how high the view looks down on the water (1 straight down). */
	lift(k: number): void;
	update(dt: number): void;
	dispose(): void;
};

const MAX = 1400;

export function makeSpray(scene: THREE.Scene): Spray {
	const pos = new Float32Array(MAX * 3);
	const col = new Float32Array(MAX * 3);
	const size = new Float32Array(MAX);
	const alpha = new Float32Array(MAX);
	const vel = new Float32Array(MAX * 3);
	const life = new Float32Array(MAX);
	const age = new Float32Array(MAX);
	const s0 = new Float32Array(MAX);
	const grow = new Float32Array(MAX);
	const flat = new Uint8Array(MAX);
	let next = 0;
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
	geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
	geo.setAttribute('onWater', new THREE.BufferAttribute(flat, 1, true));
	const uLift = { value: 1 };
	const mat = new THREE.ShaderMaterial({
		uniforms: { uLift },
		transparent: true,
		depthWrite: false,
		vertexShader: /* glsl */ `
			attribute float size;
			attribute float alpha;
			attribute float onWater;
			attribute vec3 color;
			uniform float uLift;
			varying vec3 vColor;
			varying float vAlpha;
			void main() {
				vColor = color;
				// foam lying on the water is a round blot seen from above, and a streak seen low along it
				// ('flat' itself is a reserved word in GLSL 3)
				vAlpha = alpha * mix(1.0, uLift, onWater);
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				gl_Position = projectionMatrix * mv;
				gl_PointSize = clamp(size * projectionMatrix[1][1] * 360.0 / max(0.1, -mv.z), 1.0, 96.0);
			}`,
		fragmentShader: /* glsl */ `
			varying vec3 vColor;
			varying float vAlpha;
			void main() {
				vec2 p = gl_PointCoord - 0.5;
				float d = length(p);
				if (d > 0.5) discard;
				gl_FragColor = vec4(vColor, smoothstep(0.5, 0.2, d) * vAlpha);
				#include <colorspace_fragment>
			}`
	});
	const points = new THREE.Points(geo, mat);
	points.frustumCulled = false;
	points.renderOrder = 5;
	scene.add(points);
	const c = new THREE.Color();
	const WHITE = new THREE.Color('#f4f2ea');

	const spawn = (x: number, y: number, z: number, vx: number, vy: number, vz: number, color: THREE.Color, sz: number, l: number, gr: number, onWater: boolean): void => {
		const i = next;
		next = (next + 1) % MAX;
		pos[i * 3] = x;
		pos[i * 3 + 1] = y;
		pos[i * 3 + 2] = z;
		vel[i * 3] = vx;
		vel[i * 3 + 1] = vy;
		vel[i * 3 + 2] = vz;
		col[i * 3] = color.r;
		col[i * 3 + 1] = color.g;
		col[i * 3 + 2] = color.b;
		s0[i] = sz;
		grow[i] = gr;
		life[i] = l;
		age[i] = 0;
		flat[i] = onWater ? 1 : 0;
	};

	return {
		foam(x, z, sz, l) {
			spawn(x, 0.25, z, 0, 0, 0, WHITE, sz, l, 1.6, true);
		},
		burst(x, y, z, n, color, speed, sz, vx = 0, vz = 0) {
			c.set(color);
			for (let k = 0; k < n; k++) {
				const a = Math.random() * Math.PI * 2;
				const r = Math.random() * speed;
				spawn(x, y, z, Math.cos(a) * r + vx, speed * (0.5 + Math.random()), Math.sin(a) * r + vz, c, sz * (0.6 + Math.random() * 0.8), 0.7 + Math.random() * 0.6, 0.4, false);
			}
		},
		lift(k) {
			uLift.value = Math.min(1, Math.max(0.12, k));
		},
		update(dt) {
			for (let i = 0; i < MAX; i++) {
				if (life[i] <= 0) {
					alpha[i] = 0;
					continue;
				}
				age[i] += dt;
				const k = age[i] / life[i];
				if (k >= 1) {
					life[i] = 0;
					alpha[i] = 0;
					size[i] = 0;
					continue;
				}
				if (!flat[i]) {
					vel[i * 3 + 1] -= 9.8 * dt;
					pos[i * 3] += vel[i * 3] * dt;
					pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
					pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
					if (pos[i * 3 + 1] < 0.1) {
						pos[i * 3 + 1] = 0.1;
						life[i] = Math.min(life[i], age[i] + 0.15);
					}
				}
				alpha[i] = flat[i] ? 0.3 * (1 - k) * Math.min(1, k * 6) : 0.95 * (1 - k * k);
				size[i] = s0[i] * (1 + grow[i] * k);
			}
			geo.attributes.position.needsUpdate = true;
			geo.attributes.color.needsUpdate = true;
			geo.attributes.size.needsUpdate = true;
			geo.attributes.alpha.needsUpdate = true;
			geo.attributes.onWater.needsUpdate = true;
		},
		dispose() {
			geo.dispose();
			mat.dispose();
			points.removeFromParent();
		}
	};
}
