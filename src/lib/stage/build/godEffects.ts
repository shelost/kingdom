import * as THREE from 'three';

/**
 * What some gods carry around them, as live effects on the figure itself, so the
 * hall of dress and the 3D cosmos show the same thing: the Three Divine Warriors each
 * in their element (Byurak's lightning, Uré's thunder, Hwaduk's fire), Hwanung's three
 * ministers in theirs (Pungbek's wind, Usa's rain, Unsa's clouds), Pung-Woo's storm,
 * Haemosu's sun, the two stars' glitter, the water gods' spray, the three mountain
 * goddesses' leaves, water and heat, Yumla's smoke, and a little light about Hannim.
 *
 * Everything is sprites and lines, added after the figure is measured, so a stand or a
 * scale fitted to the figure ignores them. They cast no shadow and take no clicks. Each
 * one moves itself whenever a frame is drawn (`onBeforeRender`); a canvas that draws on
 * demand has to keep asking for frames while they are on screen (`hasGodEffects`).
 */

type Effect = (fig: Fig) => THREE.Object3D[];
/** The figure's size: its height, its half width, and the middle of its feet. */
type Fig = { h: number; w: number; x: number; z: number };

const still = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const now = () => (still() ? 0 : performance.now() / 1000);

/* —————————————— textures (made once, shared) —————————————— */

const cache = new Map<string, THREE.Texture>();
function canvasTexture(key: string, size: number, draw: (g: CanvasRenderingContext2D, s: number) => void): THREE.Texture {
	const hit = cache.get(key);
	if (hit) return hit;
	const c = document.createElement('canvas');
	c.width = c.height = size;
	draw(c.getContext('2d')!, size);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	cache.set(key, t);
	return t;
}

/** A soft round of light. */
const glowTex = () =>
	canvasTexture('glow', 128, (g, s) => {
		const r = s / 2;
		const grad = g.createRadialGradient(r, r, 0, r, r, r);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(0.25, 'rgba(255,255,255,0.55)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
	});

/** A tongue of flame, white at the root, round below and pointed above. */
const flameTex = () =>
	canvasTexture('flame', 128, (g, s) => {
		const grad = g.createRadialGradient(s / 2, s * 0.72, 0, s / 2, s * 0.62, s * 0.5);
		grad.addColorStop(0, 'rgba(255,250,220,1)');
		grad.addColorStop(0.25, 'rgba(255,214,90,0.95)');
		grad.addColorStop(0.55, 'rgba(255,120,20,0.7)');
		grad.addColorStop(1, 'rgba(200,30,0,0)');
		g.fillStyle = grad;
		g.beginPath();
		g.moveTo(s / 2, 0);
		g.bezierCurveTo(s * 0.62, s * 0.3, s * 0.9, s * 0.5, s * 0.82, s * 0.78);
		g.bezierCurveTo(s * 0.74, s * 0.98, s * 0.26, s * 0.98, s * 0.18, s * 0.78);
		g.bezierCurveTo(s * 0.1, s * 0.5, s * 0.38, s * 0.3, s / 2, 0);
		g.fill();
	});

/** A puff of cloud: a few soft rounds run together. */
const cloudTex = () =>
	canvasTexture('cloud', 128, (g, s) => {
		const blobs: [number, number, number][] = [
			[0.32, 0.58, 0.24],
			[0.5, 0.45, 0.3],
			[0.7, 0.58, 0.22],
			[0.5, 0.64, 0.26]
		];
		for (const [x, y, r] of blobs) {
			const grad = g.createRadialGradient(x * s, y * s, 0, x * s, y * s, r * s);
			grad.addColorStop(0, 'rgba(255,255,255,0.9)');
			grad.addColorStop(0.6, 'rgba(255,255,255,0.5)');
			grad.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = grad;
			g.fillRect(0, 0, s, s);
		}
	});

/** A four-pointed star of light. */
const starTex = () =>
	canvasTexture('star', 64, (g, s) => {
		const r = s / 2;
		const grad = g.createRadialGradient(r, r, 0, r, r, r * 0.45);
		grad.addColorStop(0, 'rgba(255,255,255,1)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
		g.fillStyle = 'rgba(255,255,255,0.95)';
		for (const turn of [0, Math.PI / 2]) {
			g.save();
			g.translate(r, r);
			g.rotate(turn);
			g.beginPath();
			g.moveTo(-r, 0);
			g.quadraticCurveTo(0, -r * 0.06, r, 0);
			g.quadraticCurveTo(0, r * 0.06, -r, 0);
			g.fill();
			g.restore();
		}
	});

/** Rays round a disc, for a sun behind the head. */
const raysTex = () =>
	canvasTexture('rays', 256, (g, s) => {
		const r = s / 2;
		g.translate(r, r);
		for (let i = 0; i < 24; i++) {
			g.rotate((Math.PI * 2) / 24);
			const grad = g.createLinearGradient(0, 0, r, 0);
			grad.addColorStop(0, 'rgba(255,255,255,0.9)');
			grad.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = grad;
			g.beginPath();
			g.moveTo(r * 0.2, -r * 0.025);
			g.lineTo(r * (i % 2 ? 0.8 : 1), 0);
			g.lineTo(r * 0.2, r * 0.025);
			g.fill();
		}
	});

/** A thin bright ring, for the boom of thunder going out. */
const ringTex = () =>
	canvasTexture('ring', 128, (g, s) => {
		const r = s / 2;
		const grad = g.createRadialGradient(r, r, r * 0.62, r, r, r);
		grad.addColorStop(0, 'rgba(255,255,255,0)');
		grad.addColorStop(0.55, 'rgba(255,255,255,0.95)');
		grad.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
	});

/** A leaf, pointed at both ends, with its middle vein. */
const leafTex = () =>
	canvasTexture('leaf', 64, (g, s) => {
		g.fillStyle = 'rgba(255,255,255,1)';
		g.beginPath();
		g.moveTo(s * 0.5, s * 0.06);
		g.quadraticCurveTo(s * 0.92, s * 0.5, s * 0.5, s * 0.94);
		g.quadraticCurveTo(s * 0.08, s * 0.5, s * 0.5, s * 0.06);
		g.fill();
		g.strokeStyle = 'rgba(0,0,0,0.35)';
		g.lineWidth = s * 0.03;
		g.beginPath();
		g.moveTo(s * 0.5, s * 0.1);
		g.lineTo(s * 0.5, s * 0.9);
		g.stroke();
	});

/* —————————————— pieces —————————————— */

function sprite(map: THREE.Texture, color: string, opacity: number, additive = true): THREE.Sprite {
	const s = new THREE.Sprite(
		new THREE.SpriteMaterial({
			map,
			color,
			transparent: true,
			opacity,
			depthWrite: false,
			toneMapped: false,
			blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
		})
	);
	s.renderOrder = 8;
	s.raycast = () => {};
	return s;
}

/** Runs `tick` with the clock in seconds every time the object is drawn. */
function moving<T extends THREE.Object3D>(o: T, tick: (t: number, o: T) => void): T {
	o.onBeforeRender = () => tick(now(), o);
	tick(0, o);
	return o;
}

const hash = (i: number) => {
	const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return x - Math.floor(x);
};

/** A soft light round the whole figure, breathing slowly. */
function aura(f: Fig, color: string, opacity: number, size = 1.15, y = 0.52): THREE.Sprite {
	return moving(sprite(glowTex(), color, opacity), (t, s) => {
		const k = 1 + Math.sin(t * 1.7) * 0.06;
		s.position.set(f.x, f.h * y, f.z);
		s.scale.set(f.h * size * k, f.h * size * 1.2 * k, 1);
	});
}

/** A jagged bolt from `a` to `b` that jumps to a new path a few times a second and flickers. */
function bolt(color: string, a: () => THREE.Vector3, b: () => THREE.Vector3, jag: number, seed: number): THREE.Line {
	const n = 9;
	const pos = new Float32Array(n * 3);
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const mat = new THREE.LineBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending });
	const line = new THREE.Line(geo, mat);
	line.renderOrder = 9;
	line.frustumCulled = false;
	line.raycast = () => {};
	let shown = -1;
	return moving(line, (t) => {
		const step = Math.floor(t * 7 + seed * 3.1);
		mat.opacity = 0.35 + 0.65 * Math.abs(Math.sin(t * 23 + seed));
		if (step === shown) return;
		shown = step;
		const p = a();
		const q = b();
		for (let i = 0; i < n; i++) {
			const u = i / (n - 1);
			const off = i === 0 || i === n - 1 ? 0 : jag;
			pos[i * 3] = p.x + (q.x - p.x) * u + (hash(step * 13 + i + seed) - 0.5) * off;
			pos[i * 3 + 1] = p.y + (q.y - p.y) * u + (hash(step * 17 + i + seed) - 0.5) * off * 0.4;
			pos[i * 3 + 2] = p.z + (q.z - p.z) * u + (hash(step * 19 + i + seed) - 0.5) * off;
		}
		geo.attributes.position.needsUpdate = true;
		geo.computeBoundingSphere();
	});
}

/** Small lights that climb from below the figure and fade, over and over. */
function rising(f: Fig, tex: THREE.Texture, color: string, count: number, opts: { r: number; size: number; rise: number; speed: number; opacity: number; additive?: boolean }) {
	return Array.from({ length: count }, (_, i) =>
		moving(sprite(tex, color, opts.opacity, opts.additive ?? true), (t, s) => {
			const u = (t * opts.speed + hash(i)) % 1;
			const a = hash(i + 40) * Math.PI * 2 + t * 0.4;
			const r = f.h * opts.r * (0.4 + hash(i + 80) * 0.6);
			s.position.set(f.x + Math.cos(a) * r, f.h * (0.05 + u * opts.rise), f.z + Math.sin(a) * r);
			const k = f.h * opts.size * (1 - u * 0.5);
			s.scale.set(k, k, 1);
			s.material.opacity = opts.opacity * Math.sin(u * Math.PI);
		})
	);
}

/** Things circling the figure at a height: a ring that turns. */
function orbit(f: Fig, tex: THREE.Texture, color: string, count: number, opts: { y: number; r: number; size: number; speed: number; opacity: number; wobble?: number; additive?: boolean; flat?: number }) {
	return Array.from({ length: count }, (_, i) =>
		moving(sprite(tex, color, opts.opacity, opts.additive ?? true), (t, s) => {
			const a = (i / count) * Math.PI * 2 + t * opts.speed;
			const wob = opts.wobble ?? 0;
			s.position.set(f.x + Math.cos(a) * f.h * opts.r, f.h * (opts.y + Math.sin(t * 1.3 + i) * wob), f.z + Math.sin(a) * f.h * opts.r);
			const k = f.h * opts.size * (0.85 + 0.15 * Math.sin(t * 2 + i * 1.7));
			s.scale.set(k, k * (opts.flat ?? 1), 1);
		})
	);
}

/* —————————————— the gods —————————————— */

/** Hwaduk: fire that will not stop where it is told. A ring of flame at his feet, fire in both hands, embers going up. */
const fire: Effect = (f) => {
	const tex = flameTex();
	const ring = Array.from({ length: 10 }, (_, i) =>
		moving(sprite(tex, '#ffffff', 0.95), (t, s) => {
			const a = (i / 10) * Math.PI * 2 + t * 0.35;
			const flick = 0.75 + 0.25 * Math.sin(t * 11 + i * 2.3) + 0.12 * Math.sin(t * 17.3 + i);
			s.position.set(f.x + Math.cos(a) * f.h * 0.27, f.h * 0.1 * flick, f.z + Math.sin(a) * f.h * 0.27);
			s.scale.set(f.h * 0.15, f.h * 0.3 * flick, 1);
		})
	);
	const hands = [-1, 1].map((side, i) =>
		moving(sprite(tex, '#ffffff', 1), (t, s) => {
			const flick = 0.8 + 0.2 * Math.sin(t * 13 + i * 4) + 0.1 * Math.sin(t * 21 + i);
			s.position.set(f.x + side * f.w * 0.95, f.h * 0.5 + f.h * 0.08 * flick, f.z + f.h * 0.06);
			s.scale.set(f.h * 0.12, f.h * 0.22 * flick, 1);
		})
	);
	return [aura(f, '#ff6a10', 0.55), ...ring, ...hands, ...rising(f, glowTex(), '#ffb040', 14, { r: 0.32, size: 0.035, rise: 1.15, speed: 0.45, opacity: 0.9 })];
};

/**
 * Byurak, the lightning: gold-white bolts out of the sky into her hand, down her bolt to
 * the ground, and crawling over her; a flash at the hand, sparks round her feet.
 */
const lightning: Effect = (f) => {
	const v = (x: number, y: number, z: number) => () => new THREE.Vector3(f.x + x * f.h, y * f.h, f.z + z * f.h);
	const hand = v(-0.22, 0.52, 0.08);
	const bolts = [
		bolt('#ffe27a', v(-0.3, 1.6, 0.05), hand, f.h * 0.22, 5),
		bolt('#fff6cf', v(-0.12, 1.55, 0.14), hand, f.h * 0.18, 6),
		bolt('#ffd23a', hand, v(-0.38, 0.02, 0.18), f.h * 0.14, 7),
		bolt('#fff2b8', v(0.05, 1.08, 0.02), v(0.3, 0.04, 0.1), f.h * 0.2, 8)
	];
	const flash = moving(sprite(glowTex(), '#ffe27a', 0.85), (t, s) => {
		const k = f.h * (0.26 + 0.16 * Math.abs(Math.sin(t * 9)));
		s.position.set(f.x - f.h * 0.22, f.h * 0.52, f.z + f.h * 0.08);
		s.scale.set(k, k, 1);
	});
	return [aura(f, '#ffc400', 0.5, 1.2), flash, ...bolts, ...orbit(f, starTex(), '#fff0b0', 6, { y: 0.06, r: 0.3, size: 0.07, speed: 2.2, opacity: 0.9, wobble: 0.03 })];
};

/**
 * Uré, the thunder: a dark cloud over his head lit from inside, and the boom going out
 * from him in blue rings, a beat after each flash, the way thunder follows lightning.
 */
const thunder: Effect = (f) => {
	const cloud = cloudTex();
	const cap = [-0.16, 0.14, 0].map((dx, i) =>
		moving(sprite(cloud, '#4a5468', 0.95, false), (t, s) => {
			s.position.set(f.x + dx * f.h + Math.sin(t * 0.4 + i) * f.h * 0.03, f.h * (1.24 + (i === 2 ? 0.08 : 0)), f.z - f.h * 0.02 * i);
			s.scale.set(f.h * (i === 2 ? 0.7 : 0.55), f.h * 0.3, 1);
		})
	);
	/** The cloud's light: dark, then a sharp flash, every couple of seconds. */
	const flashAt = (t: number) => {
		const u = (t / 2.2) % 1;
		return u < 0.06 ? 1 - u / 0.06 : u > 0.12 && u < 0.16 ? 0.6 : 0;
	};
	const glow = moving(sprite(glowTex(), '#bfe0ff', 0), (t, s) => {
		s.position.set(f.x, f.h * 1.26, f.z + f.h * 0.05);
		s.scale.set(f.h * 0.9, f.h * 0.6, 1);
		s.material.opacity = 0.95 * flashAt(t);
	});
	const strike = bolt('#d8ecff', () => new THREE.Vector3(f.x + f.h * 0.08, f.h * 1.18, f.z + f.h * 0.06), () => new THREE.Vector3(f.x + f.h * 0.3, f.h * 0.6, f.z + f.h * 0.1), f.h * 0.12, 9);
	const shown = strike.onBeforeRender;
	strike.onBeforeRender = (...a) => {
		shown(...a);
		(strike.material as THREE.LineBasicMaterial).opacity = flashAt(now());
	};
	/** The boom: rings going out from the chest, each a little after the flash. */
	const rings = [0, 1, 2].map((i) =>
		moving(sprite(ringTex(), '#7fb4ff', 0.8), (t, s) => {
			const u = ((t - 0.25) / 2.2 + i * 0.12) % 1;
			const live = u >= 0 && u < 0.55;
			const k = f.h * (0.2 + (live ? u / 0.55 : 0) * 1.5);
			s.position.set(f.x, f.h * 0.62, f.z + f.h * 0.04);
			s.scale.set(k, k, 1);
			s.material.opacity = live ? 0.75 * (1 - u / 0.55) : 0;
		})
	);
	return [aura(f, '#3f7cff', 0.4, 1.2), ...cap, glow, strike, ...rings];
};

/** Pung-Woo: the weather the beasts cannot stand in. Clouds round him, wind circling, rain from a cloud over his head. */
const storm: Effect = (f) => {
	const cloud = cloudTex();
	const ring = orbit(f, cloud, '#eef3f7', 5, { y: 0.62, r: 0.36, size: 0.42, speed: 0.6, opacity: 0.85, wobble: 0.05, additive: false, flat: 0.6 });
	const low = orbit(f, cloud, '#dfe7ee', 4, { y: 0.12, r: 0.3, size: 0.36, speed: -0.45, opacity: 0.75, wobble: 0.03, additive: false, flat: 0.55 });
	const cap = moving(sprite(cloud, '#c9d3de', 0.95, false), (t, s) => {
		s.position.set(f.x + Math.sin(t * 0.5) * f.h * 0.04, f.h * 1.28, f.z);
		s.scale.set(f.h * 0.78, f.h * 0.38, 1);
	});

	return [...low, ...ring, cap, rainFall(f, 1.2, 0.6), ...[0.3, 0.7, 1.0].map((y, j) => windRing(f, y, j))];
};

/** Haemosu: the sun behind his head, its rays turning. */
const sun: Effect = (f) => {
	const disc = moving(sprite(glowTex(), '#ffd25a', 0.85), (t, s) => {
		s.position.set(f.x, f.h * 0.93, f.z - f.h * 0.06);
		const k = f.h * (0.5 + 0.03 * Math.sin(t * 1.4));
		s.scale.set(k, k, 1);
	});
	const rays = moving(sprite(raysTex(), '#ffe08a', 0.7), (t, s) => {
		s.position.set(f.x, f.h * 0.93, f.z - f.h * 0.07);
		s.scale.set(f.h * 0.95, f.h * 0.95, 1);
		s.material.rotation = t * 0.12;
	});
	return [aura(f, '#ffcc55', 0.35, 1.2), rays, disc];
};

/** Sobyul and Daebyul, the small star and the great: glitter turning round them. */
const stars =
	(color: string): Effect =>
	(f) => {
		const twinkle = Array.from({ length: 12 }, (_, i) =>
			moving(sprite(starTex(), color, 1), (t, s) => {
				const a = hash(i) * Math.PI * 2 + t * 0.3 * (i % 2 ? 1 : -1);
				const r = f.h * (0.26 + hash(i + 3) * 0.2);
				s.position.set(f.x + Math.cos(a) * r, f.h * (0.15 + hash(i + 9) * 1.0), f.z + Math.sin(a) * r);
				const k = f.h * 0.1 * Math.max(0, Math.sin(t * (1.5 + hash(i + 5) * 2) + i * 2));
				s.scale.set(k, k, 1);
			})
		);
		return [aura(f, color, 0.35, 1.1), ...twinkle];
	};

/** The water gods: spray turning round them, and a mist about the feet. */
const water =
	(color: string, y: number): Effect =>
	(f) => [
		aura(f, color, 0.3, 1.1, y + 0.1),
		...orbit(f, glowTex(), color, 14, { y, r: 0.32, size: 0.09, speed: 1.6, opacity: 0.8, wobble: 0.05 }),
		...orbit(f, cloudTex(), '#e6f4fa', 5, { y: y - 0.06, r: 0.24, size: 0.3, speed: -0.5, opacity: 0.45, additive: false, flat: 0.45 })
	];

/** Yumla, king of the dead: dark smoke going up from his feet, and embers in it. */
const smoke: Effect = (f) => [
	...rising(f, cloudTex(), '#2a2228', 10, { r: 0.28, size: 0.4, rise: 1.0, speed: 0.18, opacity: 0.55, additive: false }),
	...rising(f, glowTex(), '#ff3b1a', 10, { r: 0.3, size: 0.03, rise: 1.1, speed: 0.3, opacity: 0.9 })
];

/** A loose ring of wind turning round the figure at a height. */
function windRing(f: Fig, y: number, j: number, opacity = 0.55, color = '#ffffff'): THREE.Line {
	const n = 40;
	const p = new Float32Array(n * 3);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(p, 3));
	const line = new THREE.Line(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false }));
	line.renderOrder = 9;
	line.frustumCulled = false;
	line.raycast = () => {};
	return moving(line, (t) => {
		const r = f.h * (0.3 + j * 0.06);
		const start = t * (1.4 + j * 0.5) * (j % 2 ? -1 : 1);
		for (let i = 0; i < n; i++) {
			const a = start + (i / n) * Math.PI * 1.3;
			p.set([f.x + Math.cos(a) * r, f.h * y + (i / n) * f.h * 0.08, f.z + Math.sin(a) * r], i * 3);
		}
		g.attributes.position.needsUpdate = true;
	});
}

/** Rain falling from a height to the ground under it. */
function rainFall(f: Fig, from: number, spread: number, color = '#b8d8f0', drops = 36): THREE.LineSegments {
	const pos = new Float32Array(drops * 6);
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	const rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.75, depthWrite: false, toneMapped: false }));
	rain.renderOrder = 9;
	rain.frustumCulled = false;
	rain.raycast = () => {};
	return moving(rain, (t) => {
		for (let i = 0; i < drops; i++) {
			const u = (t * 1.6 + hash(i)) % 1;
			const x = f.x + (hash(i + 7) - 0.5) * f.h * spread;
			const z = f.z + (hash(i + 13) - 0.5) * f.h * spread * 0.8;
			const y = f.h * (from - u * from);
			pos.set([x, y, z, x - f.h * 0.02, y - f.h * 0.08, z], i * 6);
		}
		geo.attributes.position.needsUpdate = true;
	});
}

/** Pungbek, the wind: rings of wind turning round him at every height, and leaves carried on it. */
const wind: Effect = (f) => [
	...[0.15, 0.45, 0.75, 1.02].map((y, j) => windRing(f, y, j, 0.6)),
	...orbit(f, leafTex(), '#cfe3b0', 7, { y: 0.55, r: 0.42, size: 0.05, speed: 2.6, opacity: 0.9, wobble: 0.3, additive: false })
];

/** Usa, the rain: a rain cloud over her head and the rain out of it, the drops ringing the ground. */
const rain: Effect = (f) => {
	const cloud = cloudTex();
	const cap = [-0.14, 0.14].map((dx, i) =>
		moving(sprite(cloud, '#9fb3c4', 0.95, false), (t, s) => {
			s.position.set(f.x + dx * f.h + Math.sin(t * 0.5 + i) * f.h * 0.03, f.h * 1.24, f.z);
			s.scale.set(f.h * 0.6, f.h * 0.3, 1);
		})
	);
	return [aura(f, '#5fa8d0', 0.3, 1.1), ...cap, rainFall(f, 1.2, 0.7, '#a8d4ee', 44), ...orbit(f, glowTex(), '#9fd0ee', 8, { y: 0.02, r: 0.3, size: 0.06, speed: 0.8, opacity: 0.6 })];
};

/** Unsa, the clouds: a bank of cloud turning round him and a cloud under his feet. */
const clouds: Effect = (f) => {
	const cloud = cloudTex();
	return [
		...orbit(f, cloud, '#f4f6f8', 6, { y: 0.5, r: 0.38, size: 0.44, speed: 0.35, opacity: 0.85, wobble: 0.06, additive: false, flat: 0.55 }),
		...orbit(f, cloud, '#e6eaf0', 5, { y: 0.04, r: 0.26, size: 0.5, speed: -0.25, opacity: 0.9, wobble: 0.02, additive: false, flat: 0.5 })
	];
};

/** Narim, the eldest mountain goddess: leaves floating round her, and moss-green light. */
const leaves: Effect = (f) => [
	aura(f, '#9fbf6a', 0.25, 1.1),
	...rising(f, leafTex(), '#8fae4a', 9, { r: 0.34, size: 0.06, rise: 1.15, speed: 0.22, opacity: 0.95, additive: false }),
	...orbit(f, leafTex(), '#b8c97a', 5, { y: 0.7, r: 0.34, size: 0.05, speed: 0.7, opacity: 0.9, wobble: 0.12, additive: false })
];

/** Golhwa, the youngest: heat and embers going up off her, and a little steam. */
const heat: Effect = (f) => [
	aura(f, '#ff7a3a', 0.3, 1.1),
	...rising(f, glowTex(), '#ff9a40', 12, { r: 0.3, size: 0.03, rise: 1.15, speed: 0.4, opacity: 0.9 }),
	...rising(f, cloudTex(), '#f4ece6', 5, { r: 0.22, size: 0.3, rise: 1.0, speed: 0.15, opacity: 0.3, additive: false })
];

/**
 * Bari's Soul Dragon Boat, the Banya Yongseon (반야용선): the ferry of wisdom that carries the dead
 * over the sea of suffering. A dark hull with a gold gunwale and a dragon's prow, a lantern at the
 * bow, and under it water that ripples outward flat on whatever is there: the ground, the air, the
 * ocean. Where the boat goes, land and sky alike turn to liquid, so she can travel anywhere.
 */
const boat: Effect = (f) => {
	const basic = (color: string, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false });
	const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
		const m = new THREE.Mesh(geo, mat);
		m.raycast = () => {};
		return m;
	};
	const hull = new THREE.Group();
	hull.name = 'banya-yongseon';
	// the hull: the lower half of a long sphere, with a gold gunwale round its lip
	const body = mesh(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), basic('#2c2a3a'));
	body.scale.set(f.h * 0.62, f.h * 0.2, f.h * 0.24);
	const lip = mesh(new THREE.TorusGeometry(1, 0.035, 6, 32), basic('#e2b84a'));
	lip.rotation.x = Math.PI / 2;
	lip.scale.set(f.h * 0.62, f.h * 0.24, f.h * 0.24);
	// the prow and the stern rise to a point; the dragon's head is the prow's
	const prow = mesh(new THREE.ConeGeometry(f.h * 0.07, f.h * 0.3, 8), basic('#e2b84a'));
	prow.position.set(f.h * 0.66, f.h * 0.1, 0);
	prow.rotation.z = -Math.PI / 2.8;
	const stern = mesh(new THREE.ConeGeometry(f.h * 0.05, f.h * 0.22, 8), basic('#c89a3a'));
	stern.position.set(-f.h * 0.64, f.h * 0.07, 0);
	stern.rotation.z = Math.PI / 2.8;
	// sails of the colour of the water of life
	const sail = mesh(new THREE.PlaneGeometry(f.h * 0.5, f.h * 0.62), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
	sail.position.set(-f.h * 0.28, f.h * 0.62, -f.h * 0.02);
	hull.add(body, lip, prow, stern, sail);
	hull.position.set(f.x, -f.h * 0.04, f.z);
	hull.rotation.y = 0.35;
	const rocking = moving(hull, (t, o) => {
		o.rotation.z = Math.sin(t * 0.9) * 0.05;
		o.rotation.x = Math.sin(t * 0.7 + 1) * 0.03;
	});

	// water spreading out flat from under the boat, in three rings out of step
	const ripples = [0, 1, 2].map((i) => {
		const m = new THREE.Mesh(
			new THREE.PlaneGeometry(1, 1),
			new THREE.MeshBasicMaterial({ map: ringTex(), color: '#7fd8ff', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
		);
		m.rotation.x = -Math.PI / 2;
		m.renderOrder = 7;
		m.raycast = () => {};
		return moving(m, (t, o) => {
			const u = (t * 0.28 + i / 3) % 1;
			o.position.set(f.x, -f.h * 0.05, f.z);
			const k = f.h * (0.8 + u * 1.7);
			o.scale.set(k, k, 1);
			(o.material as THREE.MeshBasicMaterial).opacity = 0.6 * Math.sin(u * Math.PI);
		});
	});
	// a sheet of liquid light under it, so the ground or sky looks wet
	const pool = new THREE.Mesh(
		new THREE.PlaneGeometry(1, 1),
		new THREE.MeshBasicMaterial({ map: glowTex(), color: '#4fb7ea', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
	);
	pool.rotation.x = -Math.PI / 2;
	pool.renderOrder = 6;
	pool.raycast = () => {};
	moving(pool, (t, o) => {
		o.position.set(f.x, -f.h * 0.06, f.z);
		const k = f.h * (1.9 + Math.sin(t * 1.3) * 0.08);
		o.scale.set(k, k, 1);
	});
	const lantern = moving(sprite(glowTex(), '#ffd98a', 0.9), (t, s) => {
		s.position.set(f.x + f.h * 0.5, f.h * 0.3, f.z);
		const k = f.h * (0.16 + 0.02 * Math.sin(t * 3));
		s.scale.set(k, k, 1);
	});
	return [
		pool,
		...ripples,
		rocking,
		lantern,
		...orbit(f, glowTex(), '#9fe3ff', 12, { y: 0.06, r: 0.5, size: 0.07, speed: 0.9, opacity: 0.8, wobble: 0.04 })
	];
};

/** Hannim: only a little light about him, slow, white going gold. Nothing that moves fast. */
const light: Effect = (f) => [
	aura(f, '#fff6dc', 0.55, 1.5, 0.55),
	moving(sprite(raysTex(), '#fff2cc', 0.35), (t, s) => {
		s.position.set(f.x, f.h * 0.6, f.z - f.h * 0.1);
		s.scale.set(f.h * 1.9, f.h * 1.9, 1);
		s.material.rotation = t * 0.03;
	})
];

const EFFECTS: Record<string, Effect> = {
	hwadeok: fire,
	byeorak: lightning,
	beongae: thunder,
	pungudosa: storm,
	pungbaek: wind,
	usa: rain,
	unsa: clouds,
	narim: leaves,
	hyulle: water('#7fb4e8', 0.5),
	golhwa: heat,
	hwanin: light,
	haemosu: sun,
	sobyul: stars('#ffe3a8'),
	daebyul: stars('#c9dcff'),
	dragonking: water('#7fd4e8', 0.42),
	habek: water('#6fc4c0', 0.3),
	yumla: smoke,
	bari: boat
};

/** Whether this figure has effects of its own. */
export function hasGodEffects(id: string): boolean {
	return id in EFFECTS;
}

/**
 * Adds a god's effects to its figure, measured as it stands now. Call it after the
 * figure has been sized and placed in its own frame, before it is scaled into a scene.
 * Returns the group of effects, or null for a figure that has none.
 */
export function addGodEffects(id: string, figure: THREE.Object3D): THREE.Group | null {
	const make = EFFECTS[id];
	if (!make || typeof document === 'undefined') return null;
	// measured in the figure's own frame, whatever it already hangs from
	figure.updateWorldMatrix(true, true);
	const box = new THREE.Box3().setFromObject(figure).applyMatrix4(figure.matrixWorld.clone().invert());
	if (box.isEmpty()) return null;
	const h = Math.max(0.5, box.max.y - Math.min(0, box.min.y));
	const f: Fig = { h, w: Math.max(0.12, (box.max.x - box.min.x) / 2) * 0.9, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 };
	const group = new THREE.Group();
	group.name = `effects-${id}`;
	group.add(...make(f));
	figure.add(group);
	return group;
}
