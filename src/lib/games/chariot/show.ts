import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Air } from './air';
import { COURSE, PLACES, STORMS, STRIKE, stormAt, stormBeat, type Hoop } from './sky';

/**
 * What the sky shows of the rules: the rings of light, the thunderheads and their lightning, the
 * sun-bolts, and the small things that help the eye (a shadow under the car, a mark where the nose
 * is pointing, streaks of wind). Heaven is drawn on white, so light here is colour, not brightness:
 * gold and vermilion for the rings, and ink for the storm.
 */

const GOLD = '#e39a0c';
const HOT = '#e8540f';
const TRUE = '#c81e1e';
const JADE = '#0f9c8c';
const PALE = '#9db5ad';
const INK = '#1b1440';

const flat = (color: string, opacity = 1, side: THREE.Side = THREE.FrontSide): THREE.MeshBasicMaterial =>
	new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, fog: false, side });

/* ------------------------------------------------------------------ rings of light */

type RingView = { h: Hoop; g: THREE.Group; ring: THREE.Mesh; mat: THREE.MeshBasicMaterial; veil: THREE.Mesh; veilMat: THREE.MeshBasicMaterial };

export type Hoops = {
	/** `lined` is whether the nose is pointing through the ring to be taken next. */
	update(a: Air, t: number, lined: boolean): void;
	/** A ring of the round was taken, or a place found: it opens out and fades. */
	burst(h: Hoop, color?: string): void;
	dispose(): void;
};

export function makeHoops(scene: THREE.Scene): Hoops {
	const root = new THREE.Group();
	root.name = 'rings';
	scene.add(root);
	const thin = new THREE.TorusGeometry(1, 0.026, 6, 64);
	const thick = new THREE.TorusGeometry(1, 0.055, 8, 64);
	const mid = new THREE.TorusGeometry(1, 0.03, 6, 64);
	const disc = new THREE.CircleGeometry(0.97, 48);
	const mats: THREE.Material[] = [];

	const make = (h: Hoop, color: string): RingView => {
		const g = new THREE.Group();
		g.position.set(h.x, h.y, h.z);
		g.rotation.y = Math.atan2(h.nx, h.nz);
		const mat = flat(color);
		const veilMat = flat(color, 0.05, THREE.DoubleSide);
		mats.push(mat, veilMat);
		const ring = new THREE.Mesh(thin, mat);
		const veil = new THREE.Mesh(disc, veilMat);
		ring.renderOrder = 3;
		veil.renderOrder = 2;
		g.add(veil, ring);
		g.scale.setScalar(h.r);
		root.add(g);
		return { h, g, ring, mat, veil, veilMat };
	};

	// the gate ring is the first of the round and the last, so it is made once
	const course = COURSE.rings.slice(0, -1).map((h) => make(h, GOLD));
	const places = PLACES.map((p) => (p.hoop ? make(p.hoop, JADE) : null));
	const last = COURSE.rings.length - 1;

	const puff = make({ x: 0, y: 0, z: 0, nx: 0, nz: 1, r: 1 }, GOLD);
	puff.g.visible = false;
	puff.veil.visible = false;
	puff.ring.geometry = mid;
	let puffAge = 9;
	let puffR = 1;
	let before = 0;

	return {
		update(a, t, lined) {
			const dt = Math.min(0.1, Math.max(0, t - before));
			before = t;
			const beat = 0.5 + 0.5 * Math.sin(t * 5.2);
			course.forEach((v, i) => {
				// the gate comes round again as the last ring
				const k = i === 0 && a.on ? last : i;
				const over = a.result !== '';
				const show = over ? i === 0 : a.on ? k >= a.next : i === 0;
				v.g.visible = show;
				if (!show) return;
				const next = !over && (a.on ? k === a.next : true);
				v.ring.geometry = next ? thick : thin;
				v.g.scale.setScalar(v.h.r * (next ? 1 + 0.025 * beat : 1));
				if (next) {
					v.mat.color.set(lined ? TRUE : HOT);
					v.mat.opacity = 1;
					v.veilMat.color.set(lined ? HOT : GOLD);
					v.veilMat.opacity = lined ? 0.1 + 0.05 * beat : 0.05;
				} else {
					v.mat.color.set(GOLD);
					v.mat.opacity = over ? 0.4 : k === a.next + 1 ? 0.85 : 0.5;
					v.veilMat.color.set(GOLD);
					v.veilMat.opacity = 0.03;
				}
			});
			places.forEach((v, i) => {
				if (!v) return;
				const found = a.found[i];
				v.ring.geometry = found ? thin : thick;
				v.mat.color.set(found ? PALE : JADE);
				v.mat.opacity = found ? 0.4 : 0.9;
				v.veilMat.color.set(found ? PALE : JADE);
				v.veilMat.opacity = found ? 0.02 : 0.05 + 0.04 * Math.sin(t * 2 + i);
			});
			if (puff.g.visible) {
				puffAge += dt;
				const k = puffAge / 0.55;
				if (k >= 1) puff.g.visible = false;
				else {
					puff.g.scale.setScalar(puffR * (1 + k * 0.9));
					puff.mat.opacity = 1 - k;
				}
			}
		},
		burst(h, color = GOLD) {
			puff.g.position.set(h.x, h.y, h.z);
			puff.g.rotation.y = Math.atan2(h.nx, h.nz);
			puff.mat.color.set(color);
			puffR = h.r;
			puffAge = 0;
			puff.g.visible = true;
		},
		dispose() {
			root.removeFromParent();
			thin.dispose();
			thick.dispose();
			mid.dispose();
			disc.dispose();
			for (const m of mats) m.dispose();
		}
	};
}

/* ------------------------------------------------------------------ thunderheads */

/** A thunderhead's shape, a ball of radius 1 made of billows: flat below, heaped above. */
function thunderhead(): THREE.BufferGeometry {
	const lobes: [number, number, number, number, number][] = [
		[0, 0, 0, 0.62, 0.8],
		[0.46, -0.1, 0.1, 0.44, 0.75],
		[-0.44, -0.08, -0.12, 0.46, 0.75],
		[0.1, -0.1, 0.5, 0.42, 0.72],
		[-0.14, -0.12, -0.5, 0.42, 0.72],
		[0.36, -0.06, -0.38, 0.38, 0.75],
		[-0.38, -0.06, 0.38, 0.38, 0.75],
		[0.12, 0.34, 0.06, 0.44, 0.9],
		[-0.2, 0.3, -0.16, 0.36, 0.9],
		[0.3, 0.24, -0.2, 0.3, 0.9],
		[-0.04, 0.6, 0, 0.3, 0.85],
		[0.66, 0.2, 0.2, 0.22, 0.8],
		[-0.66, 0.16, -0.1, 0.24, 0.8]
	];
	const parts = lobes.map(([x, y, z, r, squash]) => {
		const g = new THREE.IcosahedronGeometry(r, 1);
		g.scale(1, squash, 1);
		g.translate(x, y, z);
		return g;
	});
	const g = mergeGeometries(parts, false);
	for (const p of parts) p.dispose();
	if (!g) throw new Error('chariot: thunderhead did not merge');
	return g;
}

const FORKS = 5;
const KINKS = 5;
const P = { x: 0, y: 0, z: 0 };
const BEATS = { charge: 0, strike: false, id: 0 };
const M4 = new THREE.Matrix4();
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

/** A bar from a to b, as a matrix for a unit bar that stands from 0 to 1 on y. */
function bar(m: THREE.Matrix4, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): THREE.Matrix4 {
	const dx = bx - ax;
	const dy = by - ay;
	const dz = bz - az;
	const len = Math.hypot(dx, dy, dz) || 1e-6;
	let sx = dz;
	let sz = -dx;
	const sl = Math.hypot(sx, sz);
	if (sl < 1e-5) {
		sx = 1;
		sz = 0;
	} else {
		sx /= sl;
		sz /= sl;
	}
	const ux = dx / len;
	const uy = dy / len;
	const uz = dz / len;
	const e = m.elements;
	e[0] = sx * r;
	e[1] = 0;
	e[2] = sz * r;
	e[3] = 0;
	e[4] = dx;
	e[5] = dy;
	e[6] = dz;
	e[7] = 0;
	e[8] = -sz * uy * r;
	e[9] = (sz * ux - sx * uz) * r;
	e[10] = sx * uy * r;
	e[11] = 0;
	e[12] = ax;
	e[13] = ay;
	e[14] = az;
	e[15] = 1;
	return m;
}

/** A cheap repeatable scatter: the same fork twitches the same way for the length of one flicker. */
const hash = (n: number): number => {
	const s = Math.sin(n * 127.1) * 43758.5453;
	return s - Math.floor(s);
};

export type Storms = {
	/** Where each thunderhead is now, for the chart and for sound. */
	at: { x: number; y: number; z: number; charge: number; strike: boolean; open: boolean }[];
	update(a: Air, dt: number): void;
	dispose(): void;
};

export function makeStorms(scene: THREE.Scene): Storms {
	const root = new THREE.Group();
	root.name = 'thunderheads';
	scene.add(root);
	const shape = thunderhead();
	const shellGeo = new THREE.IcosahedronGeometry(1, 3);
	const mats: THREE.Material[] = [];
	const views = STORMS.map((s, i) => {
		const g = new THREE.Group();
		const mat = new THREE.MeshStandardMaterial({ color: '#45415a', roughness: 1, metalness: 0, flatShading: true, emissive: '#6a4cff', emissiveIntensity: 0, transparent: true, opacity: 1 });
		const shellMat = flat('#3a23b8', 0, THREE.FrontSide);
		mats.push(mat, shellMat);
		const body = new THREE.Mesh(shape, mat);
		body.scale.setScalar(s.r * 1.05);
		body.rotation.y = i * 1.9;
		const shell = new THREE.Mesh(shellGeo, shellMat);
		shell.scale.setScalar(s.reach);
		shell.renderOrder = 1;
		g.add(body, shell);
		root.add(g);
		return { g, body, mat, shell, shellMat, open: 0 };
	});
	// ink lightning: forks of thin bars, drawn only while a thunderhead strikes
	const barGeo = new THREE.CylinderGeometry(1, 1, 1, 4, 1);
	barGeo.translate(0, 0.5, 0);
	const inkMat = new THREE.MeshBasicMaterial({ color: INK, toneMapped: false, fog: false });
	const forks = new THREE.InstancedMesh(barGeo, inkMat, STORMS.length * FORKS * KINKS);
	forks.frustumCulled = false;
	forks.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	for (let i = 0; i < forks.count; i++) forks.setMatrixAt(i, ZERO);
	root.add(forks);
	const at = STORMS.map(() => ({ x: 0, y: 0, z: 0, charge: 0, strike: false, open: false }));
	let drawn = false;

	return {
		at,
		update(a, dt) {
			let any = false;
			STORMS.forEach((s, i) => {
				const v = views[i];
				stormAt(s, a.clock, P);
				stormBeat(s, a.clock, BEATS);
				const open = a.holes[i] > 0;
				v.g.position.set(P.x, P.y, P.z);
				v.body.rotation.y += dt * 0.05;
				// burned open it is a pale ghost of itself, and comes back as the hole closes
				const want = open ? Math.min(1, a.holes[i] / 1.2) : 0;
				v.open += (want - v.open) * Math.min(1, dt * 6);
				v.mat.opacity = 1 - v.open * 0.84;
				v.mat.color.set('#45415a').lerp(C.set('#f3d79a'), v.open);
				v.mat.depthWrite = v.open < 0.5;
				const live = !open;
				const charge = live ? BEATS.charge : 0;
				const strike = live && BEATS.strike;
				v.mat.emissiveIntensity = strike ? 1.4 : charge * charge * 0.9 * (0.7 + 0.3 * Math.sin(a.clock * 40));
				// the reach shows as the charge builds, so the strike can be read before it lands
				v.shellMat.opacity = strike ? 0.26 : charge * charge * 0.15;
				v.shell.visible = v.shellMat.opacity > 0.004;
				const o = at[i];
				o.x = P.x;
				o.y = P.y;
				o.z = P.z;
				o.charge = charge;
				o.strike = strike;
				o.open = open;
				const base = i * FORKS * KINKS;
				if (!strike) {
					if (drawn) for (let k = 0; k < FORKS * KINKS; k++) forks.setMatrixAt(base + k, ZERO);
					return;
				}
				any = true;
				// the forks change four times in the life of one strike
				const flick = Math.floor((a.clock % 1000) / (STRIKE / 4));
				const hitCar = a.dealt[i] === BEATS.id && Math.hypot(a.x - P.x, a.y - P.y, a.z - P.z) < s.reach + 30;
				for (let f = 0; f < FORKS; f++) {
					const seed = i * 31 + f * 7 + flick * 13;
					// where this fork ends: at the car if it was struck, else somewhere on the reach
					let ex: number;
					let ey: number;
					let ez: number;
					if (f === 0 && hitCar) {
						ex = a.x;
						ey = a.y;
						ez = a.z;
					} else {
						const th = hash(seed) * Math.PI * 2;
						const ph = (hash(seed + 1) - 0.62) * 1.9;
						ex = P.x + Math.cos(th) * Math.cos(ph) * s.reach;
						ey = P.y + Math.sin(ph) * s.reach;
						ez = P.z + Math.sin(th) * Math.cos(ph) * s.reach;
					}
					let px = P.x;
					let py = P.y - s.r * 0.1;
					let pz = P.z;
					for (let k = 0; k < KINKS; k++) {
						const u = (k + 1) / KINKS;
						const j = k === KINKS - 1 ? 0 : s.reach * 0.12;
						const qx = P.x + (ex - P.x) * u + (hash(seed + k * 3 + 2) - 0.5) * j;
						const qy = P.y + (ey - P.y) * u + (hash(seed + k * 3 + 3) - 0.5) * j;
						const qz = P.z + (ez - P.z) * u + (hash(seed + k * 3 + 4) - 0.5) * j;
						forks.setMatrixAt(base + f * KINKS + k, bar(M4, px, py, pz, qx, qy, qz, f === 0 && hitCar ? 0.9 : 0.55 - u * 0.3));
						px = qx;
						py = qy;
						pz = qz;
					}
				}
			});
			if (any || drawn) forks.instanceMatrix.needsUpdate = true;
			drawn = any;
		},
		dispose() {
			root.removeFromParent();
			shape.dispose();
			shellGeo.dispose();
			barGeo.dispose();
			inkMat.dispose();
			forks.dispose();
			for (const m of mats) m.dispose();
		}
	};
}

const C = new THREE.Color();

/* ------------------------------------------------------------------ sun-bolts */

export type Bolts = { update(a: Air): void; dispose(): void };

export function makeBolts(scene: THREE.Scene, count: number): Bolts {
	const geo = new THREE.OctahedronGeometry(1, 0);
	geo.scale(0.55, 0.55, 5.5);
	const mat = new THREE.MeshBasicMaterial({ color: '#ff8a0a', toneMapped: false, fog: false });
	const core = new THREE.MeshBasicMaterial({ color: '#fff3c0', toneMapped: false, fog: false });
	const shots = Array.from({ length: count }, () => {
		const g = new THREE.Group();
		const inner = new THREE.Mesh(geo, core);
		inner.scale.set(0.45, 0.45, 0.8);
		g.add(new THREE.Mesh(geo, mat), inner);
		g.visible = false;
		scene.add(g);
		return g;
	});
	const aim = new THREE.Vector3();
	return {
		update(a) {
			for (let i = 0; i < shots.length; i++) {
				const b = a.bolts[i];
				const g = shots[i];
				g.visible = !!b && b.live;
				if (!b || !b.live) continue;
				g.position.set(b.x, b.y, b.z);
				g.lookAt(aim.set(b.x + b.vx, b.y + b.vy, b.z + b.vz));
			}
		},
		dispose() {
			for (const g of shots) g.removeFromParent();
			geo.dispose();
			mat.dispose();
			core.dispose();
		}
	};
}

/* ------------------------------------------------------------------ helps for the eye */

function dot(draw: (g: CanvasRenderingContext2D, s: number) => void, size = 128): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = size;
	const g = c.getContext('2d');
	if (g) draw(g, size);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	return t;
}

export type Helps = {
	/** The glow about the car, by how much light it has left (0 to 1). */
	glow: THREE.Sprite;
	/** The car's shadow on whatever is under it. */
	shade: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
	/** Where the nose is pointing on the next ring's plane. */
	mark: THREE.Sprite;
	/** A pin over the car for when the camera is far off. */
	pin: THREE.Sprite;
	/** Streaks of wind past the car: more and longer the faster it goes. */
	wind(dt: number, at: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, fwd: THREE.Vector3, speed: number): void;
	dispose(): void;
};

export function makeHelps(scene: THREE.Scene, streaks = 34): Helps {
	const soft = dot((g, s) => {
		const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
		r.addColorStop(0, 'rgba(255,214,110,0.85)');
		r.addColorStop(0.35, 'rgba(255,196,70,0.35)');
		r.addColorStop(1, 'rgba(255,190,60,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, s, s);
	});
	const dark = dot((g, s) => {
		const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
		r.addColorStop(0, 'rgba(30,26,54,0.75)');
		r.addColorStop(0.5, 'rgba(30,26,54,0.35)');
		r.addColorStop(1, 'rgba(30,26,54,0)');
		g.fillStyle = r;
		g.fillRect(0, 0, s, s);
	});
	const diamond = dot((g, s) => {
		g.translate(s / 2, s / 2);
		g.rotate(Math.PI / 4);
		g.lineWidth = s * 0.09;
		g.strokeStyle = 'rgba(20,16,40,0.9)';
		g.strokeRect(-s * 0.27, -s * 0.27, s * 0.54, s * 0.54);
		g.lineWidth = s * 0.045;
		g.strokeStyle = '#ffffff';
		g.strokeRect(-s * 0.27, -s * 0.27, s * 0.54, s * 0.54);
	}, 64);
	const bead = dot((g, s) => {
		g.beginPath();
		g.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2);
		g.fillStyle = '#f2b21f';
		g.fill();
		g.lineWidth = s * 0.1;
		g.strokeStyle = '#3a1d08';
		g.stroke();
	}, 64);

	const glowMat = new THREE.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, fog: false, toneMapped: false });
	const glow = new THREE.Sprite(glowMat);
	glow.renderOrder = 1;
	const shadeMat = new THREE.MeshBasicMaterial({ map: dark, transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
	const shadeGeo = new THREE.CircleGeometry(1, 24);
	shadeGeo.rotateX(-Math.PI / 2);
	const shade = new THREE.Mesh(shadeGeo, shadeMat);
	shade.renderOrder = 1;
	const markMat = new THREE.SpriteMaterial({ map: diamond, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: false });
	const mark = new THREE.Sprite(markMat);
	mark.scale.setScalar(0.035);
	mark.renderOrder = 9;
	mark.visible = false;
	const pinMat = new THREE.SpriteMaterial({ map: bead, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: false, opacity: 0 });
	const pin = new THREE.Sprite(pinMat);
	pin.scale.setScalar(0.03);
	pin.renderOrder = 10;
	scene.add(glow, shade, mark, pin);

	// wind: thin bars that hang in the air while the car flies past them
	const windGeo = new THREE.BoxGeometry(1, 1, 1);
	const windMat = new THREE.MeshBasicMaterial({ color: '#aab6cc', transparent: true, opacity: 0.4, depthWrite: false, fog: false, toneMapped: false });
	const lines = new THREE.InstancedMesh(windGeo, windMat, streaks);
	lines.frustumCulled = false;
	lines.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
	scene.add(lines);
	// each streak: across, up, ahead, in the car's own frame
	const spot = new Float32Array(streaks * 3);
	const place = (i: number, ahead: number): void => {
		const a = hash(i * 9.1 + ahead) * Math.PI * 2;
		const r = 9 + hash(i * 3.7 + ahead * 1.3) * 26;
		spot[i * 3] = Math.cos(a) * r;
		spot[i * 3 + 1] = Math.sin(a) * r * 0.6;
		spot[i * 3 + 2] = ahead;
	};
	for (let i = 0; i < streaks; i++) place(i, -20 + hash(i * 5.3) * 150);
	const m = new THREE.Matrix4();

	return {
		glow,
		shade,
		mark,
		pin,
		wind(dt, at, right, up, fwd, speed) {
			const k = Math.max(0, Math.min(1, (speed - 24) / 80));
			windMat.opacity = 0.12 + 0.4 * k;
			const len = 2 + speed * 0.11;
			const e = m.elements;
			for (let i = 0; i < streaks; i++) {
				spot[i * 3 + 2] -= speed * dt;
				// gone before it reaches the camera behind the car, where one streak would cross the whole screen
				if (spot[i * 3 + 2] < -24) place(i, 120 + hash(i + spot[i * 3]) * 30);
				const x = spot[i * 3];
				const y = spot[i * 3 + 1];
				const z = spot[i * 3 + 2];
				const w = 0.05 + 0.05 * k;
				e[0] = right.x * w;
				e[1] = right.y * w;
				e[2] = right.z * w;
				e[3] = 0;
				e[4] = up.x * w;
				e[5] = up.y * w;
				e[6] = up.z * w;
				e[7] = 0;
				e[8] = fwd.x * len;
				e[9] = fwd.y * len;
				e[10] = fwd.z * len;
				e[11] = 0;
				e[12] = at.x + right.x * x + up.x * y + fwd.x * z;
				e[13] = at.y + right.y * x + up.y * y + fwd.y * z;
				e[14] = at.z + right.z * x + up.z * y + fwd.z * z;
				e[15] = 1;
				lines.setMatrixAt(i, m);
			}
			lines.instanceMatrix.needsUpdate = true;
		},
		dispose() {
			for (const o of [glow, shade, mark, pin, lines]) o.removeFromParent();
			for (const t of [soft, dark, diamond, bead]) t.dispose();
			for (const x of [glowMat, shadeMat, shadeGeo, markMat, pinMat, windGeo, windMat]) x.dispose();
			lines.dispose();
		}
	};
}

/* ------------------------------------------------------------------ sparks */

export type Sparks = {
	/**
	 * A burst of soft round sparks: `n` of them from a point, flung out at up to `fling` metres a second on top
	 * of a shared drift (`vx, vy, vz`), each `size` metres across and gone in about `life` seconds.
	 */
	burst(x: number, y: number, z: number, n: number, color: string, fling: number, size: number, life: number, vx?: number, vy?: number, vz?: number): void;
	update(dt: number): void;
	dispose(): void;
};

/**
 * The shared kit's sparks are a few centimetres across, for people on the ground. From forty metres
 * behind a chariot they cannot be seen, so the sky has its own, in metres.
 */
export function makeSparks(scene: THREE.Scene, max = 420): Sparks {
	const pos = new Float32Array(max * 3);
	const col = new Float32Array(max * 3);
	const size = new Float32Array(max);
	const alpha = new Float32Array(max);
	const vel = new Float32Array(max * 3);
	const life = new Float32Array(max);
	const age = new Float32Array(max);
	const big = new Float32Array(max);
	let next = 0;
	let live = 0;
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
				float d = length(gl_PointCoord - 0.5);
				if (d > 0.5) discard;
				gl_FragColor = vec4(vColor, smoothstep(0.5, 0.2, d) * vAlpha);
				#include <colorspace_fragment>
			}`
	});
	const points = new THREE.Points(geo, mat);
	points.frustumCulled = false;
	points.renderOrder = 6;
	scene.add(points);
	return {
		burst(x, y, z, n, color, fling, s, l, vx = 0, vy = 0, vz = 0) {
			C.set(color);
			for (let k = 0; k < n; k++) {
				const i = next;
				next = (next + 1) % max;
				// a direction off a ball, a speed up to the fling
				const th = Math.random() * Math.PI * 2;
				const u = Math.random() * 2 - 1;
				const w = Math.sqrt(1 - u * u);
				const sp = fling * (0.35 + 0.65 * Math.random());
				pos[i * 3] = x;
				pos[i * 3 + 1] = y;
				pos[i * 3 + 2] = z;
				vel[i * 3] = vx + Math.cos(th) * w * sp;
				vel[i * 3 + 1] = vy + u * sp;
				vel[i * 3 + 2] = vz + Math.sin(th) * w * sp;
				col[i * 3] = C.r;
				col[i * 3 + 1] = C.g;
				col[i * 3 + 2] = C.b;
				big[i] = s * (0.6 + 0.8 * Math.random());
				life[i] = l * (0.6 + 0.8 * Math.random());
				age[i] = 0;
			}
			live = Math.max(live, 1);
			geo.attributes.color.needsUpdate = true;
		},
		update(dt) {
			if (!live) return;
			live = 0;
			for (let i = 0; i < max; i++) {
				if (life[i] <= 0) {
					alpha[i] = 0;
					continue;
				}
				age[i] += dt;
				const k = age[i] / life[i];
				if (k >= 1) {
					life[i] = 0;
					alpha[i] = 0;
					continue;
				}
				live++;
				const slow = Math.exp(-dt * 1.6);
				vel[i * 3] *= slow;
				vel[i * 3 + 1] *= slow;
				vel[i * 3 + 2] *= slow;
				pos[i * 3] += vel[i * 3] * dt;
				pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
				pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
				size[i] = big[i] * (0.6 + 0.6 * k);
				alpha[i] = (1 - k) * (1 - k);
			}
			geo.attributes.position.needsUpdate = true;
			geo.attributes.size.needsUpdate = true;
			geo.attributes.alpha.needsUpdate = true;
			if (!live) live = 0;
		},
		dispose() {
			points.removeFromParent();
			geo.dispose();
			mat.dispose();
		}
	};
}
