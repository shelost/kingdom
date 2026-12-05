import * as THREE from 'three';
import {
	FlowerKit,
	SHAPES,
	V,
	blobGeo,
	clamp,
	edgeGlowTex,
	frameTurn,
	lerp,
	lin,
	localDir,
	localTurn,
	mixInto,
	outward,
	petalGeo,
	petalPaint,
	petalTurn,
	rng,
	smooth,
	solid,
	tubeGeo,
	worldOf,
	along,
	type PetalOpts,
	type Phys,
	type RGBA,
	type Stem,
	type FlowerLive,
	type WindField
} from './flowerKit';

/**
 * The flowers of the Western Field (서천꽃밭), each modelled from its chronicle board in `/static`:
 *
 *   Bone-Hone        a ribbed white bloom like a fan of shoulder blades, an orange chrysanthemum heart,
 *                    golden threads under it, on a stem that is two bones and a knee
 *   Flesh-Refresh    a high-centred peach rose bud, fleshy frond sepals, a sinewed stem
 *   Blood-Flood      a crimson tulip cup that drips, ribbon leaves and a plume of blood in water
 *   Internal-Vernal  orange poppy petals veined like membranes round a beating heart and two lungs,
 *                    on a stem of braided vessels
 *   Breath-Undeath   a pale blue many-rayed bloom whose petal tips go to air, a navy eye ringed gold
 *   Soul-Whole       a grey-blue parrot tulip, frilled and torn, whose top goes to smoke
 *   Laughing         a sunflower, one side of it on fire
 *   Crying           a teal bearded iris with glowing beards and sword leaves
 *   Fighting         a rust-brown peony that smokes, on a stem with a snapped twig
 *   Burning          a red rose burning at every margin
 *   Wealthy          a gold dahlia whose petals are Kaiyuan Tongbao coins (開元通寶, minted from 621)
 *   Kind-Mind        two orange flame lobes in a heart on a black feathery calyx and a black stem
 *   Ruin-Human       a dark magenta heart in a cloud of pink smoke on a black, kinked stem
 *   Life Flower      Samsin's bloom: white blushed pink, gold stamens, five leaves in the five colours
 *
 * Every flower stands with its foot at the origin, its face toward +Z.
 */

export type FlowerId = 'bone' | 'flesh' | 'blood' | 'organ' | 'breath' | 'soul' | 'laugh' | 'cry' | 'fight' | 'flame' | 'rich' | 'kind' | 'ghoul' | 'life';

/* ------------------------------------------------------------------ shared */

const STEM = (w: number, bend = 0.035): ((i: number, n: number) => Phys) => (i, n) => ({ w: w * (1 - 0.35 * (i / n)), zeta: 0.14, bend, lever: 0.35 });
const PETAL: Phys = { w: 15, zeta: 0.1, bend: 0.1, lever: 0.08, max: 0.6 };
const LEAF: Phys = { w: 8, zeta: 0.1, bend: 0.16, lever: 0.14, max: 0.8 };
const HAIR: Phys = { w: 6, zeta: 0.08, bend: 0.35, lever: 0.06, max: 1.1 };

function std(k: FlowerKit, key: string, o: THREE.MeshStandardMaterialParameters & { sheen?: number; sheenColor?: string; clearcoat?: number; physical?: boolean }) {
	const { sheen, sheenColor, clearcoat, physical, ...rest } = o;
	const base: THREE.MeshStandardMaterialParameters = { vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, metalness: 0, ...rest };
	const m =
		physical || sheen || clearcoat
			? new THREE.MeshPhysicalMaterial({ ...base, sheen: sheen ?? 0, sheenColor: new THREE.Color(sheenColor ?? '#ffffff'), sheenRoughness: 0.55, clearcoat: clearcoat ?? 0, clearcoatRoughness: 0.25 })
			: new THREE.MeshStandardMaterial(base);
	return k.material(key, m) as THREE.MeshStandardMaterial;
}

/** A veil: translucent, unlit by its own shadow, drawn after the solid parts. */
function veil(k: FlowerKit, key: string, o: THREE.MeshStandardMaterialParameters = {}) {
	return std(k, key, { transparent: true, depthWrite: false, roughness: 0.6, ...o });
}

/** A stem paint: a ramp foot to head, streaks along it. */
function stemPaint(foot: string, head: string, streak?: string, n = 3): (s: number, a: number, out: RGBA) => void {
	const a0 = lin(foot);
	const a1 = lin(head);
	const st = streak ? lin(streak) : null;
	return (s, a, out) => {
		mixInto(out, a0, a1, s);
		if (st) mixInto(out, [out[0], out[1], out[2]], st, Math.pow(Math.abs(Math.sin(a * Math.PI * n + s * 3)), 10) * 0.55);
	};
}

/** Points along a stem's curve, given as [x, y, z] triples. */
const pts = (list: [number, number, number][]) => list.map(([x, y, z]) => V(x, y, z));

/** Whether a petal at `phi` round the head points toward the viewer's upper right (the side a fire or plume takes). */
function towardUpperRight(head: THREE.Bone, phi: number, sx = 1): number {
	const d = worldOf(head, outward(phi, 1));
	return d.x * 0.6 * sx + d.y * 0.8;
}

type Ring = {
	n: number;
	/** Where each petal's foot stands: out from the axis, and up it. */
	r0: number | ((i: number) => number);
	y0: number | ((i: number) => number);
	alpha: (i: number, r: () => number) => number;
	petal: (i: number, r: () => number) => Omit<PetalOpts, 'seed'>;
	mat: string | ((i: number, phi: number) => string);
	phase?: number;
	jitter?: number;
	/** The golden angle instead of even spacing: a spiral, as a rose or a peony lays its petals. */
	spiral?: boolean;
	phys?: Phys | null;
	seed: number;
	roll?: (i: number, r: () => number) => number;
	/** A long petal on a chain of joints. */
	segs?: number;
	/** Called with every petal's joint, its azimuth and its options. */
	each?: (b: THREE.Bone, phi: number, o: PetalOpts, i: number) => void;
};

function ring(k: FlowerKit, head: THREE.Bone, o: Ring): THREE.Bone[] {
	const r = rng(o.seed);
	const out: THREE.Bone[] = [];
	for (let i = 0; i < o.n; i++) {
		const phi = (o.phase ?? 0) + (o.spiral ? i * 2.39996 : (i / o.n) * Math.PI * 2) + (r() - 0.5) * (o.jitter ?? 0.15);
		const alpha = o.alpha(i, r);
		const p: PetalOpts = { ...o.petal(i, r), seed: o.seed * 97 + i };
		const y0 = typeof o.y0 === 'number' ? o.y0 : o.y0(i);
		const r0 = typeof o.r0 === 'number' ? o.r0 : o.r0(i);
		const q = petalTurn(phi, alpha, o.roll ? o.roll(i, r) : 0);
		const mat = typeof o.mat === 'string' ? o.mat : o.mat(i, phi);
		const phys = o.phys === null ? undefined : (o.phys ?? PETAL);
		let b: THREE.Bone;
		if (o.segs && o.segs > 1 && phys) b = k.blade(head, outward(phi, r0, y0), q, p, mat, phys, o.segs)[0];
		else {
			b = k.bone(head, outward(phi, r0, y0), q, phys ? { ...phys, w: phys.w * (0.85 + r() * 0.3) } : undefined);
			k.add(mat, petalGeo(p), b);
		}
		o.each?.(b, phi, p, i);
		out.push(b);
	}
	return out;
}

/** The tip of a petal in its head's frame, for an effect that leaves from it. */
function tipOf(phi: number, alpha: number, r0: number, y0: number, len: number, k = 1): THREE.Vector3 {
	const d = new THREE.Vector3(0, 1, 0).applyQuaternion(petalTurn(phi, alpha));
	return outward(phi, r0, y0).addScaledVector(d, len * k);
}

/** A leaf on a stem, at `s` of the way up, standing `alpha` off the stem at azimuth `phi`. */
function stemLeaf(k: FlowerKit, stem: Stem, s: number, phi: number, alpha: number, opts: PetalOpts, mat: string, phys: Phys = LEAF, segs = 1, petiole?: { len: number; r: number; color: string }): THREE.Bone {
	const { bone, pos } = stem.at(s);
	const q = petalTurn(phi, alpha);
	if (segs > 1) return k.blade(bone, pos, q, opts, mat, phys, segs)[0];
	const b = k.bone(bone, pos, q, phys);
	if (petiole) {
		const { geo } = tubeGeo([V(0, 0, 0), V(0, petiole.len * 0.5, 0.004), V(0, petiole.len, 0)], (t) => petiole.r * (1 - t * 0.3), (_s, _a, out) => mixInto(out, lin(petiole.color), lin(petiole.color), 0), { radial: 6, rings: 8 });
		k.add(mat, geo, b);
		k.add(mat, petalGeo(opts), b, new THREE.Matrix4().makeTranslation(0, petiole.len, 0));
	} else k.add(mat, petalGeo(opts), b);
	return b;
}

/** A thorn: a little hooked cone pointing out and down from the stem. */
function thorn(k: FlowerKit, stem: Stem, s: number, phi: number, size: number, mat: string): void {
	const { bone, pos } = stem.at(s);
	const g = new THREE.ConeGeometry(size * 0.35, size, 6, 1).translate(0, size / 2, 0);
	const q = petalTurn(phi, 1.95);
	const m = new THREE.Matrix4().compose(pos.clone().add(outward(phi, 0.004)), q, new THREE.Vector3(1, 1, 1));
	k.add(mat, g, bone, m);
}

/** A hanging thread or a drip: a thin tube down from `pos` in `bone`'s frame, toward the world's `down`. */
function hang(k: FlowerKit, bone: THREE.Bone, pos: THREE.Vector3, down: THREE.Vector3, len: number, r: number, paint: (s: number, a: number, out: RGBA) => void, mat: string, phys: Phys = HAIR, bead = 0): THREE.Bone {
	const b = k.bone(bone, pos, along(localDir(bone, down)), phys);
	const curl = (Math.sin(len * 97) * 0.3 + 0.2) * len;
	const { geo } = tubeGeo([V(0, 0, 0), V(curl * 0.3, len * 0.5, 0), V(curl, len, curl * 0.4)], (s) => r * (1 - s * 0.6), paint, { radial: 5, rings: 10 });
	k.add(mat, geo, b);
	if (bead) {
		const g = new THREE.SphereGeometry(bead, 8, 6).scale(1, 1.35, 1).translate(curl, len + bead * 0.6, curl * 0.4);
		const c: RGBA = [1, 1, 1, 1];
		paint(1, 0, c);
		const col = new Float32Array(g.attributes.position.count * 4);
		for (let i = 0; i < col.length; i += 4) col.set(c, i);
		g.setAttribute('color', new THREE.BufferAttribute(col, 4));
		k.add(mat, g, b);
	}
	return b;
}

/** A disc of florets: dark at the eye, ridged in the crossing spirals a sunflower grows. */
function discGeo(R: number, dome: number, paint: (r: number, th: number, out: RGBA) => void, bumps = 0.0025, rings = 22, segs = 64): THREE.BufferGeometry {
	const pos: number[] = [];
	const col: number[] = [];
	const uv: number[] = [];
	const c: RGBA = [1, 1, 1, 1];
	for (let i = 0; i <= rings; i++) {
		const r = i / rings;
		for (let j = 0; j <= segs; j++) {
			const th = (j / segs) * Math.PI * 2;
			const fl = Math.sin(34 * th + 70 * r) * Math.sin(-21 * th + 48 * r);
			const h = dome * (1 - r * r) + bumps * fl * (0.4 + r);
			pos.push(Math.cos(th) * r * R, h, Math.sin(th) * r * R);
			paint(r, th, c);
			const lift = 0.15 * fl;
			col.push(c[0] * (1 + lift), c[1] * (1 + lift), c[2] * (1 + lift), 1);
			uv.push(j / segs, r);
		}
	}
	const idx: number[] = [];
	const row = segs + 1;
	for (let i = 0; i < rings; i++)
		for (let j = 0; j < segs; j++) {
			const a = i * row + j;
			idx.push(a, a + row, a + 1, a + 1, a + row, a + row + 1);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** A soft glow behind a bloom, in its head's frame; the effects switch fades it. */
function haloSprite(k: FlowerKit, head: THREE.Bone, color: string, size: number, opacity: number, at = V(0, 0.03, 0)): void {
	const c = document.createElement('canvas');
	c.width = c.height = 128;
	const g = c.getContext('2d')!;
	const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
	grad.addColorStop(0, 'rgba(255,255,255,0.9)');
	grad.addColorStop(0.35, 'rgba(255,255,255,0.35)');
	grad.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, 128, 128);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.userData.owned = true;
	const mat = new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
	mat.userData.owned = true;
	const sp = new THREE.Sprite(mat);
	sp.scale.setScalar(size);
	sp.position.copy(at);
	sp.raycast = () => {};
	sp.renderOrder = 6;
	head.add(sp);
	k.anims.push((t, _dt, fx) => {
		mat.opacity = opacity * fx * (0.85 + 0.15 * Math.sin(t * 1.7));
	});
}

/** A random point in a ball, for where smoke is born. */
const inBall = (c: THREE.Vector3, r: number) => (rnd: () => number, out: THREE.Vector3) => {
	const a = rnd() * Math.PI * 2;
	const b = Math.acos(rnd() * 2 - 1);
	const rr = r * Math.cbrt(rnd());
	return out.set(c.x + rr * Math.sin(b) * Math.cos(a), c.y + rr * Math.cos(b), c.z + rr * Math.sin(b) * Math.sin(a));
};
/** One of a list of points, a little loose. */
const oneOf = (list: THREE.Vector3[], jit = 0.006) => (rnd: () => number, out: THREE.Vector3) =>
	out.copy(list[Math.floor(rnd() * list.length) % list.length]).add(new THREE.Vector3((rnd() - 0.5) * jit, (rnd() - 0.5) * jit, (rnd() - 0.5) * jit));

/* ------------------------------------------------------------------ 뼈살이꽃 Bone-Hone */

function boneHone(): THREE.Group {
	const k = new FlowerKit('flower-bone');
	std(k, 'bone', { roughness: 0.62, physical: true, sheen: 0.25, sheenColor: '#fff6e0' });
	std(k, 'petal', { roughness: 0.5, physical: true, sheen: 0.45, sheenColor: '#ffffff', emissive: '#fff2d8', emissiveIntensity: 0.05 });
	std(k, 'heart', { roughness: 0.55, emissive: '#ff8a20', emissiveIntensity: 0.12 });
	std(k, 'thread', { roughness: 0.4, emissive: '#e8a040', emissiveIntensity: 0.25 });
	const IVORY = lin('#ece3cc');
	const AGED = lin('#c9b48c');
	const GAP = lin('#46443e');
	const KNEE = 0.52;
	// the bone: a long lower shaft, the knee, and a thinner upper shaft flaring under the bloom
	const radius = (s: number) => {
		if (Math.abs(s - KNEE - 0.012) < 0.011) return 0.0105;
		if (s < KNEE) return 0.0145 + 0.012 * smooth(KNEE - 0.11, KNEE - 0.005, s) + 0.007 * (1 - smooth(0, 0.07, s));
		return 0.0105 + 0.011 * (1 - smooth(KNEE + 0.024, KNEE + 0.1, s)) + 0.008 * smooth(0.9, 1, s);
	};
	const paint = (s: number, a: number, out: RGBA) => {
		mixInto(out, IVORY, AGED, 0.2 + 0.3 * Math.pow(Math.abs(Math.sin(a * Math.PI * 2 + s * 5)), 6) + 0.25 * smooth(KNEE - 0.06, KNEE, s) * (1 - smooth(KNEE + 0.03, KNEE + 0.08, s)));
		if (Math.abs(s - KNEE - 0.012) < 0.011) mixInto(out, GAP, GAP, 0);
	};
	const stem = k.stem(pts([[0, 0, 0], [0.012, 0.26, 0], [-0.008, 0.5, 0.01], [0.018, 0.74, 0.03], [0.035, 0.93, 0.06]]), {
		n: 8,
		radius,
		paint,
		mat: 'bone',
		phys: STEM(7, 0.025),
		head: V(0.05, 0.62, 0.78),
		headPhys: { w: 6.5, zeta: 0.15, bend: 0.06, lever: 0.25 }
	});
	const head = stem.tip;
	// condyles at the knee, and the little knuckle bones that wrap it
	{
		const { bone, pos } = stem.at(KNEE);
		const r = rng(5);
		for (const sx of [-1, 1]) {
			const g = blobGeo(0.0145, [1, 0.85, 1], { lumps: 0.08, seed: 9 + sx, paint: (_p, n, out) => mixInto(out, IVORY, AGED, 0.25 + 0.3 * (1 - n.y)) });
			k.add('bone', g, bone, new THREE.Matrix4().makeTranslation(pos.x + sx * 0.0105, pos.y - 0.004, pos.z));
		}
		for (let i = 0; i < 4; i++) {
			const a = (i / 4) * Math.PI * 2 + r();
			const g = blobGeo(0.0065, [1, 1.4, 1], { lumps: 0.1, seed: 20 + i, paint: (_p, _n, out) => mixInto(out, IVORY, AGED, 0.35) });
			k.add('bone', g, bone, new THREE.Matrix4().makeTranslation(pos.x + Math.cos(a) * 0.017, pos.y + 0.02 + r() * 0.01, pos.z + Math.sin(a) * 0.017));
		}
	}
	// the spur: a thin bone forking up and out of the shin, ending in a flat bony blade
	{
		const base = stem.at(0.3);
		base.bone.updateWorldMatrix(true, false);
		const from = base.bone.localToWorld(base.pos.clone());
		const spur = k.stem([from, from.clone().add(V(0.05, 0.08, 0.01)), from.clone().add(V(0.11, 0.17, 0.02)), from.clone().add(V(0.15, 0.25, 0.025))], {
			n: 3,
			radius: (s) => 0.0055 * (1 - s * 0.35) + 0.004 * (1 - smooth(0, 0.15, s)),
			paint,
			mat: 'bone',
			parent: base.bone,
			phys: () => ({ w: 9, bend: 0.05, lever: 0.15 }),
			head: V(0.4, 0.9, 0.05)
		});
		k.add('bone', petalGeo({ len: 0.085, wid: 0.04, shape: SHAPES.lance, keel: 0.25, twist: 0.6, bend: -0.3, ribs: 0.0015, ribN: 3, seed: 4, paint: petalPaint({ base: '#d8c9a6', tip: '#efe7d2', edge: '#f8f2e4', edgeK: 0.4 }) }), spur.tip);
	}
	// five inner fans, then seven great outer fans, ribbed like a shoulder blade and torn at the rim
	const fan = (len: number, base: string): Omit<PetalOpts, 'seed'> => ({
		len,
		wid: len * 0.92,
		shape: SHAPES.fan,
		cup: 0.28,
		ribs: 0.0042,
		ribN: 9,
		tear: 0.38,
		tearN: 5,
		ruffle: 0.009,
		ruffleN: 3,
		bend: -0.15,
		nu: 16,
		nv: 14,
		paint: petalPaint({ base, tip: '#f1ead8', edge: '#faf6ec', edgeK: 0.5, pow: 0.55, veins: 18, vein: '#c3ae84', veinK: 0.32 })
	});
	ring(k, head, { n: 5, r0: 0.018, y0: 0.012, seed: 31, phase: 0.4, alpha: (_i, r) => 0.75 + r() * 0.2, petal: (_i, r) => ({ ...fan(0.13 + r() * 0.02, '#a9a68c'), twist: (r() - 0.5) * 0.4 }), mat: 'petal' });
	ring(k, head, {
		n: 7,
		r0: 0.03,
		y0: 0.0,
		seed: 37,
		jitter: 0.25,
		alpha: (_i, r) => 1.22 + r() * 0.32,
		petal: (_i, r) => ({ ...fan(0.2 + r() * 0.045, '#b7b399'), curl: r() > 0.5 ? -0.9 - r() * 0.5 : 0.3, twist: (r() - 0.5) * 0.6 }),
		mat: 'petal',
		phys: { ...PETAL, w: 11, bend: 0.08, lever: 0.12 }
	});
	// the orange chrysanthemum heart: a dome of incurved florets
	k.add('heart', blobGeo(0.026, [1, 0.6, 1], { half: true, lumps: 0.12, lumpN: 11, seed: 6, paint: (_p, _n, out) => mixInto(out, lin('#c8561a'), lin('#c8561a'), 0) }), head, new THREE.Matrix4().makeTranslation(0, 0.018, 0));
	{
		const n = 46;
		for (let i = 0; i < n; i++) {
			const t = i / (n - 1);
			const phi = i * 2.39996;
			const g = petalGeo({ len: 0.022 + 0.022 * t, wid: 0.011, shape: SHAPES.ovate, cup: 0.9, bend: 1.6 - t * 0.6, curl: 0.8, seed: 200 + i, nu: 6, nv: 4, paint: petalPaint({ base: '#c8501a', tip: '#f6a43a', edge: '#ffc060', edgeK: 0.3 }) });
			const m = new THREE.Matrix4().compose(outward(phi, 0.004 + 0.022 * Math.sqrt(t), 0.034 - 0.02 * t), petalTurn(phi, 0.2 + t * 1.15), new THREE.Vector3(1, 1, 1));
			k.add('heart', g, head, m);
		}
	}
	// golden threads hanging out from under the bloom
	{
		const r = rng(8);
		const gold = (s: number, _a: number, out: RGBA) => mixInto(out, lin('#d89a48'), lin('#f4cf88'), s);
		for (let i = 0; i < 13; i++) {
			const phi = r() * Math.PI * 2;
			const out = worldOf(head, outward(phi, 1));
			const down = V(out.x * 0.5, -1, out.z * 0.35);
			hang(k, head, outward(phi, 0.025 + r() * 0.04, -0.004), down, 0.08 + r() * 0.12, 0.0013, gold, 'thread', { ...HAIR, w: 5 + r() * 3 });
		}
	}
	// bone dust in the light
	k.emit({ tex: 'spark', add: true, n: 40, rate: 5, life: [3, 5], size: [0.009, 0.003], color: ['#fff3d0', '#f0c070'], alpha: 0.7, from: head, at: inBall(V(0, 0.04, 0), 0.2), lift: 0.015, drag: 0.8, swirl: 0.04 });
	return k.finish(head, 1);
}

/* ------------------------------------------------------------------ 살살이꽃 Flesh-Refresh */

function fleshRefresh(): THREE.Group {
	const k = new FlowerKit('flower-flesh');
	const petal = std(k, 'petal', { roughness: 0.55, sheen: 0.7, sheenColor: '#ffe0d4', emissive: '#ff8070', emissiveIntensity: 0.04 });
	std(k, 'flesh', { roughness: 0.42, clearcoat: 0.35, emissive: '#c83a30', emissiveIntensity: 0.03 });
	const stem = k.stem(pts([[0, 0, 0], [0.04, 0.2, 0], [0.0, 0.42, 0.01], [-0.055, 0.6, 0.02], [-0.02, 0.76, 0.04], [0.0, 0.84, 0.05]]), {
		n: 9,
		radius: (s) => 0.0085 + 0.003 * smooth(0.85, 1, s) + 0.002 * (1 - smooth(0, 0.08, s)),
		paint: stemPaint('#d98b78', '#ebb09d', '#b8423c', 3),
		mat: 'flesh',
		phys: STEM(6, 0.035),
		head: V(0.03, 1, 0.14),
		headPhys: { w: 6, zeta: 0.14, bend: 0.07, lever: 0.2 }
	});
	const head = stem.tip;
	for (const [s, phi] of [[0.12, 0.4], [0.33, 2.6], [0.55, 4.4], [0.7, 1.2]]) thorn(k, stem, s, phi, 0.013, 'flesh');
	// the hip, swollen and veined
	k.add('flesh', blobGeo(0.019, [1, 1.25, 1], { lumps: 0.06, seed: 4, paint: (p, _n, out) => mixInto(out, lin('#d47a68'), lin('#efb3a0'), clamp(0.5 + p.y * 20, 0, 1)) }), head, new THREE.Matrix4().makeTranslation(0, 0.004, 0));
	// sepals: long, fleshy, frayed into fronds, curling down and away
	ring(k, head, {
		n: 5,
		r0: 0.012,
		y0: 0.012,
		seed: 3,
		jitter: 0.35,
		alpha: (_i, r) => 1.7 + r() * 0.5,
		petal: (_i, r) => ({ len: 0.09 + r() * 0.04, wid: 0.022, shape: SHAPES.lance, tear: 0.7, tearN: 10, curl: -1.6, twist: (r() - 0.5) * 1.6, ruffle: 0.004, bend: -0.4, nu: 16, paint: petalPaint({ base: '#cf6e5e', tip: '#f3b4a2', edge: '#e88a78', edgeK: 0.3, veins: 4, vein: '#a8302c', veinK: 0.5 }) }),
		mat: 'flesh',
		segs: 2,
		phys: { ...LEAF, w: 10, bend: 0.14, lever: 0.08 }
	});
	// a high-centred bud: tight spiral petals at the heart, opening and rolling back toward the outside
	const n = 17;
	ring(k, head, {
		n,
		r0: (i) => lerp(0.003, 0.016, i / (n - 1)),
		y0: (i) => lerp(0.04, 0.012, i / (n - 1)),
		spiral: true,
		seed: 41,
		jitter: 0.1,
		alpha: (i) => {
			const t = i / (n - 1);
			return lerp(0.1, 0.62, Math.pow(t, 1.5)) + Math.max(0, t - 0.8) * 3.4;
		},
		petal: (i, r) => {
			const t = i / (n - 1);
			return {
				len: lerp(0.05, 0.1, Math.pow(t, 0.8)),
				wid: lerp(0.06, 0.12, t),
				shape: SHAPES.round,
				cup: lerp(1.35, 0.55, t),
				roll: t > 0.5 ? (t - 0.5) * 1.6 : 0,
				bend: lerp(0.55, -0.1, t),
				curl: t > 0.7 ? -0.7 * ((t - 0.7) / 0.3) : 0.25,
				ruffle: 0.003,
				twist: (r() - 0.5) * 0.3,
				nu: 14,
				nv: 10,
				paint: petalPaint({ base: '#f2cdb2', tip: t < 0.35 ? '#e8907c' : '#f3a890', edge: '#e47e6e', edgeK: 0.45, pow: 0.8, veins: 10, vein: '#d47462', veinK: 0.15 })
			};
		},
		mat: 'petal'
	});
	// a slow pulse under the skin, as if the bloom had a heartbeat of its own
	k.anims.push((t, _dt, fx) => {
		const ph = t % 1.1;
		const beat = Math.exp(-((ph - 0.05) ** 2) / 0.003) + 0.6 * Math.exp(-((ph - 0.3) ** 2) / 0.003);
		petal.emissiveIntensity = 0.04 + 0.1 * beat * fx;
	});
	return k.finish(head, 1.32);
}

/* ------------------------------------------------------------------ 피살이꽃 Blood-Flood */

function bloodFlood(): THREE.Group {
	const k = new FlowerKit('flower-blood');
	std(k, 'petal', { roughness: 0.26, clearcoat: 0.8, emissive: '#600010', emissiveIntensity: 0.06 });
	std(k, 'stem', { roughness: 0.3, clearcoat: 0.6 });
	veil(k, 'ribbon', { roughness: 0.35, emissive: '#500010', emissiveIntensity: 0.1, opacity: 0.92 });
	const stem = k.stem(pts([[0, 0, 0], [0.03, 0.18, 0.01], [0.0, 0.4, 0.0], [-0.045, 0.6, 0.02], [-0.07, 0.78, 0.03]]), {
		n: 9,
		radius: (s) => 0.008 - 0.0015 * s + 0.002 * smooth(0.9, 1, s),
		paint: stemPaint('#2e0408', '#5a0a14', '#8a1020', 2),
		mat: 'stem',
		phys: STEM(6, 0.04),
		head: V(-0.25, 0.85, 0.45),
		headPhys: { w: 5.5, zeta: 0.14, bend: 0.08, lever: 0.22 }
	});
	const head = stem.tip;
	const RIM: THREE.Vector3[] = [];
	const cup = (i: number, r: () => number): Omit<PetalOpts, 'seed'> => ({
		len: 0.115 + r() * 0.02 - (i % 2) * 0.01,
		wid: 0.1,
		shape: SHAPES.round,
		cup: 0.78,
		bend: 0.18,
		curl: -0.25 - r() * 0.3,
		ruffle: 0.006,
		tear: 0.18,
		tearN: 9,
		nu: 16,
		nv: 12,
		paint: petalPaint({ base: '#3a020a', tip: '#c8142a', edge: '#ff3a4c', edgeK: 0.3, pow: 0.7, veins: 12, vein: '#2a0006', veinK: 0.5 })
	});
	ring(k, head, {
		n: 6,
		r0: 0.006,
		y0: 0.006,
		seed: 7,
		alpha: (i, r) => (i % 2 ? 0.2 : 0.34) + r() * 0.08,
		petal: cup,
		mat: 'petal',
		each: (_b, phi, o) => RIM.push(tipOf(phi, 0.3, 0.006, 0.006, o.len, 0.95))
	});
	// two outer petals peeling away, torn
	ring(k, head, {
		n: 2,
		r0: 0.008,
		y0: 0.002,
		phase: 0.9,
		seed: 9,
		alpha: (_i, r) => 0.85 + r() * 0.3,
		petal: (i, r) => ({ ...cup(i, r), bend: -0.55, tear: 0.45, roll: 0.3, len: 0.105 }),
		mat: 'petal'
	});
	// drips running off the cup, each a bead on a thread that sways
	const TIPS: THREE.Vector3[] = [];
	{
		const r = rng(13);
		const red = (s: number, _a: number, out: RGBA) => mixInto(out, lin('#8a0614'), lin('#c8102a'), s);
		for (let i = 0; i < 8; i++) {
			const phi = r() * Math.PI * 2;
			const at = outward(phi, 0.03 + r() * 0.02, 0.05 + r() * 0.05);
			const len = 0.025 + r() * 0.07;
			hang(k, head, at, V(0, -1, 0), len, 0.0024, red, 'petal', { w: 4.5, zeta: 0.06, bend: 0.25, lever: 0.04, max: 1.2 }, 0.0045);
			TIPS.push(at.clone().add(localDir(head, V(0, -1, 0)).multiplyScalar(len + 0.006)));
		}
	}
	// ribbon leaves twisting up round the stem like blood drawn through water
	for (const [s, phi, len] of [[0.18, 0.6, 0.42], [0.36, 3.6, 0.34], [0.5, 2.2, 0.22]] as const)
		stemLeaf(
			k,
			stem,
			s,
			phi,
			0.4,
			{ len, wid: 0.06, shape: SHAPES.strap, twist: 2.4, bend: 0.7, curl: 1.4, ruffle: 0.006, seed: Math.round(s * 100), nu: 22, paint: petalPaint({ base: '#4a0410', tip: '#d02a3e', edge: '#ff5a6a', edgeK: 0.3, fadeFrom: 0.7 }) },
			'ribbon',
			{ ...LEAF, w: 5, bend: 0.2 },
			3
		);
	// drops fall from the beads; a plume of blood unfurls downwind of the cup
	k.emit({ tex: 'drop', n: 24, rate: 2.2, life: [0.9, 1.3], size: [0.012, 0.011], color: ['#c00a1c', '#7a0410'], alpha: 0.95, from: head, at: oneOf(TIPS, 0.002), lift: -5.5, drag: 0.15, fadeIn: 0.05, spin: 0 });
	k.emit({ tex: 'puff', n: 70, rate: 9, life: [2.5, 4], size: [0.04, 0.24], color: ['#b00c24', '#f0a8b4'], alpha: 0.38, from: head, at: oneOf(RIM, 0.02), lift: 0.06, drag: 1.1, swirl: 0.16 });
	return k.finish(head, 1.28);
}

/* ------------------------------------------------------------------ 오장육부살이꽃 Internal-Vernal */

function internalVernal(): THREE.Group {
	const k = new FlowerKit('flower-organ');
	const petal = std(k, 'petal', { roughness: 0.42, transparent: true, opacity: 0.9, emissive: '#ff6a10', emissiveIntensity: 0.2 });
	std(k, 'organ', { roughness: 0.35, clearcoat: 0.7, emissive: '#a02008', emissiveIntensity: 0.08 });
	std(k, 'vessel', { roughness: 0.4, clearcoat: 0.4, emissive: '#801808', emissiveIntensity: 0.05 });
	// a stem of six vessels braided together, splaying apart under the bloom
	const VES = ['#b8300f', '#e0601a', '#a01e0a', '#d04a14', '#c43c10', '#e87a24'];
	const stem = k.stem(pts([[0, 0, 0], [0.04, 0.2, 0], [-0.03, 0.42, 0.01], [0.0, 0.62, 0.02], [0.02, 0.76, 0.03]]), {
		n: 9,
		radius: () => 0.006,
		paint: stemPaint('#a02a0c', '#c8401a'),
		mat: 'vessel',
		bare: true,
		phys: STEM(5.5, 0.04),
		head: V(0.0, 0.8, 0.6),
		headPhys: { w: 5.5, zeta: 0.14, bend: 0.08, lever: 0.22 },
		strands: VES.map((c, i) => ({
			offset: (s: number) => {
				const rr = 0.0045 + 0.016 * smooth(0.82, 1, s) + 0.004 * (1 - smooth(0, 0.08, s));
				const a = (i / VES.length) * Math.PI * 2 + s * 10;
				return [Math.cos(a) * rr, Math.sin(a) * rr] as [number, number];
			},
			radius: (s: number) => 0.0026 - 0.0006 * s,
			paint: stemPaint(c, '#f08a30', '#7a1006', 1),
			mat: 'vessel'
		}))
	});
	const head = stem.tip;
	const RIM: THREE.Vector3[] = [];
	const membrane = (len: number): Omit<PetalOpts, 'seed'> => ({
		len,
		wid: len * 1.15,
		shape: SHAPES.round,
		cup: 0.45,
		ruffle: 0.012,
		ruffleN: 4,
		bend: -0.15,
		curl: -0.35,
		tear: 0.08,
		nu: 16,
		nv: 14,
		paint: petalPaint({ base: '#e24a14', tip: '#ffc23e', edge: '#ffe07a', edgeK: 0.5, pow: 0.6, veins: 16, vein: '#c02a0c', veinK: 0.6 })
	});
	ring(k, head, {
		n: 5,
		r0: 0.03,
		y0: 0.0,
		seed: 21,
		jitter: 0.4,
		alpha: (_i, r) => 1.05 + r() * 0.35,
		petal: (_i, r) => membrane(0.15 + r() * 0.04),
		mat: 'petal',
		phys: { ...PETAL, w: 10, bend: 0.1, lever: 0.1 },
		each: (_b, phi, o) => {
			if (towardUpperRight(head, phi) > 0.2) RIM.push(tipOf(phi, 1.2, 0.03, 0, o.len, 0.9));
		}
	});
	ring(k, head, { n: 3, r0: 0.022, y0: 0.01, phase: 0.6, seed: 23, alpha: (_i, r) => 0.7 + r() * 0.2, petal: (_i, r) => membrane(0.11 + r() * 0.02), mat: 'petal' });
	if (!RIM.length) RIM.push(V(0.05, 0.12, 0));
	// the organs: two lungs either side, the heart between them on a joint of its own that beats
	const spongy = (a: string, b: string) => (p: THREE.Vector3, _n: THREE.Vector3, out: RGBA) => mixInto(out, lin(a), lin(b), 0.5 + 0.5 * Math.sin(p.x * 900) * Math.sin(p.y * 700) * Math.sin(p.z * 800));
	for (const sx of [-1, 1]) {
		const g = blobGeo(0.04, [0.8, 1.35, 0.72], { lumps: 0.12, lumpN: 9, seed: 30 + sx, paint: spongy('#d2501e', '#f08a3e') });
		k.add('organ', g, head, new THREE.Matrix4().compose(V(sx * 0.052, 0.06, -0.012), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), sx * 0.18), new THREE.Vector3(1, 1, 1)));
	}
	const heart = k.bone(head, V(0.004, 0.058, 0.02), new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), 0.35));
	k.add('organ', blobGeo(0.032, [1, 1.25, 0.9], { lumps: 0.09, lumpN: 6, seed: 2, paint: (p, _n, out) => mixInto(out, lin('#a82410'), lin('#e0582a'), clamp(0.5 + p.x * 18 + p.y * 10, 0, 1)) }), heart);
	const vessel = (list: [number, number, number][], r: number, c: string) => k.add('vessel', tubeGeo(pts(list), (s) => r * (1 - s * 0.25), stemPaint(c, '#f07a30'), { radial: 8, rings: 14 }).geo, heart);
	vessel([[0.004, 0.026, 0], [0.008, 0.05, 0], [0.026, 0.062, -0.004], [0.04, 0.045, -0.01]], 0.0085, '#c03010');
	vessel([[-0.008, 0.024, 0.008], [-0.02, 0.048, 0.004], [-0.036, 0.054, -0.008]], 0.0068, '#b02a12');
	for (const [x, z] of [[0.012, -0.004], [0.02, -0.006], [0.028, -0.008]]) vessel([[x, 0.058, z], [x * 1.05, 0.072, z], [x * 1.1, 0.084, z - 0.004]], 0.0028, '#d04418');
	k.anims.push((t, _dt, fx) => {
		const ph = t % 0.92;
		const beat = Math.exp(-((ph - 0.05) ** 2) / 0.0016) + 0.6 * Math.exp(-((ph - 0.24) ** 2) / 0.0016);
		heart.scale.setScalar(1 + 0.075 * beat * (0.35 + 0.65 * fx));
		petal.emissiveIntensity = 0.16 + 0.1 * beat * fx;
	});
	// a flame-coloured breath rising off the upper petals
	k.emit({ tex: 'flame', add: true, n: 60, rate: 16, life: [0.7, 1.3], size: [0.05, 0.014], color: ['#ffd86a', '#ff4a0c'], alpha: 0.5, from: head, at: oneOf(RIM, 0.03), lift: 0.35, drag: 1.4, swirl: 0.12 });
	k.emit({ tex: 'puff', n: 30, rate: 4, life: [2, 3.2], size: [0.06, 0.2], color: ['#ffb04a', '#fff0d0'], alpha: 0.22, from: head, at: oneOf(RIM, 0.03), lift: 0.12, drag: 1, swirl: 0.2 });
	return k.finish(head, 1.06);
}

/* ------------------------------------------------------------------ 숨살이꽃 Breath-Undeath */

function breathUndeath(): THREE.Group {
	const k = new FlowerKit('flower-breath');
	std(k, 'petal', { roughness: 0.45, transparent: true, emissive: '#7cc8ff', emissiveIntensity: 0.1, physical: true, sheen: 0.4, sheenColor: '#d8f2ff' });
	std(k, 'eye', { roughness: 0.4, emissive: '#2050a0', emissiveIntensity: 0.1 });
	std(k, 'stem', { roughness: 0.45 });
	veil(k, 'wisp', { roughness: 0.5, emissive: '#a8dcf4', emissiveIntensity: 0.15 });
	const stem = k.stem(pts([[0, 0, 0], [0.03, 0.17, 0], [-0.025, 0.35, 0.01], [0.035, 0.54, 0.03], [0.0, 0.72, 0.05]]), {
		n: 9,
		radius: (s) => 0.0055 + 0.0015 * smooth(0.9, 1, s),
		paint: stemPaint('#2f7c8c', '#5aa6b6', '#8ed0dc', 2),
		mat: 'stem',
		phys: STEM(5, 0.05),
		head: V(-0.1, 0.78, 0.6),
		headPhys: { w: 5, zeta: 0.13, bend: 0.09, lever: 0.24 }
	});
	const head = stem.tip;
	const RIM: THREE.Vector3[] = [];
	// three rings of long rays, outer first so the nearer rays blend over them; every tip goes to air
	const rays = (len: number, wid: number) => (_i: number, r: () => number): Omit<PetalOpts, 'seed'> => ({
		len: len * (0.88 + r() * 0.24),
		wid,
		shape: SHAPES.ovate,
		cup: 0.35,
		twist: (r() - 0.5) * 1.4,
		curl: (r() > 0.5 ? 1 : -1) * (1 + r() * 1.4),
		bend: (r() - 0.4) * 0.5,
		ruffle: 0.004,
		tear: 0.15,
		nu: 16,
		nv: 6,
		paint: petalPaint({ base: '#e6f6ff', tip: '#2f9fe0', edge: '#62c0f2', edgeK: 0.45, pow: 0.55, veins: 6, vein: '#1f84c8', veinK: 0.35, fadeFrom: 0.74 })
	});
	const keep = (alpha: number) => (_b: THREE.Bone, phi: number, o: PetalOpts) => RIM.push(tipOf(phi, alpha, 0.02, 0, o.len, 0.95));
	ring(k, head, { n: 15, r0: 0.024, y0: -0.002, seed: 51, jitter: 0.3, alpha: (_i, r) => 1.45 + r() * 0.35, petal: rays(0.16, 0.042), mat: 'petal', phys: { ...PETAL, w: 9, bend: 0.14, lever: 0.1 }, segs: 2, each: keep(1.5) });
	ring(k, head, { n: 13, r0: 0.02, y0: 0.004, phase: 0.2, seed: 53, jitter: 0.3, alpha: (_i, r) => 1.1 + r() * 0.3, petal: rays(0.135, 0.04), mat: 'petal', phys: { ...PETAL, w: 11, bend: 0.12 }, each: keep(1.2) });
	ring(k, head, { n: 11, r0: 0.016, y0: 0.01, phase: 0.5, seed: 57, jitter: 0.3, alpha: (_i, r) => 0.72 + r() * 0.25, petal: rays(0.1, 0.036), mat: 'petal' });
	// the navy eye, ringed with gold
	k.add('eye', blobGeo(0.02, [1, 0.5, 1], { half: true, lumps: 0.08, lumpN: 13, seed: 2, paint: (p, _n, out) => mixInto(out, lin('#0c2c66'), lin('#1f66b2'), clamp(p.y * 60, 0, 1)) }), head, new THREE.Matrix4().makeTranslation(0, 0.012, 0));
	{
		const r = rng(3);
		for (let i = 0; i < 34; i++) {
			const a = (i / 34) * Math.PI * 2;
			const rr = 0.019 + r() * 0.005;
			k.add('eye', solid(new THREE.IcosahedronGeometry(0.0028, 0), r() > 0.3 ? '#d4a838' : '#a8781e'), head, new THREE.Matrix4().makeTranslation(Math.cos(a) * rr, 0.016 + r() * 0.003, Math.sin(a) * rr));
		}
	}
	// wisps of leaf that go up the stem like breath out of a mouth in the cold
	for (const [s, phi, len, curl] of [[0.12, 0.5, 0.3, 2.2], [0.26, 3.4, 0.26, -2.4], [0.42, 1.8, 0.22, 2.6], [0.58, 4.6, 0.18, -2]] as const)
		stemLeaf(
			k,
			stem,
			s,
			phi,
			0.55,
			{ len, wid: 0.028, shape: SHAPES.ribbon, twist: 1.6, bend: 0.4, curl, ruffle: 0.005, tear: 0.3, tearN: 11, seed: Math.round(s * 77), nu: 20, paint: petalPaint({ base: '#5ab0d4', tip: '#e2f6ff', fadeFrom: 0.45 }) },
			'wisp',
			{ ...LEAF, w: 4.5, bend: 0.3 },
			3
		);
	k.emit({ tex: 'puff', n: 60, rate: 8, life: [3, 4.6], size: [0.03, 0.16], color: ['#d4f0ff', '#ffffff'], alpha: 0.32, from: head, at: oneOf(RIM, 0.02), lift: 0.06, drag: 1, swirl: 0.26 });
	k.emit({ tex: 'spark', add: true, n: 24, rate: 4, life: [1.5, 3], size: [0.01, 0.003], color: ['#e8f8ff', '#7ccaf0'], alpha: 0.8, from: head, at: oneOf(RIM, 0.05), lift: 0.05, drag: 1, swirl: 0.15 });
	return k.finish(head, 1.14);
}

/* ------------------------------------------------------------------ 혼살이꽃 Soul-Whole */

function soulWhole(): THREE.Group {
	const k = new FlowerKit('flower-soul');
	std(k, 'petal', { roughness: 0.6, transparent: true, physical: true, sheen: 0.6, sheenColor: '#ffffff', emissive: '#e8f0ff', emissiveIntensity: 0.06 });
	std(k, 'stem', { roughness: 0.4, physical: true, sheen: 0.3, sheenColor: '#c8d4e4' });
	veil(k, 'ribbon', { roughness: 0.55, opacity: 0.95 });
	const stem = k.stem(pts([[0, 0, 0], [-0.05, 0.15, 0], [0.0, 0.32, 0.01], [0.05, 0.5, 0.02], [0.02, 0.66, 0.03], [-0.02, 0.74, 0.04]]), {
		n: 10,
		radius: (s) => 0.0062 - 0.0015 * s + 0.0018 * smooth(0.92, 1, s),
		paint: stemPaint('#2a3442', '#4b5a6c', '#7c8ca0', 2),
		mat: 'stem',
		phys: STEM(5, 0.05),
		head: V(-0.35, 0.85, 0.4),
		headPhys: { w: 5, zeta: 0.13, bend: 0.09, lever: 0.25 }
	});
	const head = stem.tip;
	const TOP: THREE.Vector3[] = [];
	// a loose parrot-tulip goblet, every petal frilled and torn; the upper ones fray into smoke
	ring(k, head, {
		n: 11,
		r0: 0.006,
		y0: 0.004,
		spiral: true,
		seed: 61,
		jitter: 0.2,
		alpha: (i, r) => 0.3 + (i / 10) * 0.55 + r() * 0.2,
		petal: (i, r) => {
			const up = i < 6;
			return {
				len: 0.14 + r() * 0.05,
				wid: 0.1 + r() * 0.035,
				shape: SHAPES.round,
				cup: 0.5,
				ruffle: 0.017,
				ruffleN: 7,
				tear: 0.5,
				tearN: 9,
				twist: (r() - 0.5) * 1.2,
				curl: (r() - 0.5) * 1.6,
				bend: 0.2,
				nu: 18,
				nv: 14,
				paint: petalPaint({ base: '#f4f2ec', tip: '#dde5ee', edge: '#7a90ae', edgeK: 0.8, pow: 1.3, veins: 10, vein: '#a8b6ca', veinK: 0.25, fadeFrom: up ? 0.66 : undefined })
			};
		},
		mat: 'petal',
		phys: { ...PETAL, w: 10, bend: 0.12, lever: 0.1 },
		each: (_b, phi, o, i) => {
			if (i < 7) TOP.push(tipOf(phi, 0.5, 0.006, 0.004, o.len, 0.85));
		}
	});
	// one long ribbon leaf that winds up beside the stem, and a short one opposite
	stemLeaf(k, stem, 0.06, 1.2, 0.3, { len: 0.6, wid: 0.058, shape: SHAPES.strap, twist: 2.8, bend: 0.4, curl: 0.9, ruffle: 0.004, seed: 4, nu: 26, paint: petalPaint({ base: '#3b4758', tip: '#e2e8f0', edge: '#ffffff', edgeK: 0.3, pow: 0.7, fadeFrom: 0.88 }) }, 'ribbon', { ...LEAF, w: 4, bend: 0.22 }, 4);
	stemLeaf(k, stem, 0.1, 4.2, 0.6, { len: 0.22, wid: 0.04, shape: SHAPES.strap, twist: 1.4, bend: 0.6, curl: -0.8, seed: 5, nu: 16, paint: petalPaint({ base: '#3b4758', tip: '#c8d2de', fadeFrom: 0.8 }) }, 'ribbon', { ...LEAF, w: 5, bend: 0.2 }, 2);
	k.emit({ tex: 'puff', n: 80, rate: 11, life: [3, 5], size: [0.05, 0.26], color: ['#b8c6da', '#f4f7fb'], alpha: 0.3, from: head, at: oneOf(TOP, 0.03), lift: 0.09, drag: 0.9, swirl: 0.22 });
	return k.finish(head, 1.28);
}

/* ------------------------------------------------------------------ 웃음웃을꽃 Laughing-Baffling */

function laughingBaffling(): THREE.Group {
	const k = new FlowerKit('flower-laugh');
	std(k, 'ray', { roughness: 0.5, physical: true, sheen: 0.4, sheenColor: '#fff2b0', emissive: '#ffb020', emissiveIntensity: 0.05 });
	const hot = std(k, 'hot', { roughness: 0.5, emissive: '#ff9a20', emissiveMap: edgeGlowTex(0.3, 0.5), emissiveIntensity: 0.5 });
	std(k, 'disc', { roughness: 0.8 });
	std(k, 'green', { roughness: 0.7 });
	k.glows.push({ mat: hot, base: 0.35, on: 2.2, flicker: 0.3 });
	const stem = k.stem(pts([[0, 0, 0], [0.02, 0.25, 0], [0.0, 0.5, 0.01], [-0.04, 0.75, 0.03], [-0.055, 0.93, 0.06]]), {
		n: 10,
		radius: (s) => 0.015 - 0.004 * s + 0.007 * smooth(0.9, 1, s),
		paint: (s, a, out) => {
			mixInto(out, lin('#56622a'), lin('#8a7a32'), s);
			const hair = Math.pow(Math.abs(Math.sin(a * 40 + s * 300)), 30);
			mixInto(out, [out[0], out[1], out[2]], lin('#c8c890'), hair * 0.5);
		},
		mat: 'green',
		phys: STEM(5, 0.03),
		head: V(0.15, 0.6, 0.8),
		headPhys: { w: 4.6, zeta: 0.15, bend: 0.06, lever: 0.3 }
	});
	const head = stem.tip;
	// the disc of florets, domed, dark at the eye
	k.add(
		'disc',
		discGeo(0.1, 0.014, (r, _th, out) => {
			if (r < 0.35) mixInto(out, lin('#3a1806'), lin('#6a2c0a'), r / 0.35);
			else mixInto(out, lin('#8a3a0c'), lin('#d0701a'), (r - 0.35) / 0.65);
		}),
		head,
		new THREE.Matrix4().makeTranslation(0, 0.012, 0)
	);
	const HOT: THREE.Vector3[] = [];
	const ray = (len: number, wid: number) => (_i: number, r: () => number): Omit<PetalOpts, 'seed'> => ({
		len: len * (0.9 + r() * 0.2),
		wid,
		shape: SHAPES.lance,
		keel: 0.25,
		cup: 0.12,
		twist: (r() - 0.5) * 0.7,
		bend: (r() - 0.6) * 0.35,
		curl: (r() - 0.5) * 0.8,
		ruffle: 0.002,
		nu: 12,
		nv: 6,
		paint: petalPaint({ base: '#e48a16', tip: '#ffd23e', edge: '#ffe47a', edgeK: 0.3, pow: 0.7, veins: 10, vein: '#cc7410', veinK: 0.3 })
	});
	const burning = (phi: number) => towardUpperRight(head, phi) > 0.35;
	const mark = (alpha: number) => (_b: THREE.Bone, phi: number, o: PetalOpts) => {
		if (burning(phi)) HOT.push(tipOf(phi, alpha, 0.096, 0.008, o.len, 0.8));
	};
	ring(k, head, { n: 21, r0: 0.096, y0: 0.006, seed: 71, alpha: (_i, r) => 1.45 + r() * 0.2, petal: ray(0.15, 0.042), mat: (_i, phi) => (burning(phi) ? 'hot' : 'ray'), each: mark(1.5) });
	ring(k, head, { n: 21, r0: 0.094, y0: 0.009, seed: 73, phase: Math.PI / 21, alpha: (_i, r) => 1.3 + r() * 0.15, petal: ray(0.13, 0.04), mat: (_i, phi) => (burning(phi) ? 'hot' : 'ray'), each: mark(1.3) });
	ring(k, head, { n: 13, r0: 0.09, y0: 0.012, seed: 75, alpha: (_i, r) => 1.0 + r() * 0.2, petal: ray(0.075, 0.03), mat: (_i, phi) => (burning(phi) ? 'hot' : 'ray') });
	// green bracts behind the head
	ring(k, head, {
		n: 20,
		r0: 0.07,
		y0: -0.012,
		seed: 77,
		alpha: (_i, r) => 1.8 + r() * 0.25,
		petal: (_i, r) => ({ len: 0.05 + r() * 0.02, wid: 0.024, shape: SHAPES.lance, keel: 0.3, curl: -0.6, nu: 8, nv: 4, paint: petalPaint({ base: '#3a4818', tip: '#7a8a3a', edge: '#8a9a48', edgeK: 0.3 }) }),
		mat: 'green',
		phys: { ...PETAL, w: 18, bend: 0.05 }
	});
	k.add('green', blobGeo(0.075, [1, 0.35, 1], { half: true, seed: 3, paint: (_p, _n, out) => mixInto(out, lin('#4a5a20'), lin('#4a5a20'), 0) }), head, new THREE.Matrix4().makeRotationX(Math.PI).setPosition(0, 0.004, 0));
	// three broad heart-shaped leaves on long stalks
	for (const [s, phi, len] of [[0.34, 0.8, 0.2], [0.55, 3.6, 0.19], [0.74, 1.9, 0.15]] as const)
		stemLeaf(
			k,
			stem,
			s,
			phi,
			1.05,
			{ len, wid: len * 0.85, shape: SHAPES.cordate, keel: 0.15, cup: -0.1, bend: -0.6, curl: -0.4, ruffle: 0.006, seed: Math.round(s * 31), nu: 14, nv: 10, paint: petalPaint({ base: '#3f4e1c', tip: '#66722a', edge: '#34401a', edgeK: 0.3, veins: 10, vein: '#8a9a4a', veinK: 0.4 }) },
			'green',
			{ ...LEAF, w: 6.5, bend: 0.2, lever: 0.18 },
			1,
			{ len: 0.07, r: 0.0035, color: '#5c6a26' }
		);
	if (!HOT.length) HOT.push(V(0.1, 0.05, 0));
	k.emit({ tex: 'flame', add: true, n: 110, rate: 40, life: [0.4, 0.85], size: [0.075, 0.02], color: ['#fff2a8', '#ff4a08'], alpha: 0.72, from: head, at: oneOf(HOT, 0.03), lift: 0.6, drag: 2, swirl: 0.12, spin: 0.2 });
	k.emit({ tex: 'spark', add: true, n: 30, rate: 6, life: [1, 2], size: [0.012, 0.004], color: ['#ffe07a', '#ff6010'], alpha: 0.9, from: head, at: oneOf(HOT, 0.04), lift: 0.28, drag: 1, swirl: 0.2 });
	return k.finish(head, 1.04);
}

/* ------------------------------------------------------------------ 울음울꽃 Crying-Dying */

function cryingDying(): THREE.Group {
	const k = new FlowerKit('flower-cry');
	std(k, 'petal', { roughness: 0.45, physical: true, sheen: 0.55, sheenColor: '#9ff0ff', emissive: '#1aa8c0', emissiveIntensity: 0.1 });
	const beard = std(k, 'beard', { roughness: 0.6, emissive: '#5ff6ff', emissiveIntensity: 1.2 });
	std(k, 'leaf', { roughness: 0.55, physical: true, sheen: 0.3, sheenColor: '#4a8a8a' });
	k.glows.push({ mat: beard, base: 0.5, on: 2.4, flicker: 0.12 });
	const stem = k.stem(pts([[0, 0, 0], [0.012, 0.2, 0], [-0.01, 0.42, 0.01], [0.0, 0.62, 0.02], [0.0, 0.76, 0.03]]), {
		n: 9,
		radius: (s) => 0.0075 + 0.002 * smooth(0.9, 1, s),
		paint: stemPaint('#0e2e32', '#1a5258'),
		mat: 'leaf',
		phys: STEM(5.5, 0.04),
		head: V(0, 1, 0.16),
		headPhys: { w: 5.5, zeta: 0.14, bend: 0.07, lever: 0.25 }
	});
	const head = stem.tip;
	// sword leaves from the foot, keeled and arching away
	{
		const r = rng(19);
		for (let i = 0; i < 6; i++) {
			const phi = (i / 6) * Math.PI * 2 + r() * 0.5;
			k.blade(
				k.rootBone,
				outward(phi, 0.008, 0.005),
				petalTurn(phi, 0.18 + r() * 0.3),
				{ len: 0.42 + r() * 0.22, wid: 0.034, shape: SHAPES.strap, keel: 0.45, bend: -0.5 - r() * 0.6, twist: (r() - 0.5) * 0.8, seed: 80 + i, nu: 20, nv: 4, paint: petalPaint({ base: '#0a2628', tip: '#1e4a4c', edge: '#3c6c6c', edgeK: 0.3, veins: 4, vein: '#2a5454', veinK: 0.3 }) },
				'leaf',
				{ ...LEAF, w: 5, bend: 0.12, lever: 0.25 },
				3
			);
		}
	}
	// two spathes clasping the stem under the flower
	ring(k, head, { n: 2, r0: 0.004, y0: -0.03, phase: 0.3, seed: 85, alpha: () => 0.25, petal: () => ({ len: 0.07, wid: 0.026, shape: SHAPES.lance, cup: 0.7, nu: 8, paint: petalPaint({ base: '#0e3438', tip: '#2a6064' }) }), mat: 'leaf' });
	const iris = (base: string, tip: string, edge: string) => petalPaint({ base, tip, edge, edgeK: 0.55, pow: 0.7, veins: 12, vein: '#0a4250', veinK: 0.4 });
	// three standards arching inward over the heart
	ring(k, head, {
		n: 3,
		r0: 0.008,
		y0: 0.02,
		seed: 87,
		alpha: () => 0.24,
		petal: (_i, r) => ({ len: 0.13 + r() * 0.015, wid: 0.1, shape: SHAPES.round, cup: 0.9, bend: 1.15, ruffle: 0.011, ruffleN: 5, tear: 0.12, nu: 16, nv: 12, paint: iris('#0c5868', '#2aa8c2', '#62dcf0') }),
		mat: 'petal'
	});
	// three falls spreading and drooping, torn at the tips, each with a glowing beard
	const FALLS: THREE.Vector3[] = [];
	const BEARDS: THREE.Vector3[] = [];
	ring(k, head, {
		n: 3,
		r0: 0.012,
		y0: 0.01,
		phase: Math.PI / 3,
		seed: 89,
		alpha: () => 1.15,
		petal: (_i, r) => ({ len: 0.17 + r() * 0.02, wid: 0.11, shape: SHAPES.ovate, cup: 0.3, bend: -1.7, curl: -0.4, tear: 0.4, tearN: 6, ruffle: 0.008, nu: 18, nv: 12, paint: iris('#0a4654', '#1a8ea6', '#4ad2ea') }),
		mat: 'petal',
		segs: 3,
		phys: { ...PETAL, w: 8, bend: 0.12, lever: 0.1 },
		each: (b, phi, o) => {
			const { geo } = tubeGeo(pts([[0, 0.012, 0.006], [0, 0.04, 0.012], [0, 0.065, 0.01]]), (s) => 0.0045 * (1 - s * 0.4), (_s, _a, out) => mixInto(out, lin('#bffcff'), lin('#5ff0ff'), _s), { radial: 6, rings: 10 });
			k.add('beard', geo, b);
			BEARDS.push(tipOf(phi, 1.15, 0.012, 0.01, 0.04));
			// where the fall's tip hangs, roughly: out and down from the head
			FALLS.push(outward(phi, 0.012 + o.len * 0.6, 0.01 - o.len * 0.35));
		}
	});
	// three style arms over the falls
	ring(k, head, { n: 3, r0: 0.006, y0: 0.022, phase: Math.PI / 3, seed: 91, alpha: () => 0.85, petal: () => ({ len: 0.065, wid: 0.024, shape: SHAPES.lance, bend: 0.5, cup: 0.4, nu: 8, paint: petalPaint({ base: '#4ec0d6', tip: '#c4f6ff' }) }), mat: 'petal' });
	haloSprite(k, head, '#6fe6ff', 0.42, 0.3, V(0, 0.05, 0));
	k.emit({ tex: 'spark', add: true, n: 50, rate: 10, life: [1.2, 2.4], size: [0.012, 0.004], color: ['#bff8ff', '#2ab0e0'], alpha: 0.9, from: head, at: oneOf(BEARDS, 0.04), lift: 0.08, drag: 1, swirl: 0.2 });
	k.emit({ tex: 'drop', n: 14, rate: 1.4, life: [0.9, 1.3], size: [0.0095, 0.009], color: ['#c8f6ff', '#6ccfe8'], alpha: 0.85, from: head, at: oneOf(FALLS, 0.01), lift: -5.5, drag: 0.15, fadeIn: 0.05, spin: 0 });
	return k.finish(head, 1.18);
}

/* ------------------------------------------------------------------ 싸움싸울꽃 Fighting-Inciting */

function fightingInciting(): THREE.Group {
	const k = new FlowerKit('flower-fight');
	const petal = std(k, 'petal', { roughness: 0.62, sheen: 0.5, sheenColor: '#ffc890', emissive: '#ff5a10', emissiveIntensity: 0.04 });
	std(k, 'stem', { roughness: 0.6 });
	k.glows.push({ mat: petal, base: 0.03, on: 0.16, flicker: 0.5 });
	const stem = k.stem(pts([[0, 0, 0], [0.0, 0.2, 0], [-0.02, 0.42, 0.01], [0.012, 0.6, 0.02], [0.02, 0.72, 0.04]]), {
		n: 9,
		radius: (s) => 0.0065 - 0.001 * s + 0.003 * smooth(0.9, 1, s),
		paint: stemPaint('#4a2010', '#7a3a1a', '#a85a2a', 2),
		mat: 'stem',
		phys: STEM(5.5, 0.04),
		head: V(0.1, 0.78, 0.62),
		headPhys: { w: 5, zeta: 0.14, bend: 0.06, lever: 0.25 }
	});
	const head = stem.tip;
	// the snapped twig
	{
		const base = stem.at(0.66);
		base.bone.updateWorldMatrix(true, false);
		const from = base.bone.localToWorld(base.pos.clone());
		const twig = k.stem([from, from.clone().add(V(-0.025, 0.03, 0.004)), from.clone().add(V(-0.045, 0.06, 0.006))], {
			n: 2,
			radius: (s) => 0.0042 - s * 0.001,
			paint: stemPaint('#5a2a14', '#6a3418'),
			mat: 'stem',
			parent: base.bone,
			phys: () => ({ w: 12, bend: 0.03, lever: 0.05 })
		});
		k.add('stem', solid(new THREE.ConeGeometry(0.0032, 0.008, 5).translate(0.001, 0.004, 0), '#c89a68'), twig.tip);
	}
	ring(k, head, { n: 5, r0: 0.012, y0: -0.004, seed: 99, alpha: (_i, r) => 1.7 + r() * 0.3, petal: () => ({ len: 0.035, wid: 0.022, shape: SHAPES.ovate, cup: 0.5, nu: 6, paint: petalPaint({ base: '#4a3010', tip: '#6a4a1a' }) }), mat: 'stem' });
	// a bomb of crumpled petals, darkest in the folds, scorched gold at the margins
	const n = 48;
	const TOP: THREE.Vector3[] = [];
	ring(k, head, {
		n,
		r0: (i) => lerp(0.004, 0.03, i / (n - 1)),
		y0: (i) => lerp(0.05, 0.0, i / (n - 1)),
		spiral: true,
		seed: 101,
		jitter: 0.2,
		alpha: (i) => lerp(0.15, 1.5, Math.pow(i / (n - 1), 1.15)),
		petal: (i, r) => {
			const t = i / (n - 1);
			return {
				len: lerp(0.05, 0.12, Math.pow(t, 0.7)),
				wid: lerp(0.05, 0.11, t),
				shape: SHAPES.round,
				cup: lerp(1.05, 0.45, t),
				ruffle: 0.008,
				ruffleN: 6,
				tear: 0.18,
				tearN: 8,
				twist: (r() - 0.5) * 1.1,
				bend: lerp(0.85, -0.1, t),
				curl: (r() - 0.6) * 0.8,
				nu: 12,
				nv: 10,
				paint: petalPaint({ base: '#240602', tip: '#7e2e10', edge: '#c8783a', edgeK: 0.45, pow: 0.9, veins: 12, vein: '#3e1004', veinK: 0.4 })
			};
		},
		mat: 'petal',
		phys: { ...PETAL, w: 13, bend: 0.06 },
		each: (_b, phi, o, i) => {
			const t = i / (n - 1);
			if (t < 0.5) TOP.push(tipOf(phi, lerp(0.15, 1.5, t), lerp(0.004, 0.03, t), lerp(0.05, 0, t), o.len, 0.9));
		}
	});
	k.emit({ tex: 'puff', n: 90, rate: 13, life: [3, 5], size: [0.06, 0.3], color: ['#7a3a1a', '#e8cbb0'], alpha: 0.32, from: head, at: oneOf(TOP, 0.04), lift: 0.1, drag: 0.9, swirl: 0.26 });
	k.emit({ tex: 'spark', add: true, n: 24, rate: 4, life: [1, 2], size: [0.01, 0.003], color: ['#ffb050', '#ff5010'], alpha: 0.9, from: head, at: oneOf(TOP, 0.04), lift: 0.2, drag: 1, swirl: 0.2 });
	return k.finish(head, 1.24);
}

/* ------------------------------------------------------------------ 불붙을꽃 Burning-Yearning */

function burningYearning(): THREE.Group {
	const k = new FlowerKit('flower-flame');
	const hot = std(k, 'petal', { roughness: 0.5, emissive: '#ff6a14', emissiveMap: edgeGlowTex(0.8, 0.8), emissiveIntensity: 0.5 });
	std(k, 'stem', { roughness: 0.55 });
	k.glows.push({ mat: hot, base: 0.2, on: 1.4, flicker: 0.35 });
	const stem = k.stem(pts([[0, 0, 0], [0.03, 0.22, 0], [0.0, 0.45, 0.01], [-0.03, 0.62, 0.02], [-0.04, 0.74, 0.04]]), {
		n: 9,
		radius: (s) => 0.0062 - 0.001 * s + 0.0025 * smooth(0.9, 1, s),
		paint: stemPaint('#4a1206', '#8a2a0c', '#c84a14', 2),
		mat: 'stem',
		phys: STEM(5.5, 0.04),
		head: V(-0.05, 0.75, 0.66),
		headPhys: { w: 5.5, zeta: 0.14, bend: 0.07, lever: 0.22 }
	});
	const head = stem.tip;
	for (const [s, phi] of [[0.14, 0.2], [0.3, 2.4], [0.46, 4.1], [0.6, 1.1], [0.78, 3.2]]) thorn(k, stem, s, phi, 0.011, 'stem');
	ring(k, head, { n: 5, r0: 0.01, y0: -0.002, seed: 111, alpha: (_i, r) => 1.85 + r() * 0.3, petal: (_i, r) => ({ len: 0.05 + r() * 0.015, wid: 0.014, shape: SHAPES.lance, tear: 0.4, curl: -0.8, twist: r() - 0.5, nu: 8, paint: petalPaint({ base: '#3a1406', tip: '#6a2a0a' }) }), mat: 'stem' });
	// an open rose: spiral petals cupped at the heart, the outer ones rolled back, every margin alight
	const n = 24;
	const RIM: THREE.Vector3[] = [];
	ring(k, head, {
		n,
		r0: (i) => lerp(0.003, 0.022, i / (n - 1)),
		y0: (i) => lerp(0.035, 0.006, i / (n - 1)),
		spiral: true,
		seed: 113,
		jitter: 0.12,
		alpha: (i) => lerp(0.22, 1.42, Math.pow(i / (n - 1), 1.1)),
		petal: (i, r) => {
			const t = i / (n - 1);
			return {
				len: lerp(0.05, 0.11, t),
				wid: lerp(0.06, 0.12, t),
				shape: SHAPES.round,
				cup: lerp(1.15, 0.5, t),
				roll: t > 0.45 ? (t - 0.45) * 1.4 : 0,
				bend: lerp(0.4, -0.15, t),
				curl: t > 0.6 ? -0.5 : 0.2,
				ruffle: 0.004,
				tear: 0.1,
				twist: (r() - 0.5) * 0.3,
				nu: 14,
				nv: 10,
				paint: petalPaint({ base: '#280202', tip: '#a8160a', edge: '#e8501a', edgeK: 0.35, pow: 0.9, veins: 10, vein: '#4a0604', veinK: 0.3 })
			};
		},
		mat: 'petal',
		each: (_b, phi, o, i) => {
			const t = i / (n - 1);
			RIM.push(tipOf(phi, lerp(0.22, 1.42, t), lerp(0.003, 0.022, t), lerp(0.035, 0.006, t), o.len, 0.92));
		}
	});
	k.emit({ tex: 'flame', add: true, n: 140, rate: 56, life: [0.35, 0.8], size: [0.085, 0.022], color: ['#fff2b0', '#ff3a06'], alpha: 0.68, from: head, at: oneOf(RIM, 0.012), lift: 0.6, drag: 2, swirl: 0.1, spin: 0.2 });
	k.emit({ tex: 'puff', n: 60, rate: 8, life: [2.5, 4], size: [0.05, 0.22], color: ['#e8823a', '#f8e2cc'], alpha: 0.26, from: head, at: oneOf(RIM, 0.02), lift: 0.12, drag: 0.9, swirl: 0.3 });
	k.emit({ tex: 'spark', add: true, n: 30, rate: 6, life: [1, 2], size: [0.01, 0.003], color: ['#ffd070', '#ff4a08'], alpha: 0.9, from: head, at: oneOf(RIM, 0.03), lift: 0.3, drag: 1, swirl: 0.25 });
	return k.finish(head, 1.28);
}

/* ------------------------------------------------------------------ 부자될꽃 Wealthy-Healthy */

let coinShape: THREE.ExtrudeGeometry | null = null;
/** A Kaiyuan Tongbao, the cash coin of Tang from 621: round, a square hole, a raised rim, unit radius. */
function coinGeo(): THREE.BufferGeometry {
	if (!coinShape) {
		const s = new THREE.Shape();
		s.absarc(0, 0, 1, 0, Math.PI * 2, false);
		const h = new THREE.Path();
		const q = 0.3;
		h.moveTo(-q, -q);
		h.lineTo(-q, q);
		h.lineTo(q, q);
		h.lineTo(q, -q);
		h.lineTo(-q, -q);
		s.holes.push(h);
		coinShape = new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.03, bevelSegments: 1, curveSegments: 28 });
		coinShape.translate(0, 0, -0.03);
	}
	return coinShape.clone();
}

function coinFace(): THREE.CanvasTexture {
	const s = 256;
	const c = document.createElement('canvas');
	c.width = c.height = s;
	const g = c.getContext('2d')!;
	g.fillStyle = '#5a5a5a';
	g.fillRect(0, 0, s, s);
	g.strokeStyle = '#ffffff';
	g.lineWidth = 14;
	g.beginPath();
	g.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2);
	g.stroke();
	g.lineWidth = 8;
	g.strokeRect(s / 2 - s * 0.17, s / 2 - s * 0.17, s * 0.34, s * 0.34);
	g.fillStyle = '#e8e8e8';
	g.font = `bold ${s * 0.2}px serif`;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	// read top, bottom, right, left: 開元通寶
	g.fillText('開', s / 2, s * 0.2);
	g.fillText('元', s / 2, s * 0.8);
	g.fillText('通', s * 0.8, s / 2);
	g.fillText('寶', s * 0.2, s / 2);
	const t = new THREE.CanvasTexture(c);
	t.repeat.set(0.5, 0.5);
	t.offset.set(0.5, 0.5);
	t.userData.owned = true;
	return t;
}

function wealthyHealthy(): THREE.Group {
	const k = new FlowerKit('flower-rich');
	std(k, 'gold', { color: '#ffffff', metalness: 1, roughness: 0.3 });
	std(k, 'coin', { color: '#ffffff', metalness: 1, roughness: 0.26, bumpMap: coinFace(), bumpScale: 3 });
	const GOLD = (s: number, _a: number, out: RGBA) => mixInto(out, lin('#c08420'), lin('#f0c048'), s);
	const stem = k.stem(pts([[0, 0, 0], [0.012, 0.2, 0], [-0.01, 0.42, 0.01], [0.0, 0.6, 0.02], [0.012, 0.7, 0.03]]), {
		n: 8,
		radius: (s) => 0.0072 - 0.001 * s + 0.003 * smooth(0.9, 1, s),
		paint: GOLD,
		mat: 'gold',
		phys: STEM(5.5, 0.03),
		head: V(0, 0.82, 0.57),
		headPhys: { w: 5, zeta: 0.15, bend: 0.06, lever: 0.25 }
	});
	const head = stem.tip;
	stemLeaf(k, stem, 0.38, 2.2, 0.95, { len: 0.12, wid: 0.06, shape: SHAPES.ovate, keel: 0.25, bend: -0.3, curl: 0.4, ruffle: 0.004, seed: 3, nu: 12, paint: petalPaint({ base: '#b07a1c', tip: '#f0c24c', edge: '#ffe08a', edgeK: 0.3, veins: 8, vein: '#8a5a10', veinK: 0.4 }) }, 'gold');
	const goldPetal = petalPaint({ base: '#a86e16', tip: '#f4c650', edge: '#fff0a0', edgeK: 0.45, pow: 0.6 });
	// the outer ring of gold petals, then three rings of coins, then a closed gold bud
	ring(k, head, { n: 14, r0: 0.045, y0: -0.006, seed: 121, alpha: (_i, r) => 1.55 + r() * 0.2, petal: (_i, r) => ({ len: 0.095 + r() * 0.015, wid: 0.075, shape: SHAPES.round, cup: 0.5, bend: -0.2, ruffle: 0.004, nu: 12, nv: 8, paint: goldPetal }), mat: 'gold' });
	const COINS: THREE.Vector3[] = [];
	const coins = (n: number, r0: number, y0: number, alpha: number, R: number, seed: number) => {
		const r = rng(seed);
		for (let i = 0; i < n; i++) {
			const phi = (i / n) * Math.PI * 2 + (seed % 7) * 0.13 + (r() - 0.5) * 0.15;
			const a = alpha + (r() - 0.5) * 0.15;
			const b = k.bone(head, outward(phi, r0, y0), petalTurn(phi, a, (r() - 0.5) * 0.5), { w: 20 + r() * 6, zeta: 0.08, bend: 0.06, lever: 0.04, max: 0.5 });
			const g = coinGeo();
			const rr = R * (0.92 + r() * 0.16);
			g.scale(rr, rr, rr);
			g.translate(0, rr * 0.95, 0);
			const c: RGBA = [1, 1, 1, 1];
			GOLD(0.6 + r() * 0.4, 0, c);
			const col = new Float32Array(g.attributes.position.count * 4);
			for (let j = 0; j < col.length; j += 4) col.set(c, j);
			g.setAttribute('color', new THREE.BufferAttribute(col, 4));
			k.add('coin', g, b);
			COINS.push(tipOf(phi, a, r0, y0, rr * 1.9, 1));
		}
	};
	coins(16, 0.04, 0.0, 1.25, 0.033, 131);
	coins(13, 0.03, 0.012, 0.95, 0.029, 137);
	coins(10, 0.02, 0.022, 0.6, 0.025, 139);
	ring(k, head, {
		n: 11,
		r0: 0,
		y0: 0.035,
		spiral: true,
		seed: 141,
		alpha: (i) => 0.12 + (i / 10) * 0.45,
		petal: (i) => ({ len: 0.03 + i * 0.002, wid: 0.032, shape: SHAPES.round, cup: 1.25, bend: 0.9, nu: 8, nv: 6, paint: goldPetal }),
		mat: 'gold',
		phys: null
	});
	haloSprite(k, head, '#ffd860', 0.75, 0.45, V(0, 0.02, -0.03));
	k.emit({ tex: 'spark', add: true, n: 40, rate: 9, life: [0.6, 1.4], size: [0.022, 0.002], color: ['#fff8d0', '#ffd040'], alpha: 0.95, from: head, at: oneOf(COINS, 0.01), lift: 0.02, drag: 0.6, swirl: 0.02, spin: 1.5 });
	return k.finish(head, 1.2);
}

/* ------------------------------------------------------------------ 선심꽃 Kind-Mind */

function kindMind(): THREE.Group {
	const k = new FlowerKit('flower-kind');
	const flame = std(k, 'flame', { roughness: 0.6, transparent: true, emissive: '#ff5a00', emissiveIntensity: 0.4 });
	std(k, 'black', { roughness: 0.35, physical: true, clearcoat: 0.4 });
	k.material('fibre', new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
	k.glows.push({ mat: flame, base: 0.3, on: 0.95, flicker: 0.2 });
	const black = (s: number, a: number, out: RGBA) => mixInto(out, lin('#060606'), lin('#1c1a1a'), 0.5 + 0.5 * Math.sin(a * 6.28 * 2 + s * 4));
	const stem = k.stem(pts([[0, 0, 0], [0.02, 0.2, 0], [0.05, 0.42, 0.01], [0.03, 0.6, 0.02], [0.0, 0.72, 0.04]]), {
		n: 9,
		radius: () => 0.004,
		paint: black,
		mat: 'black',
		bare: true,
		phys: STEM(5.5, 0.045),
		head: V(-0.12, 0.95, 0.3),
		headPhys: { w: 5, zeta: 0.14, bend: 0.08, lever: 0.24 },
		strands: [0, Math.PI].map((p0) => ({ offset: (s: number) => [Math.cos(p0 + s * 7) * 0.0026, Math.sin(p0 + s * 7) * 0.0026] as [number, number], radius: (s: number) => 0.0034 - 0.0008 * s, paint: black, mat: 'black' }))
	});
	const head = stem.tip;
	// a black calyx, feathery and spiked, splaying up round the base of the flame
	ring(k, head, {
		n: 16,
		r0: 0.01,
		y0: -0.004,
		seed: 151,
		jitter: 0.4,
		alpha: (_i, r) => 0.55 + r() * 0.5,
		petal: (_i, r) => ({ len: 0.05 + r() * 0.035, wid: 0.013, shape: SHAPES.lance, tear: 0.55, tearN: 6, curl: 0.4 + r() * 0.6, twist: (r() - 0.5) * 1.2, nu: 10, nv: 4, paint: petalPaint({ base: '#050505', tip: '#2a2622' }) }),
		mat: 'black',
		phys: { ...PETAL, w: 12 }
	});
	// two lobes of flame that make a heart, glowing gold at the root, with loose fibres of fire
	const EDGE: THREE.Vector3[] = [];
	const face = V(0, 0.15, 1);
	for (const sx of [-1, 1]) {
		const dir = V(sx * Math.sin(0.62), Math.cos(0.62), 0.1);
		const lobe = k.bone(head, V(sx * 0.006, 0.01, 0), localTurn(head, frameTurn(dir, face)), { w: 7, zeta: 0.12, bend: 0.12, lever: 0.1 });
		const o: PetalOpts = { len: 0.19, wid: 0.15, shape: SHAPES.lobe, cup: 0.22, bend: 0.18, roll: -0.1, ruffle: 0.012, ruffleN: 6, tear: 0.22, tearN: 12, twist: sx * -0.25, seed: 160 + sx, nu: 18, nv: 14, paint: petalPaint({ base: '#ffd21e', tip: '#ff5a00', edge: '#ff7414', edgeK: 0.4, pow: 0.45, fadeFrom: 0.88 }) };
		k.add('flame', petalGeo(o), lobe);
		const r = rng(170 + sx);
		for (let i = 0; i < 12; i++) {
			const v = (r() - 0.5) * 1.7;
			const L = 0.12 + r() * 0.1;
			const { geo } = tubeGeo(
				pts([[0, 0.01, 0.006], [v * 0.03, L * 0.5, 0.014 + r() * 0.01], [v * 0.08 + sx * 0.01, L, 0.01 + r() * 0.02], [v * 0.11 + sx * r() * 0.03, L * 1.12, r() * 0.02]]),
				(s) => 0.0013 * (1 - s * 0.7),
				(s, _a, out) => mixInto(out, lin('#ffb43a'), lin('#e8500c'), s, 1 - s * 0.6),
				{ radial: 3, rings: 12 }
			);
			k.add('fibre', geo, lobe);
			EDGE.push(V(sx * 0.07 + v * 0.03, 0.12 + r() * 0.06, 0.02));
		}
	}
	k.emit({ tex: 'flame', add: true, n: 40, rate: 12, life: [0.5, 0.9], size: [0.05, 0.016], color: ['#ffc040', '#ff4a10'], alpha: 0.32, from: head, at: oneOf(EDGE, 0.04), lift: 0.3, drag: 1.5, swirl: 0.1 });
	k.emit({ tex: 'spark', add: true, n: 40, rate: 8, life: [1, 2], size: [0.012, 0.004], color: ['#ffd060', '#ff5010'], alpha: 0.9, from: head, at: oneOf(EDGE, 0.06), lift: 0.22, drag: 1, swirl: 0.2 });
	return k.finish(head, 1.18);
}

/* ------------------------------------------------------------------ 수레멸망악심꽃 Ruin-Human */

function ruinHuman(): THREE.Group {
	const k = new FlowerKit('flower-ghoul');
	const petal = std(k, 'petal', { roughness: 0.5, physical: true, sheen: 0.6, sheenColor: '#ff6a9a', emissive: '#e0306a', emissiveIntensity: 0.08 });
	std(k, 'black', { roughness: 0.38, physical: true, clearcoat: 0.4 });
	std(k, 'core', { roughness: 0.4, emissive: '#ff2a6a', emissiveIntensity: 0.8 });
	k.glows.push({ mat: petal, base: 0.05, on: 0.28, flicker: 0.15 });
	const stem = k.stem(pts([[0, 0, 0], [-0.012, 0.2, 0], [0.01, 0.37, 0.01], [0.034, 0.42, 0.012], [0.02, 0.6, 0.02], [0.0, 0.72, 0.03]]), {
		n: 10,
		radius: (s) => 0.005 + 0.0015 * Math.exp(-((s - 0.55) ** 2) / 0.0008) + 0.0025 * smooth(0.9, 1, s),
		paint: stemPaint('#0c0608', '#1e0a12', '#5a0a2a', 2),
		mat: 'black',
		phys: STEM(5.5, 0.04),
		head: V(0, 1, 0.22),
		headPhys: { w: 5, zeta: 0.14, bend: 0.07, lever: 0.24 }
	});
	const head = stem.tip;
	for (const [s, phi] of [[0.25, 1.1], [0.47, 4], [0.7, 2.4]]) thorn(k, stem, s, phi, 0.008, 'black');
	ring(k, head, { n: 5, r0: 0.01, y0: -0.004, seed: 181, alpha: (_i, r) => 0.9 + r() * 0.4, petal: () => ({ len: 0.05, wid: 0.026, shape: SHAPES.lance, cup: 0.35, curl: -0.4, nu: 8, paint: petalPaint({ base: '#0e0408', tip: '#3a0a1c' }) }), mat: 'black', phys: { ...PETAL, w: 14 } });
	// a heart of two dark lobes cupped forward, a third petal before them, a light burning inside
	const face = V(0, 0.2, 1);
	const SMOKE: THREE.Vector3[] = [];
	const dark = petalPaint({ base: '#b0164c', tip: '#2a020e', edge: '#120106', edgeK: 0.85, pow: 0.4, veins: 10, vein: '#140006', veinK: 0.35, throat: '#ff4a86', throatTo: 0.18 });
	for (const sx of [-1, 1]) {
		const dir = V(sx * Math.sin(0.58), Math.cos(0.58), -0.05);
		const lobe = k.bone(head, V(sx * 0.004, 0.012, -0.004), localTurn(head, frameTurn(dir, face)), { w: 8, zeta: 0.12, bend: 0.1, lever: 0.08 });
		k.add('petal', petalGeo({ len: 0.12, wid: 0.1, shape: SHAPES.round, cup: 0.6, bend: 0.3, ruffle: 0.005, seed: 190 + sx, nu: 16, nv: 12, paint: dark }), lobe);
	}
	{
		const front = k.bone(head, V(0, 0.008, 0.008), localTurn(head, frameTurn(V(0, 1, 0.45), V(0, -0.3, 1))), { w: 9, bend: 0.08, lever: 0.07 });
		k.add('petal', petalGeo({ len: 0.055, wid: 0.085, shape: SHAPES.round, cup: 1.1, bend: -0.2, seed: 195, nu: 12, nv: 10, paint: dark }), front);
	}
	k.add('core', blobGeo(0.011, [1, 1.3, 0.8], { lumps: 0.1, seed: 9, paint: (_p, _n, out) => mixInto(out, lin('#ff3a7a'), lin('#ff3a7a'), 0) }), head, new THREE.Matrix4().makeTranslation(0, 0.035, -0.004));
	const r = rng(7);
	for (let i = 0; i < 14; i++) SMOKE.push(V((r() - 0.5) * 0.2, 0.03 + r() * 0.16, (r() - 0.5) * 0.14));
	k.emit({ tex: 'puff', n: 130, rate: 24, life: [2.5, 4.5], size: [0.08, 0.32], color: ['#ff3c7c', '#ffc2d6'], alpha: 0.3, from: head, at: oneOf(SMOKE, 0.06), lift: 0.05, drag: 1, swirl: 0.3 });
	k.emit({ tex: 'puff', n: 40, rate: 6, life: [2, 3.5], size: [0.06, 0.2], color: ['#b0104e', '#ff7aa4'], alpha: 0.3, from: head, at: oneOf(SMOKE, 0.04), lift: 0.04, drag: 1, swirl: 0.3 });
	return k.finish(head, 1.32);
}

/* ------------------------------------------------------------------ 생명꽃 Life Flower */

/** The five colours (오방색): blue, red, yellow, white and black. */
const OBANG = ['#2a58a8', '#c42a36', '#e8b42a', '#ecebe4', '#1a1a20'];

function lifeFlower(): THREE.Group {
	const k = new FlowerKit('flower-life');
	std(k, 'petal', { roughness: 0.5, physical: true, sheen: 0.7, sheenColor: '#ffffff', emissive: '#ffe0ea', emissiveIntensity: 0.06 });
	std(k, 'leaf', { roughness: 0.32, physical: true, clearcoat: 0.6 });
	std(k, 'stamen', { roughness: 0.5, emissive: '#e8a020', emissiveIntensity: 0.15 });
	const stem = k.stem(pts([[0, 0, 0], [0.02, 0.2, 0], [0.0, 0.4, 0.01], [-0.012, 0.58, 0.03]]), {
		n: 8,
		radius: (s) => 0.0065 - 0.001 * s + 0.0025 * smooth(0.9, 1, s),
		paint: stemPaint('#2e5a24', '#4a7a32'),
		mat: 'leaf',
		phys: STEM(6, 0.04),
		head: V(0.05, 0.75, 0.66),
		headPhys: { w: 6, zeta: 0.14, bend: 0.06, lever: 0.2 }
	});
	const head = stem.tip;
	// five leaves, one in each of the five colours: the person's own colour is one of them
	OBANG.forEach((c, i) => {
		const tint = `#${new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.35).getHexString()}`;
		stemLeaf(k, stem, 0.18 + i * 0.13, i * 2.4, 1.0, { len: 0.14, wid: 0.07, shape: SHAPES.ovate, keel: 0.2, bend: -0.3, curl: 0.3, ruffle: 0.002, seed: 200 + i, nu: 12, nv: 8, paint: petalPaint({ base: c, tip: c, edge: c, veins: 8, vein: tint, veinK: 0.45 }) }, 'leaf', LEAF, 1, { len: 0.02, r: 0.002, color: '#3e6a2a' });
	});
	const blush = petalPaint({ base: '#fff4dc', tip: '#ffffff', edge: '#ffc2d6', edgeK: 0.55, pow: 0.6, veins: 10, vein: '#ffd8e4', veinK: 0.25 });
	ring(k, head, { n: 6, r0: 0.014, y0: 0, seed: 211, alpha: (_i, r) => 1.2 + r() * 0.15, petal: (_i, r) => ({ len: 0.085 + r() * 0.01, wid: 0.085, shape: SHAPES.round, cup: 0.55, ruffle: 0.004, bend: 0.1, nu: 14, nv: 10, paint: blush }), mat: 'petal' });
	ring(k, head, { n: 6, r0: 0.01, y0: 0.006, phase: Math.PI / 6, seed: 213, alpha: (_i, r) => 0.7 + r() * 0.15, petal: (_i, r) => ({ len: 0.07 + r() * 0.01, wid: 0.075, shape: SHAPES.round, cup: 0.8, bend: 0.25, nu: 12, nv: 10, paint: blush }), mat: 'petal' });
	// a column of gold stamens
	const MOTES: THREE.Vector3[] = [];
	{
		const r = rng(5);
		for (let i = 0; i < 34; i++) {
			const a = r() * Math.PI * 2;
			const rr = 0.004 + r() * 0.012;
			const h = 0.026 + r() * 0.016;
			const top = V(Math.cos(a) * rr * 1.5, h, Math.sin(a) * rr * 1.5);
			const { geo } = tubeGeo([V(Math.cos(a) * rr, 0.004, Math.sin(a) * rr), V(Math.cos(a) * rr * 1.2, h * 0.5, Math.sin(a) * rr * 1.2), top], () => 0.0006, (_s, _a, out) => mixInto(out, lin('#fff2b0'), lin('#f4d060'), _s), { radial: 4, rings: 6 });
			k.add('stamen', geo, head);
			k.add('stamen', solid(new THREE.SphereGeometry(0.0017, 6, 4).scale(1, 0.7, 1).translate(top.x, top.y, top.z), '#e8a020'), head);
			MOTES.push(top);
		}
	}
	haloSprite(k, head, '#ffd8e8', 0.4, 0.28, V(0, 0.03, 0));
	k.emit({ tex: 'spark', add: true, n: 30, rate: 5, life: [2.5, 4], size: [0.012, 0.004], color: ['#fff6e0', '#ffd0e0'], alpha: 0.85, from: head, at: oneOf(MOTES, 0.02), lift: 0.05, drag: 1, swirl: 0.1 });
	return k.finish(head, 1.2);
}

/* ------------------------------------------------------------------ registry */

export const FLOWER_MODELS: Record<FlowerId, () => THREE.Group> = {
	bone: boneHone,
	flesh: fleshRefresh,
	blood: bloodFlood,
	organ: internalVernal,
	breath: breathUndeath,
	soul: soulWhole,
	laugh: laughingBaffling,
	cry: cryingDying,
	fight: fightingInciting,
	flame: burningYearning,
	rich: wealthyHealthy,
	kind: kindMind,
	ghoul: ruinHuman,
	life: lifeFlower
};

/** How much of the model's own size a natural plant is: stems of half a metre or so, blooms of a hand. */
export const NATURAL = 0.6;

/**
 * One flower, ready to stand anywhere: the hall of flowers, the relic hall's basket, Hallakgungi's
 * basket. Every place builds it from here, so a change to a model shows everywhere at once.
 * `size` is a fraction of natural size.
 */
export function flowerModel(id: FlowerId, size = 1): THREE.Group {
	const g = FLOWER_MODELS[id]();
	g.scale.setScalar(NATURAL * size);
	return g;
}

/** Every flower under `root`, stepped together: the one call a scene makes each frame. */
export function flowerStepper(root: THREE.Object3D): (t: number, dt: number, wind: WindField, effects: boolean) => void {
	let lives: FlowerLive[] | null = null;
	return (t, dt, wind, effects) => {
		if (!lives) {
			lives = [];
			root.traverse((o) => {
				if (o.userData.flower) (lives as FlowerLive[]).push(o.userData.flower as FlowerLive);
			});
		}
		for (const f of lives) f.step(t, dt, wind, effects);
	};
}

const _lean = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _spin = new THREE.Quaternion();

/** The order they stand in a basket: the Life Flower at the heart, the six that raise the dead round it, the rest outside. */
const BASKET_ORDER: FlowerId[] = ['life', 'bone', 'flesh', 'blood', 'organ', 'breath', 'soul', 'laugh', 'cry', 'fight', 'flame', 'rich', 'kind', 'ghoul'];

/**
 * One of every flower, cut and gathered in a basket: the foot of the bunch at the origin (the
 * basket's floor), standing up +Y and fanning out to a mouth `radius` across. `size` is a fraction
 * of natural size. Hallakgungi carries this bunch, and the relic hall shows it; both build it here.
 */
export function flowerBunch(radius: number, size: number): THREE.Group {
	const g = new THREE.Group();
	g.name = 'flower-bunch';
	const r = rng(4417);
	BASKET_ORDER.forEach((id, i) => {
		const f = flowerModel(id, size);
		const ring = i === 0 ? 0 : i <= 6 ? 1 : 2;
		const n = ring === 1 ? 6 : 7;
		const k = ring === 1 ? i - 1 : i - 7;
		const a = (k / n) * Math.PI * 2 + (ring === 2 ? Math.PI / n : 0) + (r() - 0.5) * 0.3;
		const at = ring === 0 ? 0 : radius * (ring === 1 ? 0.38 : 0.74);
		f.position.set(Math.sin(a) * at, -size * 0.04 * ring, Math.cos(a) * at);
		// stems lean out from the middle of the bunch, the outer ring more, and each turns its own way
		const lean = ring === 0 ? 0 : ring === 1 ? 0.16 : 0.34;
		f.quaternion
			.setFromAxisAngle(_lean.set(Math.cos(a), 0, -Math.sin(a)), lean)
			.multiply(_spin.setFromAxisAngle(_up, r() * Math.PI * 2));
		g.add(f);
	});
	return g;
}

/** Free every geometry, material and texture under `root`; for flowers a scene owns and drops. */
export function disposeFlowers(root: THREE.Object3D): void {
	root.traverse((o) => {
		const m = o as THREE.Mesh;
		if (m.geometry) m.geometry.dispose();
		const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
		for (const mat of mats) {
			for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
			const u = (mat as THREE.ShaderMaterial).uniforms;
			if (u) for (const x of Object.values(u)) if (x.value instanceof THREE.Texture) x.value.dispose();
			mat.dispose();
		}
	});
}

/** A 구덕's size: length, width and depth in metres, and where its rim stands. */
export const GUDEOK = { L: 0.32, W: 0.23, H: 0.12 };

/**
 * A Jeju 구덕: the island's low bamboo basket, a rounded oblong plaited of split bamboo, its rim bound
 * round with a thicker strip, its flat floor carried on two bamboo runners, and a braided straw rope
 * tied through one end and looped over to the other, so it can be slung on the back or the hip.
 * Built at its foot, centred, long side along x. `userData.rim` is the rim's height.
 */
export function gudeok(): THREE.Group {
	const g = new THREE.Group();
	g.name = 'gudeok';
	const { L, W, H } = GUDEOK;
	const N = 4.2; // how square the oblong is: 2 an ellipse, larger toward a box with round corners
	const flare = 0.07;
	/** The plan's edge at angle `a`, half-length `a0`, half-width `b0`. */
	const edge = (a: number, a0: number, b0: number): [number, number] => {
		const c = Math.cos(a);
		const s2 = Math.sin(a);
		const r = 1 / Math.pow(Math.pow(Math.abs(c) / a0, N) + Math.pow(Math.abs(s2) / b0, N), 1 / N);
		return [c * r, s2 * r];
	};
	const bamboo = new THREE.Color('#d2b277');
	const dark = new THREE.Color('#a8844b');
	const c = new THREE.Color();

	// the wall: split bamboo stakes standing up, with strips plaited across them over and under
	const U = 256;
	const V = 44;
	const pos: number[] = [];
	const col: number[] = [];
	const idx: number[] = [];
	const ROWS = 22;
	const STAKES = 96;
	for (let j = 0; j <= V; j++) {
		const v = j / V;
		const y = 0.012 + v * (H - 0.012);
		const grow = 1 + flare * v;
		const row = Math.floor(v * ROWS);
		for (let i = 0; i <= U; i++) {
			const a = (i / U) * Math.PI * 2;
			const [x, z] = edge(a, (L / 2) * grow, (W / 2) * grow);
			const stake = Math.floor((i / U) * STAKES);
			const over = (row + stake) % 2 === 0;
			// the strip on top bulges out a hair, and its edges shade
			const across = Math.sin(((v * ROWS) % 1) * Math.PI);
			const out = 1 + (over ? 0.012 : 0.004) * across;
			pos.push(x * out, y, z * out);
			c.copy(over ? bamboo : dark).multiplyScalar(0.82 + 0.18 * across);
			col.push(c.r, c.g, c.b);
		}
	}
	for (let j = 0; j < V; j++)
		for (let i = 0; i < U; i++) {
			const p = j * (U + 1) + i;
			const q = p + U + 1;
			idx.push(p, p + 1, q, p + 1, q + 1, q);
		}
	const wall = new THREE.BufferGeometry();
	wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	wall.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
	wall.setIndex(idx);
	wall.computeVertexNormals();
	const weave = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: THREE.DoubleSide });
	g.add(new THREE.Mesh(wall, weave));

	// the floor, plaited the same way, a little up off the runners
	const plan = new THREE.Shape();
	for (let i = 0; i <= 96; i++) {
		const [x, z] = edge((i / 96) * Math.PI * 2, L / 2, W / 2);
		if (i === 0) plan.moveTo(x, z);
		else plan.lineTo(x, z);
	}
	const floorGeo = new THREE.ShapeGeometry(plan, 24);
	floorGeo.rotateX(Math.PI / 2);
	floorGeo.translate(0, 0.013, 0);
	const fc = new Float32Array(floorGeo.attributes.position.count * 3);
	for (let i = 0; i < floorGeo.attributes.position.count; i++) {
		const x = floorGeo.attributes.position.getX(i);
		const z = floorGeo.attributes.position.getZ(i);
		c.copy((Math.floor(x * 90) + Math.floor(z * 90)) % 2 ? bamboo : dark).multiplyScalar(0.9);
		fc.set([c.r, c.g, c.b], i * 3);
	}
	floorGeo.setAttribute('color', new THREE.BufferAttribute(fc, 3));
	g.add(new THREE.Mesh(floorGeo, weave));

	// the rim: a thick strip bound round the mouth, lashed every few centimetres
	const rimPts: THREE.Vector3[] = [];
	for (let i = 0; i < 160; i++) {
		const [x, z] = edge((i / 160) * Math.PI * 2, (L / 2) * (1 + flare), (W / 2) * (1 + flare));
		rimPts.push(new THREE.Vector3(x, H, z));
	}
	const rimCurve = new THREE.CatmullRomCurve3(rimPts, true);
	const rimGeo = new THREE.TubeGeometry(rimCurve, 320, 0.0075, 8, true);
	const rc = new Float32Array(rimGeo.attributes.position.count * 3);
	for (let i = 0; i < rimGeo.attributes.position.count; i++) {
		const seg = Math.floor(i / 9);
		c.copy(seg % 14 < 3 ? dark : bamboo).multiplyScalar(seg % 14 < 3 ? 0.9 : 1.04);
		rc.set([c.r, c.g, c.b], i * 3);
	}
	rimGeo.setAttribute('color', new THREE.BufferAttribute(rc, 3));
	g.add(new THREE.Mesh(rimGeo, weave));

	// two bamboo runners under the floor, along its length and out past it a little
	const runnerMat = new THREE.MeshStandardMaterial({ color: '#c9a86c', roughness: 0.7 });
	for (const z of [-W * 0.3, W * 0.3]) {
		const r = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, L * 1.04, 10), runnerMat);
		r.rotation.z = Math.PI / 2;
		r.position.set(0, 0.006, z);
		g.add(r);
	}

	// the sling: braided straw rope through the near end, looped up and over to the far end
	const strawRope = new THREE.Color('#c7a35f');
	const ropeDark = new THREE.Color('#9b7a3e');
	const braid = (curve: THREE.Curve<THREE.Vector3>, segs: number, r: number) => {
		const geo = new THREE.TubeGeometry(curve, segs, r, 8, false);
		const n = geo.attributes.position.count;
		const cc = new Float32Array(n * 3);
		for (let i = 0; i < n; i++) {
			const along = Math.floor(i / 9) / segs;
			const round = (i % 9) / 8;
			// three strands crossing: a herringbone of light and shade down the rope
			const k = Math.sin((along * segs * 0.9 + round * 3) * Math.PI) > 0;
			c.copy(k ? strawRope : ropeDark);
			cc.set([c.r, c.g, c.b], i * 3);
		}
		geo.setAttribute('color', new THREE.BufferAttribute(cc, 3));
		return geo;
	};
	const ropeMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
	const x0 = L * 0.38;
	const sling = new THREE.CatmullRomCurve3([
		new THREE.Vector3(x0, H - 0.03, W * 0.5),
		new THREE.Vector3(x0 + 0.01, H + 0.05, W * 0.42),
		new THREE.Vector3(L * 0.2, H + 0.2, W * 0.1),
		new THREE.Vector3(-L * 0.15, H + 0.18, -W * 0.15),
		new THREE.Vector3(-L * 0.36, H + 0.04, -W * 0.42),
		new THREE.Vector3(-L * 0.38, H - 0.02, -W * 0.5)
	]);
	g.add(new THREE.Mesh(braid(sling, 120, 0.0065), ropeMat));
	// the knot where it is tied through the near end, and the tail hanging from it
	const knot = new THREE.Mesh(new THREE.TorusKnotGeometry(0.014, 0.006, 64, 8, 2, 3), ropeMat);
	knot.geometry.setAttribute(
		'color',
		new THREE.BufferAttribute(new Float32Array(knot.geometry.attributes.position.count * 3).map((_, i) => [strawRope.r, strawRope.g, strawRope.b][i % 3] * (0.85 + 0.15 * Math.sin(i))), 3)
	);
	knot.position.set(x0, H - 0.035, W * 0.53);
	g.add(knot);
	const tail = new THREE.CatmullRomCurve3([
		new THREE.Vector3(x0, H - 0.04, W * 0.54),
		new THREE.Vector3(x0 - 0.006, H - 0.08, W * 0.56),
		new THREE.Vector3(x0 + 0.004, H - 0.11, W * 0.55)
	]);
	g.add(new THREE.Mesh(braid(tail, 24, 0.005), ropeMat));

	g.traverse((o) => {
		const m = o as THREE.Mesh;
		if (m.isMesh) {
			m.castShadow = true;
			m.receiveShadow = true;
		}
	});
	g.userData.rim = H;
	return g;
}

/**
 * Hallakgungi's basket as the relic hall shows it: a Jeju 구덕 full of the flowers of the Western
 * Field. The bunch is `flowerBunch`, so it is always the same flowers he carries and the hall of
 * flowers stands; the basket is `gudeok`, the same one that stands among Tamla's things.
 */
export function flowerBasket(): THREE.Group {
	const g = new THREE.Group();
	const basket = gudeok();
	g.add(basket);
	const bunch = flowerBunch(GUDEOK.W * 0.46, 0.42);
	bunch.position.y = 0.03;
	g.add(bunch);
	return g;
}
