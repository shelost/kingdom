import * as THREE from 'three';

/**
 * How a blow lands in these games: ink, sparks and petals, never gore. One pool of soft points for
 * everything that flies, ink that pools where someone falls, and a shake for the camera.
 */

export type Fx = {
	group: THREE.Group;
	/** A splash of ink thrown along `dir`. */
	ink(at: THREE.Vector3, dir?: THREE.Vector3, n?: number, color?: string): void;
	/** Steel on steel. */
	sparks(at: THREE.Vector3, n?: number, color?: string): void;
	petals(at: THREE.Vector3, n?: number, color?: string): void;
	dust(at: THREE.Vector3, n?: number, color?: string): void;
	/** Rising motes: a heal, a blessing, a soul. */
	motes(at: THREE.Vector3, n?: number, color?: string): void;
	/** A pool of ink that spreads on the ground and dries away. */
	pool(at: THREE.Vector3, radius?: number, color?: string): void;
	/** A ring that opens on the ground: a landing, a shout, a hit that counts. */
	ring(at: THREE.Vector3, radius?: number, color?: string): void;
	/** Jolt the camera. Call `shake(camera)` after placing it each frame. */
	jolt(amount: number): void;
	shake(camera: THREE.Camera): void;
	update(dt: number): void;
	dispose(): void;
};

const MAX = 900;

export function makeFx(scene: THREE.Scene): Fx {
	const group = new THREE.Group();
	group.name = 'fx';
	scene.add(group);

	const pos = new Float32Array(MAX * 3);
	const col = new Float32Array(MAX * 3);
	const size = new Float32Array(MAX);
	const alpha = new Float32Array(MAX);
	const vel = new Float32Array(MAX * 3);
	const life = new Float32Array(MAX);
	const age = new Float32Array(MAX);
	const grav = new Float32Array(MAX);
	const drag = new Float32Array(MAX);
	const size0 = new Float32Array(MAX);
	const grow = new Float32Array(MAX);
	life.fill(0);
	let next = 0;

	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	geo.setAttribute('size', new THREE.BufferAttribute(size, 1));
	geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1));
	const mat = new THREE.ShaderMaterial({
		transparent: true,
		depthWrite: false,
		vertexShader: /* glsl */ `
			attribute float size;
			attribute float alpha;
			attribute vec3 color;
			varying vec3 vColor;
			varying float vAlpha;
			void main() {
				vColor = color;
				vAlpha = alpha;
				vec4 mv = modelViewMatrix * vec4(position, 1.0);
				gl_Position = projectionMatrix * mv;
				gl_PointSize = size * (projectionMatrix[1][1] * 500.0) / max(0.1, -mv.z);
			}`,
		fragmentShader: /* glsl */ `
			varying vec3 vColor;
			varying float vAlpha;
			void main() {
				vec2 p = gl_PointCoord - 0.5;
				float d = length(p);
				if (d > 0.5) discard;
				float a = smoothstep(0.5, 0.32, d) * vAlpha;
				gl_FragColor = vec4(vColor, a);
				#include <colorspace_fragment>
			}`
	});
	const points = new THREE.Points(geo, mat);
	points.frustumCulled = false;
	points.renderOrder = 5;
	group.add(points);

	const c = new THREE.Color();
	const spawn = (at: THREE.Vector3, vx: number, vy: number, vz: number, color: string, s: number, l: number, g: number, dr: number, gr = 0) => {
		const i = next;
		next = (next + 1) % MAX;
		pos[i * 3] = at.x;
		pos[i * 3 + 1] = at.y;
		pos[i * 3 + 2] = at.z;
		vel[i * 3] = vx;
		vel[i * 3 + 1] = vy;
		vel[i * 3 + 2] = vz;
		c.set(color);
		col[i * 3] = c.r;
		col[i * 3 + 1] = c.g;
		col[i * 3 + 2] = c.b;
		size0[i] = s;
		grow[i] = gr;
		life[i] = l;
		age[i] = 0;
		grav[i] = g;
		drag[i] = dr;
	};
	const R = () => Math.random() * 2 - 1;

	/* ---------------------------------------------------------- flat marks on the ground */

	type Mark = { mesh: THREE.Mesh; age: number; life: number; r0: number; r1: number; ring: boolean };
	const marks: Mark[] = [];
	const discGeo = new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2);
	const ringGeo = new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2);
	const mark = (at: THREE.Vector3, r0: number, r1: number, color: string, lifeS: number, ring: boolean) => {
		const m = new THREE.Mesh(ring ? ringGeo : discGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
		m.position.set(at.x, at.y + 0.02, at.z);
		m.scale.setScalar(r0);
		m.renderOrder = 2;
		group.add(m);
		marks.push({ mesh: m, age: 0, life: lifeS, r0, r1, ring });
	};

	let trauma = 0;
	let shakeT = 0;

	return {
		group,
		ink(at, dir, n = 16, color = '#0d0c10') {
			for (let i = 0; i < n; i++) {
				const sp = 1.5 + Math.random() * 3.5;
				spawn(at, (dir?.x ?? 0) * sp + R() * 1.4, (dir?.y ?? 0.4) * sp + Math.random() * 2.2, (dir?.z ?? 0) * sp + R() * 1.4, color, 0.05 + Math.random() * 0.09, 0.5 + Math.random() * 0.5, 9, 1.2);
			}
		},
		sparks(at, n = 12, color = '#ffd27a') {
			for (let i = 0; i < n; i++) spawn(at, R() * 4, Math.random() * 4, R() * 4, color, 0.025 + Math.random() * 0.03, 0.18 + Math.random() * 0.25, 7, 2);
		},
		petals(at, n = 14, color = '#f6b6c8') {
			for (let i = 0; i < n; i++) spawn(at, R() * 1.6, 0.6 + Math.random() * 1.8, R() * 1.6, color, 0.04 + Math.random() * 0.04, 1.2 + Math.random() * 1.2, 1.2, 1.6);
		},
		dust(at, n = 8, color = '#cbb894') {
			for (let i = 0; i < n; i++) spawn(at, R() * 1.2, 0.2 + Math.random() * 0.6, R() * 1.2, color, 0.12 + Math.random() * 0.1, 0.5 + Math.random() * 0.4, -0.3, 2.5, 0.5);
		},
		motes(at, n = 10, color = '#fff2b0') {
			for (let i = 0; i < n; i++) spawn(new THREE.Vector3(at.x + R() * 0.5, at.y + Math.random() * 0.6, at.z + R() * 0.5), R() * 0.2, 0.5 + Math.random() * 0.9, R() * 0.2, color, 0.03 + Math.random() * 0.03, 1 + Math.random() * 0.8, -0.2, 0.6);
		},
		pool(at, radius = 0.9, color = '#0b0a0e') {
			mark(at, 0.1, radius, color, 6, false);
		},
		ring(at, radius = 1.6, color = '#ffffff') {
			mark(at, 0.2, radius, color, 0.45, true);
		},
		jolt(amount) {
			trauma = Math.min(1, trauma + amount);
		},
		shake(camera) {
			if (trauma <= 0.001) return;
			const k = trauma * trauma * 0.18;
			camera.position.x += Math.sin(shakeT * 91.3) * k;
			camera.position.y += Math.sin(shakeT * 113.7 + 1.3) * k;
			camera.rotateZ(Math.sin(shakeT * 77.1 + 0.7) * k * 0.12);
		},
		update(dt) {
			shakeT += dt;
			trauma = Math.max(0, trauma - dt * 2.4);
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
				const d = Math.max(0, 1 - drag[i] * dt);
				vel[i * 3] *= d;
				vel[i * 3 + 2] *= d;
				vel[i * 3 + 1] = vel[i * 3 + 1] * d - grav[i] * dt;
				pos[i * 3] += vel[i * 3] * dt;
				pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
				pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
				alpha[i] = 1 - k * k;
				size[i] = size0[i] * (1 + grow[i] * k * 3);
			}
			geo.attributes.position.needsUpdate = true;
			geo.attributes.alpha.needsUpdate = true;
			geo.attributes.size.needsUpdate = true;
			geo.attributes.color.needsUpdate = true;
			for (let i = marks.length - 1; i >= 0; i--) {
				const m = marks[i];
				m.age += dt;
				const k = m.age / m.life;
				if (k >= 1) {
					(m.mesh.material as THREE.Material).dispose();
					m.mesh.removeFromParent();
					marks.splice(i, 1);
					continue;
				}
				const e = m.ring ? 1 - Math.pow(1 - k, 3) : 1 - Math.pow(1 - Math.min(1, k * 5), 3);
				m.mesh.scale.setScalar(m.r0 + (m.r1 - m.r0) * e);
				(m.mesh.material as THREE.MeshBasicMaterial).opacity = m.ring ? 0.9 * (1 - k) : 0.85 * (1 - Math.max(0, (k - 0.6) / 0.4));
			}
		},
		dispose() {
			for (const m of marks) (m.mesh.material as THREE.Material).dispose();
			marks.length = 0;
			geo.dispose();
			mat.dispose();
			discGeo.dispose();
			ringGeo.dispose();
			group.removeFromParent();
		}
	};
}
