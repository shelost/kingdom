/**
 * The fall out of heaven, as 3D: a chariot under a red parasol leaves a palace
 * isle above the clouds, dives through the cloud decks trailing a faint
 * five-colour vapour, and strikes the south rim of the white mountain's crater,
 * which stands out of a sea of mist at dawn. Lit and shaded for real (lacquer,
 * gold, silk, fur, snow) so the painted stills after it do not jar. Everything
 * is posed from the shot's `k` and the film clock, so a scrub lands on the same frame.
 */
import * as THREE from 'three';
import { cloudTexture, mistTexture } from '$lib/stage/build/nature';
import { CLOUD_DECKS, fallAt, fallS, IMPACT, PAEKTU } from '../mapPlan';
import { DAWN_HAZE, METRE, type Ground } from './ground';

const OBANG = ['#3e79e4', '#e0402e', '#f2c94a', '#f7f2e6', '#3a3a44'];
/** Sheet units to world units. */
const W = 1 / 50;

type Finish = { metal?: number; rough?: number; emissive?: string; side?: THREE.Side };

const surface = (color: string, o: Finish = {}) =>
	new THREE.MeshStandardMaterial({ color, metalness: o.metal ?? 0, roughness: o.rough ?? 0.8, emissive: o.emissive ?? '#000000', side: o.side ?? THREE.FrontSide });

function part<T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T {
	o.position.set(x, y, z);
	return o;
}

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => new THREE.Mesh(geo, mat);

/** A strip that streams back from its root, rising `rise` per unit back; its rest shape is kept for the wind. */
function streamer(width: number, length: number, mat: THREE.Material, rise: number): THREE.Mesh {
	const geo = new THREE.PlaneGeometry(width, length, 1, 18).translate(0, -length / 2, 0).rotateX(Math.PI / 2);
	const m = mesh(geo, mat);
	m.userData.base = Float32Array.from(geo.attributes.position.array);
	m.userData.rise = rise;
	return m;
}

/** A turned shape from a (radius, height) profile, wider across than deep, with soft vertical folds strongest at the hem. */
function lathe(profile: [number, number][], folds: number, depth: number, top: number, sides = 48): THREE.BufferGeometry {
	const geo = new THREE.LatheGeometry(
		profile.map(([r, y]) => new THREE.Vector2(r, y)),
		sides
	);
	const p = geo.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i);
		const y = p.getY(i);
		const z = p.getZ(i);
		const a = Math.atan2(z, x);
		const k = 1 + depth * Math.sin(a * folds + y * 4) * (1 - Math.min(1, y / top));
		p.setXYZ(i, x * k * 1.16, y, z * k * 0.86);
	}
	geo.computeVertexNormals();
	return geo;
}

/**
 * The man in the chariot, after his portrait: a tall figure in a long pale robe with wide
 * sleeves and a white sash, a thick fur stole round the neck and down the front, long
 * dark-brown hair to the shoulder blades and a beard. Feet at the origin, facing +z.
 */
function figure(robe: THREE.Material, fur: THREE.Material, skin: THREE.Material, hairMat: THREE.Material): THREE.Group {
	const g = new THREE.Group();
	const body = lathe(
		[
			[0.001, 0],
			[0.25, 0],
			[0.24, 0.08],
			[0.2, 0.28],
			[0.15, 0.42],
			[0.165, 0.52],
			[0.19, 0.6],
			[0.16, 0.655],
			[0.07, 0.69],
			[0.045, 0.71]
		],
		9,
		0.07,
		0.62
	);
	g.add(mesh(body, robe));
	// the sash, tied in front
	g.add(part(mesh(new THREE.TorusGeometry(0.152, 0.016, 8, 40).rotateX(Math.PI / 2).scale(1.16, 1, 0.86), robe), 0, 0.43, 0));
	g.add(part(mesh(new THREE.SphereGeometry(0.03, 10, 8).scale(1.4, 1, 0.7), robe), 0, 0.43, 0.135));

	// wide sleeves hanging forward to the rail, hands just out of them
	for (const s of [-1, 1]) {
		const sleeve = new THREE.Group();
		const bell = lathe(
			[
				[0.05, 0],
				[0.075, -0.12],
				[0.11, -0.26],
				[0.14, -0.36]
			],
			6,
			0.08,
			-1
		);
		sleeve.add(mesh(bell, robe));
		sleeve.add(part(mesh(new THREE.SphereGeometry(0.035, 12, 10).scale(0.8, 1.1, 1), skin), 0, -0.34, 0.02));
		sleeve.position.set(s * 0.2, 0.62, 0.02);
		sleeve.rotation.set(-0.75, 0, s * 0.22);
		g.add(sleeve);
	}

	// the fur stole: from the waist, up over each shoulder, round the back of the neck
	const stole = new THREE.CatmullRomCurve3([
		new THREE.Vector3(0.085, 0.3, 0.16),
		new THREE.Vector3(0.1, 0.5, 0.17),
		new THREE.Vector3(0.14, 0.64, 0.07),
		new THREE.Vector3(0.1, 0.7, -0.07),
		new THREE.Vector3(0, 0.715, -0.11),
		new THREE.Vector3(-0.1, 0.7, -0.07),
		new THREE.Vector3(-0.14, 0.64, 0.07),
		new THREE.Vector3(-0.1, 0.5, 0.17),
		new THREE.Vector3(-0.085, 0.3, 0.16)
	]);
	const tubular = 120;
	const radial = 14;
	const tube = new THREE.TubeGeometry(stole, tubular, 0.05, radial, false);
	const tufts = noise2(17);
	const tp = tube.attributes.position;
	const tn = tube.attributes.normal;
	for (let i = 0; i <= tubular; i++) {
		for (let j = 0; j <= radial; j++) {
			const v = i * (radial + 1) + j;
			const puff = 0.012 + 0.03 * tufts(i * 0.45, (j % radial) * 0.9);
			tp.setXYZ(v, tp.getX(v) + tn.getX(v) * puff, tp.getY(v) + tn.getY(v) * puff, tp.getZ(v) + tn.getZ(v) * puff);
		}
	}
	tube.computeVertexNormals();
	g.add(mesh(tube, fur));

	// head, beard and hair
	g.add(part(mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.07, 12), skin), 0, 0.725, 0.005));
	g.add(part(mesh(new THREE.SphereGeometry(0.082, 20, 16).scale(0.9, 1.12, 0.96), skin), 0, 0.8, 0.01));
	g.add(part(mesh(new THREE.SphereGeometry(0.06, 14, 12).scale(1, 1.15, 0.7), hairMat), 0, 0.745, 0.05));
	g.add(part(mesh(new THREE.SphereGeometry(0.09, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.6).scale(0.95, 1.1, 1), hairMat), 0, 0.805, -0.006));
	const fall = new THREE.CylinderGeometry(0.085, 0.18, 0.32, 24, 6, true, Math.PI * 0.55, Math.PI * 0.9);
	const fp = fall.attributes.position;
	for (let i = 0; i < fp.count; i++) {
		const y = fp.getY(i);
		const a = Math.atan2(fp.getX(i), fp.getZ(i));
		const wave = 1 + 0.08 * Math.sin(a * 11 + y * 9) * (0.5 - y / 0.32);
		fp.setXYZ(i, fp.getX(i) * wave, y, fp.getZ(i) * wave);
	}
	fall.computeVertexNormals();
	g.add(part(mesh(fall, hairMat), 0, 0.66, -0.03));
	return g;
}

/** The chariot, a unit long, facing +z. Returns the parts that move. */
function chariot() {
	const root = new THREE.Group();
	const lacquer = surface('#9e2a22', { rough: 0.32, metal: 0.05 });
	const gold = surface('#d9a84a', { metal: 0.9, rough: 0.28 });
	const wood = surface('#4a2e1e', { rough: 0.7 });
	const robe = new THREE.MeshPhysicalMaterial({ color: '#eef0ec', roughness: 0.62, sheen: 0.85, sheenRoughness: 0.45, sheenColor: new THREE.Color('#b8cde2'), side: THREE.DoubleSide });
	const fur = surface('#f2ede3', { rough: 1 });
	const skin = surface('#d6a586', { rough: 0.62 });
	const hairMat = surface('#2b1e17', { rough: 0.5, side: THREE.DoubleSide });
	const silk = surface('#b3271f', { rough: 0.55, side: THREE.DoubleSide });

	// the car: a lacquered box with a gold-capped rail, a floor, and a pole with a dragon's head
	root.add(part(mesh(new THREE.BoxGeometry(0.72, 0.3, 0.86), lacquer), 0, 0.36, 0));
	root.add(part(mesh(new THREE.BoxGeometry(0.8, 0.04, 0.94), wood), 0, 0.2, 0));
	for (const x of [-0.37, 0.37]) root.add(part(mesh(new THREE.BoxGeometry(0.05, 0.06, 0.9), gold), x, 0.54, 0));
	root.add(part(mesh(new THREE.BoxGeometry(0.78, 0.06, 0.05), gold), 0, 0.54, 0.44));
	for (const x of [-0.37, 0, 0.37]) root.add(part(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), gold), x, 0.6, 0.44));
	root.add(part(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.9, 8).rotateX(Math.PI / 2), wood), 0, 0.3, 0.86));
	const head = part(mesh(new THREE.ConeGeometry(0.05, 0.16, 8).rotateX(Math.PI / 2), gold), 0, 0.32, 1.34);
	root.add(head, part(mesh(new THREE.SphereGeometry(0.055, 10, 8), gold), 0, 0.33, 1.27));

	const wheels: THREE.Group[] = [];
	for (const x of [-0.45, 0.45]) {
		const w = new THREE.Group();
		w.add(mesh(new THREE.TorusGeometry(0.33, 0.03, 10, 36).rotateY(Math.PI / 2), gold));
		w.add(mesh(new THREE.TorusGeometry(0.3, 0.018, 8, 36).rotateY(Math.PI / 2), wood));
		for (let i = 0; i < 12; i++) {
			const spoke = mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.6, 5), wood);
			spoke.rotation.x = (i / 12) * Math.PI;
			w.add(spoke);
		}
		w.add(mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.1, 12).rotateZ(Math.PI / 2), gold));
		w.position.set(x, 0.33, -0.05);
		root.add(w);
		wheels.push(w);
	}

	const rider = figure(robe, fur, skin, hairMat);
	rider.position.set(0, 0.5, -0.1);
	root.add(rider);
	// long hair and the outer robe stream back in the wind of the fall
	const hair: THREE.Mesh[] = [];
	for (const [x, wdt, len] of [
		[-0.075, 0.05, 0.62],
		[-0.035, 0.06, 0.78],
		[0, 0.07, 0.86],
		[0.035, 0.06, 0.76],
		[0.075, 0.05, 0.6]
	] as const) {
		const lock = streamer(wdt, len, hairMat, -0.1);
		lock.position.set(x, 1.27, -0.2);
		root.add(lock);
		hair.push(lock);
	}
	for (const x of [-0.1, 0.1]) {
		const flap = streamer(0.2, 0.62, robe, -0.04);
		flap.position.set(x, 1.04, -0.22);
		root.add(flap);
		hair.push(flap);
	}

	// the parasol of heaven: red silk on a pole, gold rim and tassels
	root.add(part(mesh(new THREE.CylinderGeometry(0.016, 0.016, 1.3, 6), wood), 0, 1.17, -0.36));
	const shade = part(mesh(new THREE.ConeGeometry(0.64, 0.24, 24, 1, true), silk), 0, 1.72, -0.36);
	root.add(shade, part(mesh(new THREE.TorusGeometry(0.64, 0.012, 6, 40).rotateX(Math.PI / 2), gold), 0, 1.6, -0.36));
	for (let i = 0; i < 10; i++) {
		const a = (i / 10) * Math.PI * 2;
		root.add(part(mesh(new THREE.SphereGeometry(0.022, 8, 6), gold), Math.cos(a) * 0.64, 1.56, -0.36 + Math.sin(a) * 0.64));
	}
	root.add(part(mesh(new THREE.SphereGeometry(0.045, 10, 8), gold), 0, 1.86, -0.36));

	// two red sashes off the shoulders
	const sashes: THREE.Mesh[] = [];
	for (const x of [-0.17, 0.17]) {
		const m = streamer(0.07, 1.4, silk, 0.2);
		m.position.set(x, 1.1, -0.2);
		root.add(m);
		sashes.push(m);
	}
	return { root, wheels, streamers: [...sashes, ...hair] };
}

function softDot(): THREE.CanvasTexture {
	const c = document.createElement('canvas');
	c.width = c.height = 64;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
	grad.addColorStop(0, 'rgba(255,255,255,1)');
	grad.addColorStop(0.45, 'rgba(255,255,255,0.55)');
	grad.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 64, 64);
	return new THREE.CanvasTexture(c);
}

/** Smooth value noise in 0…1, plus three octaves of it: crags and snow patches without stripes. */
function noise2(seed: number) {
	const hash = (i: number, j: number) => {
		let h = (i * 374761393 + j * 668265263 + seed * 982451653) | 0;
		h = Math.imul(h ^ (h >>> 13), 1274126177);
		return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
	};
	const at = (x: number, y: number) => {
		const i = Math.floor(x);
		const j = Math.floor(y);
		const u = smoothstepJs(0, 1, x - i);
		const v = smoothstepJs(0, 1, y - j);
		const a = hash(i, j);
		const b = hash(i + 1, j);
		const c = hash(i, j + 1);
		const d = hash(i + 1, j + 1);
		return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
	};
	return (x: number, y: number) => at(x, y) * 0.5 + at(x * 2.1 + 5.2, y * 2.1 + 1.3) * 0.3 + at(x * 4.3 + 9.7, y * 4.3 + 3.1) * 0.2;
}

/** A seeded unit random, so the clouds and the burst are the same on every build. */
function seeded(seed: number) {
	let s = seed;
	return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const SKY_VERT = `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
/** Dawn over the mountains: deep blue overhead, pale haze at the horizon, a warm glow and a hard disc where the sun is. */
const SKY_FRAG = `
uniform vec3 uSun;
uniform vec3 uHaze;
varying vec3 vDir;
void main(){
	vec3 d = normalize(vDir);
	float h = d.y;
	vec3 zen = vec3(0.09, 0.17, 0.38);
	vec3 high = vec3(0.36, 0.5, 0.74);
	vec3 col = mix(uHaze, high, smoothstep(0.0, 0.22, h));
	col = mix(col, zen, smoothstep(0.22, 0.85, h));
	col = mix(col, uHaze * 0.92, smoothstep(0.0, -0.25, h));
	float sun = max(dot(d, uSun), 0.0);
	col += vec3(1.0, 0.72, 0.45) * (pow(sun, 6.0) * 0.28 + pow(sun, 48.0) * 0.5);
	col += vec3(1.0, 0.96, 0.86) * smoothstep(0.9985, 0.9993, sun);
	gl_FragColor = vec4(col, 1.0);
}`;

/**
 * A sea of cloud around the summit: stacked sheets of the stage's mist texture,
 * thinning where the ground rises through them, toward their edges, and near the lens.
 */
function cloudSea(g: Ground, lift: number, peak: [number, number], centre: THREE.Vector3, levels: number[]) {
	const group = new THREE.Group();
	const mats: THREE.MeshBasicMaterial[] = [];
	const SIZE = 16;
	const CELLS = 110;
	const tex = mistTexture();
	const puffs = noise2(71);
	const geo0 = new THREE.PlaneGeometry(SIZE, SIZE, CELLS, CELLS).rotateX(-Math.PI / 2);
	const pos = geo0.attributes.position;
	const ground = new Float32Array(pos.count);
	for (let i = 0; i < pos.count; i++) ground[i] = Math.max(0, g.at(peak[0] + pos.getX(i) / W, peak[1] + pos.getZ(i) / W)) * lift;
	levels.forEach((y, li) => {
		const t = tex.clone();
		t.needsUpdate = true;
		t.repeat.set(SIZE / 1.6, SIZE / 1.6);
		t.offset.set(li * 0.37, li * 0.61);
		const geo = geo0.clone();
		const col = new Float32Array(pos.count * 4);
		for (let i = 0; i < pos.count; i++) {
			const x = pos.getX(i);
			const z = pos.getZ(i);
			const r = Math.hypot(x, z);
			const a = smoothstepJs(0, 0.05, y - ground[i]) * (1 - smoothstepJs(SIZE * 0.3, SIZE * 0.5, r)) * smoothstepJs(0.5, 0.68, puffs(x * 0.9 + li * 3.3, z * 0.9 - li * 1.7));
			col.set([1, 1, 1, a], i * 4);
		}
		geo.setAttribute('color', new THREE.BufferAttribute(col, 4));
		const mat = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0.9 - li * 0.15, color: '#ffffff', vertexColors: true });
		mat.onBeforeCompile = (sh) => {
			sh.vertexShader = sh.vertexShader
				.replace('#include <common>', '#include <common>\nvarying float vMistDepth;')
				.replace('#include <project_vertex>', '#include <project_vertex>\nvMistDepth = -mvPosition.z;');
			sh.fragmentShader = sh.fragmentShader
				.replace('#include <common>', '#include <common>\nvarying float vMistDepth;')
				.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a = opacity * smoothstep(0.03, 0.3, diffuseColor.a / max(opacity, 1e-3));')
				.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= smoothstep(0.03, 0.4, vMistDepth);');
		};
		mat.customProgramCacheKey = () => 'descent-mist';
		const sheet = mesh(geo, mat);
		sheet.position.set(centre.x, y, centre.z);
		sheet.renderOrder = 2;
		group.add(sheet);
		mats.push(mat);
	});
	geo0.dispose();
	return {
		group,
		drift(t: number) {
			mats.forEach((m, i) => m.map!.offset.set(i * 0.37 + t * 0.006 * (i + 1), i * 0.61 + t * 0.003));
		},
		dispose() {
			tex.dispose();
			for (const m of mats) m.map?.dispose();
		}
	};
}

export type Descent = {
	group: THREE.Group;
	/** Pose everything and the camera for `k` (0…1 through the shot) at film time `t`; `secs` is the shot's length. */
	update(camera: THREE.PerspectiveCamera, k: number, t: number, secs: number): void;
	/** The ground under the crater disc (sheet x, y, radius), cut out of the map so the bowl shows. */
	hole: THREE.Vector3;
	dispose(): void;
};

/** The fall over the ground `g`, lifted by `lift`. */
export function buildDescent(g: Ground, lift: number): Descent {
	const group = new THREE.Group();
	const disposables: { dispose(): void }[] = [];

	// the crater: the true summit, then a sculpted rim and Heaven Lake on top of it
	let peak: [number, number] = PAEKTU;
	let best = -Infinity;
	for (let dy = -8; dy <= 8; dy += 0.5) {
		for (let dx = -8; dx <= 8; dx += 0.5) {
			const h = g.at(PAEKTU[0] + dx, PAEKTU[1] + dy);
			if (h > best) {
				best = h;
				peak = [PAEKTU[0] + dx, PAEKTU[1] + dy];
			}
		}
	}
	const crater = g.world(peak[0], peak[1], lift);
	const RIM = 1.7;
	const crag = noise2(31);
	const patch = noise2(57);
	const relief = (r: number, a: number) => {
		const cone = 520 * Math.exp(-((r / 3.4) ** 2));
		const rim = (300 + 90 * Math.sin(a * 7) + 60 * Math.sin(a * 13 + 1)) * Math.exp(-(((r - RIM) / 0.5) ** 2));
		const bowl = -760 * (1 - smoothstepJs(0.55, RIM + 0.1, r));
		const rough = (crag(Math.cos(a) * r * 1.5, Math.sin(a) * r * 1.5) - 0.5) * (40 + 120 * Math.exp(-(((r - RIM) / 1.1) ** 2)));
		return cone + rim + bowl + rough;
	};
	const R = 9;
	const hole = new THREE.Vector3(peak[0], peak[1], R * 0.6);
	{
		const geo = new THREE.RingGeometry(0.0001, R * W, 220, 100).rotateX(-Math.PI / 2);
		const p = geo.attributes.position;
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i) / W;
			const z = p.getZ(i) / W;
			const r = Math.hypot(x, z);
			const fade = 1 - smoothstepJs(R * 0.62, R, r);
			const y = (Math.max(0, g.at(peak[0] + x, peak[1] + z)) + relief(r, Math.atan2(z, x)) * METRE * fade) * lift;
			p.setY(i, y - crater.y + 0.0015);
		}
		geo.computeVertexNormals();
		// snow settles where the ground is flat enough to hold it; the steep inner wall and the crags stay dark rock
		const nrm = geo.attributes.normal;
		const colors = new Float32Array(p.count * 4);
		const rock = new THREE.Color('#3f3a3d');
		const scree = new THREE.Color('#7d7069');
		const snowC = new THREE.Color('#f2f4f8');
		const c = new THREE.Color();
		for (let i = 0; i < p.count; i++) {
			const x = p.getX(i) / W;
			const z = p.getZ(i) / W;
			const r = Math.hypot(x, z);
			const flat = smoothstepJs(0.42, 0.78, nrm.getY(i));
			const drift = patch(x * 3.1, z * 3.1);
			const snow = Math.min(1, flat * (0.8 + 0.5 * drift) * (r < RIM ? 0.75 : 1));
			c.copy(rock).lerp(scree, patch(x * 7.3 + 4, z * 7.3)).lerp(snowC, snow);
			c.toArray(colors, i * 4);
			colors[i * 4 + 3] = 1 - smoothstepJs(hole.z + 0.2, R, r);
		}
		geo.setAttribute('color', new THREE.BufferAttribute(colors, 4));
		const mat = new THREE.MeshStandardMaterial({
			vertexColors: true,
			transparent: true,
			roughness: 0.92,
			polygonOffset: true,
			polygonOffsetFactor: -2,
			polygonOffsetUnits: -2
		});
		const bowl = mesh(geo, mat);
		bowl.position.copy(crater);
		group.add(bowl);
		disposables.push(geo, mat);
		const lakeY = (Math.max(0, g.at(peak[0], peak[1])) + relief(1.05, 0) * METRE) * lift - crater.y + 0.003;
		const lake = mesh(new THREE.CircleGeometry(1.25 * W, 64).rotateX(-Math.PI / 2), surface('#163a5a', { rough: 0.08, metal: 0.3 }));
		lake.position.set(crater.x, crater.y + lakeY, crater.z);
		group.add(lake);
		const ice = mesh(new THREE.RingGeometry(1.0 * W, 1.27 * W, 64).rotateX(-Math.PI / 2), surface('#dfe9f2', { rough: 0.6 }));
		ice.position.set(crater.x, crater.y + lakeY + 0.0004, crater.z);
		group.add(ice);
	}
	// the fall is measured from the top of the south rim, where it ends
	const rimY = (Math.max(0, g.at(peak[0], peak[1] + RIM)) + relief(RIM, Math.PI / 2) * METRE) * lift;
	const base = new THREE.Vector3(crater.x, rimY, crater.z);

	// sky dome
	const sunDir = new THREE.Vector3(-0.8, 0.3, 0.45).normalize();
	const skyMat = new THREE.ShaderMaterial({
		vertexShader: SKY_VERT,
		fragmentShader: SKY_FRAG,
		side: THREE.BackSide,
		depthWrite: false,
		uniforms: { uSun: { value: sunDir }, uHaze: { value: new THREE.Color(DAWN_HAZE) } }
	});
	const sky = mesh(new THREE.SphereGeometry(30, 48, 24), skyMat);
	sky.renderOrder = -1;
	group.add(sky);
	disposables.push(skyMat);

	const sun = new THREE.DirectionalLight('#ffd9b0', 3);
	sun.position.copy(sunDir).multiplyScalar(20);
	group.add(sun, new THREE.HemisphereLight('#bccbe8', '#5d5056', 1.2));

	// the palace isle the chariot leaves from
	const start = fallAt(0).pos;
	const isle = new THREE.Group();
	isle.add(part(mesh(new THREE.ConeGeometry(1, 1.6, 12).rotateX(Math.PI), surface('#6d5a4e', { rough: 1 })), 0, -0.8, 0));
	isle.add(part(mesh(new THREE.CylinderGeometry(1.02, 1.0, 0.16, 24), surface('#d9d2c4', { rough: 0.7 })), 0, 0.02, 0));
	const pillar = surface('#a82c22', { rough: 0.45 });
	const tile = surface('#2c6e68', { rough: 0.4, metal: 0.1 });
	const stone = surface('#ece5d8', { rough: 0.75 });
	const finial = surface('#e8c15a', { metal: 0.9, rough: 0.3 });
	const hall = (x: number, z: number, s: number) => {
		const h = new THREE.Group();
		h.add(part(mesh(new THREE.BoxGeometry(0.9, 0.12, 0.6), stone), 0, 0.06, 0));
		for (const px of [-0.3, -0.1, 0.1, 0.3]) for (const pz of [-0.18, 0.18]) h.add(part(mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), pillar), px, 0.29, pz));
		h.add(part(mesh(new THREE.BoxGeometry(0.66, 0.3, 0.36), surface('#7a2018', { rough: 0.6 })), 0, 0.28, 0));
		const roof = mesh(new THREE.ConeGeometry(0.62, 0.3, 4).rotateY(Math.PI / 4).scale(1.25, 1, 0.82), tile);
		roof.position.y = 0.6;
		const upper = mesh(new THREE.ConeGeometry(0.36, 0.24, 4).rotateY(Math.PI / 4).scale(1.25, 1, 0.82), tile);
		upper.position.y = 0.86;
		h.add(roof, upper, part(mesh(new THREE.SphereGeometry(0.04, 8, 6), finial), 0, 1.0, 0));
		h.position.set(x, 0.1, z);
		h.scale.setScalar(s);
		return h;
	};
	isle.add(hall(0, -0.2, 1), hall(-0.62, 0.2, 0.62), hall(0.62, 0.22, 0.62));
	isle.scale.setScalar(0.42);
	isle.position.set(base.x + start[0] + 0.55, base.y + start[1] - 0.12, base.z + start[2] + 0.45);
	group.add(isle);

	// decks of soft cumulus along the fall, warm on top where the low sun reaches
	const textures = [cloudTexture(11), cloudTexture(29), cloudTexture(47), cloudTexture(83)];
	disposables.push(...textures);
	const rand = seeded(7);
	CLOUD_DECKS.forEach((alt, deck) => {
		let s = 0;
		while (s < 1 && fallAt(s).pos[1] > alt) s += 0.005;
		const at = fallAt(s).pos;
		const n = deck === 0 ? 110 : 90;
		for (let i = 0; i < n; i++) {
			const warm = rand();
			const mat = new THREE.SpriteMaterial({
				map: textures[i % textures.length],
				transparent: true,
				depthWrite: false,
				fog: false,
				color: new THREE.Color('#fbe6d6').lerp(new THREE.Color('#e4e8f2'), warm),
				opacity: 0.7 + rand() * 0.3
			});
			const sp = new THREE.Sprite(mat);
			const ang = rand() * Math.PI * 2;
			const r = Math.sqrt(rand()) * (3.2 - deck * 0.8);
			const size = (1 + rand() * 1.6) * (1 - deck * 0.22);
			sp.position.set(base.x + at[0] + Math.cos(ang) * r, base.y + alt + (rand() - 0.5) * 0.4, base.z + at[2] + Math.sin(ang) * r);
			sp.scale.set(size * 2, size, 1);
			group.add(sp);
			disposables.push(mat);
		}
	});

	// the sea of mist below the summit, out of which the mountain stands
	const sea = cloudSea(g, lift, peak, crater, [0.5, 0.6, 0.7].map((f) => crater.y * f));
	group.add(sea.group);
	disposables.push(sea);

	// the chariot and its faint five-colour vapour
	const car = chariot();
	group.add(car.root);
	const TRAIL = 420;
	const trailPos = new Float32Array(TRAIL * 3);
	const trailCol = new Float32Array(TRAIL * 3);
	const trailGeo = new THREE.BufferGeometry();
	trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
	trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
	const dot = softDot();
	const trailMat = new THREE.PointsMaterial({ map: dot, size: 0.05, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, sizeAttenuation: true });
	const trail = new THREE.Points(trailGeo, trailMat);
	trail.frustumCulled = false;
	group.add(trail);
	const trailSeed = Array.from({ length: TRAIL }, (_, i) => {
		const r = seeded(100 + i);
		return [r() - 0.5, r() - 0.5, r() - 0.5, r()];
	});
	const white = new THREE.Color('#ffffff');
	const palette = OBANG.map((c) => new THREE.Color(c).lerp(white, 0.45));

	// the hit: a shockwave over the lake and a burst of snow and rock
	const ringMat = new THREE.MeshBasicMaterial({ color: '#f2f6ff', transparent: true, depthWrite: false, side: THREE.DoubleSide });
	const ring = mesh(new THREE.RingGeometry(0.86, 1, 64).rotateX(-Math.PI / 2), ringMat);
	group.add(ring);
	const BURST = 420;
	const burstPos = new Float32Array(BURST * 3);
	const burstGeo = new THREE.BufferGeometry();
	burstGeo.setAttribute('position', new THREE.BufferAttribute(burstPos, 3));
	const burstMat = new THREE.PointsMaterial({ map: dot, size: 0.007, color: '#f4f7ff', transparent: true, depthWrite: false });
	const burst = new THREE.Points(burstGeo, burstMat);
	burst.frustumCulled = false;
	group.add(burst);
	const burstV = Array.from({ length: BURST }, (_, i) => {
		const r = seeded(900 + i);
		const a = r() * Math.PI * 2;
		const up = 0.25 + r() * 0.9;
		const sp = 0.4 + r() * 0.9;
		return [Math.cos(a) * sp, up * sp * 1.2, Math.sin(a) * sp];
	});
	disposables.push(trailGeo, trailMat, dot, burstGeo, burstMat, ringMat);

	const pos = new THREE.Vector3();
	const dir = new THREE.Vector3();
	const look = new THREE.Vector3();
	const up = new THREE.Vector3(0, 1, 0);
	const hit = new THREE.Vector3();
	const tmp = new THREE.Vector3();

	return {
		group,
		hole,
		update(camera, k, t, secs) {
			const s = fallS(k);
			const f = fallAt(s);
			pos.set(base.x + f.pos[0], base.y + f.pos[1], base.z + f.pos[2]);
			dir.set(f.dir[0], f.dir[1], f.dir[2]);
			const end = fallAt(1).pos;
			hit.set(base.x + end[0], base.y + end[1], base.z + end[2]);
			const alt = Math.max(0, f.pos[1]);
			// the chariot stays the same size on screen while the world rushes up at it
			const size = 0.014 + 0.05 * Math.min(1, alt / 9);
			const after = Math.max(0, k - IMPACT);
			car.root.scale.setScalar(size);
			car.root.position.copy(pos);
			if (after > 0) {
				car.root.position.copy(hit);
				car.root.rotation.set(0.9 + Math.min(1, after * 30) * 0.6, 2.4, 0.5);
			} else {
				look.copy(pos).add(dir);
				car.root.lookAt(look);
				car.root.rotateZ(Math.sin(t * 2.3) * 0.05 + Math.sin(k * 9) * 0.1);
			}
			for (const w of car.wheels) w.rotation.x = -t * 14;
			for (const [n, strip] of car.streamers.entries()) {
				const rest = strip.userData.base as Float32Array;
				const arr = strip.geometry.attributes.position.array as Float32Array;
				for (let i = 0; i < arr.length; i += 3) {
					const back = -rest[i + 2];
					arr[i] = rest[i] + Math.sin(t * 9 + back * 6 + n) * 0.05 * back;
					arr[i + 1] = rest[i + 1] + Math.sin(t * 7 + back * 4 + n * 2) * 0.08 * back + back * strip.userData.rise;
					arr[i + 2] = rest[i + 2];
				}
				strip.geometry.attributes.position.needsUpdate = true;
				strip.geometry.computeVertexNormals();
			}

			// five-colour vapour, laid along the path already flown
			for (let i = 0; i < TRAIL; i++) {
				const [jx, jy, jz, life] = trailSeed[i];
				const born = Math.max(0, Math.min(k, IMPACT) - life * 0.22);
				const age = Math.min(k, IMPACT) - born;
				const at = fallAt(fallS(born));
				const spread = 0.02 + age * 2.2 * (0.014 + 0.05 * Math.min(1, Math.max(0, at.pos[1]) / 9));
				trailPos[i * 3] = base.x + at.pos[0] + jx * spread * 6;
				trailPos[i * 3 + 1] = base.y + at.pos[1] + jy * spread * 6 + 0.012;
				trailPos[i * 3 + 2] = base.z + at.pos[2] + jz * spread * 6;
				const c = palette[i % 5];
				const fade = after > 0 ? Math.max(0, 1 - after * 12) : Math.max(0, 1 - age * 4);
				trailCol[i * 3] = c.r * fade;
				trailCol[i * 3 + 1] = c.g * fade;
				trailCol[i * 3 + 2] = c.b * fade;
			}
			trailGeo.attributes.position.needsUpdate = true;
			trailGeo.attributes.color.needsUpdate = true;
			trailMat.size = 1.4 * size;

			sea.drift(t);

			const tau = after * secs;
			ring.visible = after > 0;
			ring.position.copy(hit);
			ring.position.y += 0.002;
			ring.scale.setScalar(0.004 + 0.32 * Math.sqrt(tau / 1.6));
			ringMat.opacity = Math.max(0, 0.8 - tau / 1.6);
			burst.visible = after > 0;
			for (let i = 0; i < BURST; i++) {
				const v = burstV[i];
				burstPos[i * 3] = hit.x + v[0] * tau * 0.05;
				burstPos[i * 3 + 1] = hit.y + v[1] * tau * 0.05 - 0.02 * tau * tau;
				burstPos[i * 3 + 2] = hit.z + v[2] * tau * 0.05;
			}
			burstGeo.attributes.position.needsUpdate = true;
			burstMat.opacity = Math.max(0, 1 - tau / 2.2);

			// the camera rides behind and above, lagging; after the hit it is thrown and rolls
			const back = 3.4 * size;
			const sway = Math.sin(t * 1.3) * 0.15 + Math.sin(t * 3.1) * 0.04;
			if (after <= 0) {
				tmp.copy(dir).multiplyScalar(-back);
				camera.position.copy(pos).add(tmp);
				camera.position.y += back * 0.55;
				camera.position.x += sway * back;
				look.copy(pos).addScaledVector(dir, back * 2.2);
				camera.up.copy(up);
				camera.lookAt(look);
				camera.fov = 46 + 16 * smoothstepJs(0.45, IMPACT, k);
			} else {
				const thrown = Math.min(1, tau / 1.2);
				camera.position.set(hit.x - 0.02 - 0.05 * thrown, hit.y + 0.03 + 0.02 * Math.sin(thrown * 3), hit.z + 0.08 + 0.06 * thrown);
				look.set(hit.x, hit.y + 0.15 * thrown * thrown, hit.z - 0.05);
				camera.up.set(Math.sin(thrown * 1.3), Math.cos(thrown * 1.3), 0);
				camera.lookAt(look);
				camera.fov = 66 - 10 * thrown;
			}
			camera.near = Math.max(0.0008, back * 0.06);
			camera.far = 45;
			camera.updateProjectionMatrix();
			sky.position.copy(camera.position);
		},
		dispose() {
			group.traverse((o) => {
				const m = o as THREE.Mesh;
				if (m.geometry) m.geometry.dispose();
				const mat = m.material as THREE.Material | THREE.Material[] | undefined;
				if (Array.isArray(mat)) for (const x of mat) x.dispose();
				else mat?.dispose();
			});
			for (const d of disposables) d.dispose();
		}
	};
}

function smoothstepJs(a: number, b: number, x: number): number {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
}
