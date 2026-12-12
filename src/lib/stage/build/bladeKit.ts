import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { silkMaterial, stripGeo } from './relicSurface';

/**
 * What every sword in the relic hall shares: silk wound round its grip, the scabbard it goes into, and
 * the light some of the named blades give off. A sword is built along +Y from the butt at y = 0, its
 * flats facing ±Z; everything here is made in that frame.
 */

/* ------------------------------------------------------------------ silk on the grip */

const SILKS = new WeakMap<RelicMats, Map<string, THREE.MeshPhysicalMaterial>>();

/** One silk per colour per material set, so a hall of swords shares its ribbons. */
export function ribbonSilk(mats: RelicMats, color: string, sheen: string): THREE.MeshPhysicalMaterial {
	let made = SILKS.get(mats);
	if (!made) SILKS.set(mats, (made = new Map()));
	const key = `${color}|${sheen}`;
	let m = made.get(key);
	if (!m) made.set(key, (m = silkMaterial(mats.kit, color, sheen, { damask: false, roughness: 0.48 })));
	return m;
}

export type Wrap = {
	color: string;
	sheen: string;
	/** Where the winding starts and stops along the sword. */
	y0: number;
	y1: number;
	/** The grip's half-width (across the flats' edge) and half-depth at the winding. */
	rx: number;
	rz: number;
	/** Width of the ribbon. */
	width?: number;
	/** How long the two ends left at the knot are; 0 for none. */
	tails?: number;
	/** Which end the knot is at: the butt end (the default) or the blade end. */
	knot?: 'butt' | 'blade';
};

/**
 * A silk ribbon wound tight round a grip in overlapping turns, knotted, its two ends cut short. A long
 * ribbon would catch the other man's blade and the rider's reins; a short one keeps the sweat off the
 * hand and the colour on the sword.
 */
export function ribbonWrap(mats: RelicMats, o: Wrap): THREE.Group {
	const g = new THREE.Group();
	const silk = ribbonSilk(mats, o.color, o.sheen);
	const w = o.width ?? 0.011;
	const len = o.y1 - o.y0;
	const turns = Math.max(2, Math.round(len / (w * 0.86)));
	const pitch = len / turns;
	const lift = 0.0011;
	for (let i = 0; i < turns; i++) {
		// each turn is a short open band, leaned along the winding; the next laps over its edge
		const band = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, w, 28, 1, true), silk);
		band.scale.set(o.rx + lift + (i % 2) * 0.0003, 1, o.rz + lift + (i % 2) * 0.0003);
		band.position.y = o.y0 + pitch * (i + 0.5);
		band.rotation.x = Math.atan2(pitch, 2 * Math.PI * Math.max(o.rx, o.rz)) * 1.6;
		band.castShadow = true;
		g.add(band);
	}
	const tails = o.tails ?? 0.065;
	if (tails > 0) {
		const ky = o.knot === 'blade' ? o.y1 - pitch * 0.5 : o.y0 + pitch * 0.5;
		const knot = new THREE.Mesh(new THREE.SphereGeometry(w * 0.55, 12, 8), silk);
		knot.position.set(o.rx + lift + w * 0.35, ky, 0);
		knot.scale.set(0.8, 1.15, 1);
		g.add(knot);
		// the ends fall toward the point: down, as the sword stands in the hall and hangs at the hip
		for (const [s, k] of [
			[1, 1],
			[-1, 0.78]
		] as const) {
			const L = tails * k;
			const at = knot.position;
			const tail = new THREE.Mesh(
				stripGeo({
					spine: [
						at.clone(),
						at.clone().add(new THREE.Vector3(w * 0.5, L * 0.3, s * w * 0.5)),
						at.clone().add(new THREE.Vector3(w * 0.9, L * 0.7, s * w * 0.9)),
						at.clone().add(new THREE.Vector3(w * 1.1, L, s * w * 1.2))
					],
					width: (t) => w * (0.75 + 0.25 * t),
					face: new THREE.Vector3(1, 0, s * 0.3),
					camber: 0.1,
					twist: s * 0.5,
					sway: 0.006,
					segU: 3,
					segV: 10,
					uv: 'metres'
				}),
				silk
			);
			tail.castShadow = true;
			g.add(tail);
			// a swallow-tail notch reads as a cut end: a dark sliver at the tip
		}
	}
	return g;
}

/* ------------------------------------------------------------------ scabbards */

export type SheathStyle = 'ring' | 'tang' | 'jade' | 'yamato' | 'bronze';

export type Sheath = {
	/** The mouth (over the collar or the guard) and the tip, along the sword. */
	y0: number;
	y1: number;
	/** Outer half-width at the mouth, and near the tip. */
	half: number;
	tipHalf?: number;
	/** Outer half-thickness. */
	thick: number;
	/** The centre line's x at `t` (0 mouth, 1 tip), for a curved blade; the blade's own middle otherwise. */
	centre?: (t: number) => number;
	/** The width at `t`, as a share of the straight taper, for a blade that broadens toward its point. */
	widen?: (t: number) => number;
	body: THREE.Material;
	metal: THREE.Material;
	style: SheathStyle;
	/** Jade for the slide and chape of a `jade` scabbard. */
	jade?: THREE.Material;
	/** Thin metal bands between the mounts. */
	bands?: number;
};

/** The scabbard's outline at `t`: centre and half-width, closed to a round tip over its last stretch. */
function sheathAt(o: Sheath, t: number): { c: number; hw: number; th: number } {
	const tip = o.tipHalf ?? o.half * 0.7;
	const close = t > 0.9 ? Math.sqrt(Math.max(0.0, 1 - ((t - 0.9) / 0.1) ** 2)) : 1;
	const hw = (o.half + (tip - o.half) * t) * (o.widen?.(t) ?? 1) * Math.max(0.18, close);
	const th = o.thick * (1 - 0.25 * t) * Math.max(0.3, close);
	return { c: o.centre?.(t) ?? 0, hw, th };
}

/** A lofted run of the scabbard's section from `t0` to `t1`, `grow` metres proud of the body. */
function sheathLoft(o: Sheath, t0: number, t1: number, grow: number, mat: THREE.Material, cap = false): THREE.Mesh {
	const rows = Math.max(2, Math.round((t1 - t0) * 60));
	const N = 20;
	const pos: number[] = [];
	const uv: number[] = [];
	const idx: number[] = [];
	const L = o.y1 - o.y0;
	for (let j = 0; j <= rows; j++) {
		const t = t0 + ((t1 - t0) * j) / rows;
		const { c, hw, th } = sheathAt(o, t);
		const y = o.y0 + L * t;
		for (let i = 0; i <= N; i++) {
			const a = (i / N) * Math.PI * 2;
			const ca = Math.cos(a);
			const sa = Math.sin(a);
			// a flattened oval with fuller sides: the section of a wooden scabbard under lacquer
			const x = Math.sign(ca) * Math.pow(Math.abs(ca), 0.75) * (hw + grow);
			const z = Math.sign(sa) * Math.pow(Math.abs(sa), 0.85) * (th + grow);
			pos.push(c + x, y, z);
			uv.push((i / N) * 2, (y - o.y0) / 0.08);
		}
	}
	for (let j = 0; j < rows; j++)
		for (let i = 0; i < N; i++) {
			const a = j * (N + 1) + i;
			const b = a + N + 1;
			idx.push(a, b, a + 1, a + 1, b, b + 1);
		}
	if (cap) {
		// close the end with a fan to its centre
		const last = rows * (N + 1);
		const { c } = sheathAt(o, t1);
		const centre = pos.length / 3;
		pos.push(c, o.y0 + L * t1 + 0.0015, 0);
		uv.push(0.5, 0.5);
		for (let i = 0; i < N; i++) idx.push(last + i, centre, last + i + 1);
	}
	const geo = new THREE.BufferGeometry();
	geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	geo.setIndex(idx);
	geo.computeVertexNormals();
	const mesh = new THREE.Mesh(geo, mat);
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	return mesh;
}

/**
 * A scabbard in the sword's own frame, made to close over its blade: lacquered wood, a metal mouth and
 * chape, and the mounts it hangs by. `ring` is the Samhan scabbard (two bands each with a hanging ring
 * on the back edge), `tang` the Tang one (two P-shaped mounts with hanging loops, a cloud-cut chape),
 * `jade` the old Chinese jian's (a jade slide on the face and a jade chape), `yamato` a straight sword of
 * the islands (two hangers and a cord knob), `bronze` the Bronze Age wooden sheath with cast fittings.
 */
export function scabbard(mats: RelicMats, o: Sheath): THREE.Group {
	const g = new THREE.Group();
	g.name = 'scabbard';
	g.add(sheathLoft(o, 0, 1, 0, o.body, true));
	const L = o.y1 - o.y0;
	const at = (t: number) => sheathAt(o, t);
	const band = (t: number, h: number, mat = o.metal, grow = 0.0008) => g.add(sheathLoft(o, t, Math.min(1, t + h / L), grow, mat));
	// the mouth
	band(0, o.style === 'yamato' ? 0.022 : 0.03, o.metal, 0.0012);
	// the chape over the tip
	const chapeT = o.style === 'tang' ? 0.82 : o.style === 'jade' ? 0.9 : 0.88;
	g.add(sheathLoft(o, chapeT, 1, 0.001, o.style === 'jade' && o.jade ? o.jade : o.metal, true));
	if (o.style === 'tang') {
		// the chape's upper edge cut in a cloud: three lobes on each face
		for (const s of [1, -1]) {
			const { c, hw, th } = at(chapeT);
			for (const k of [-1, 0, 1]) {
				const lobe = new THREE.Mesh(new THREE.SphereGeometry(hw * 0.32, 12, 8), o.metal);
				lobe.position.set(c + k * hw * 0.55, o.y0 + L * chapeT - (k === 0 ? 0.004 : 0), s * (th + 0.0006));
				lobe.scale.set(1, 0.7, 0.25);
				g.add(lobe);
			}
		}
	}
	// the mounts it hangs by
	const mounts = o.style === 'jade' ? [] : o.style === 'bronze' ? [0.12] : [0.1, 0.27];
	for (const t of mounts) {
		band(t, 0.016);
		const { c, hw } = at(t + 0.008 / L);
		const y = o.y0 + L * t + 0.008;
		if (o.style === 'ring' || o.style === 'bronze') {
			// a ring on the back edge, through which the belt cord runs
			const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0018, 8, 20), o.metal);
			ring.position.set(c - hw - 0.007, y, 0);
			ring.rotation.y = Math.PI / 2;
			g.add(ring);
		} else if (o.style === 'tang') {
			// a P-shaped mount: a tab out from the back edge, and a loop hanging from it
			const tab = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.014, 0.004), o.metal);
			tab.position.set(c - hw - 0.006, y, 0);
			g.add(tab);
			const loop = new THREE.Mesh(new THREE.TorusGeometry(0.007, 0.0015, 8, 18), o.metal);
			loop.position.set(c - hw - 0.016, y, 0);
			g.add(loop);
		} else if (o.style === 'yamato') {
			// a hanger: a tab and a short chain link
			const tab = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.004), o.metal);
			tab.position.set(c - hw - 0.005, y, 0);
			g.add(tab);
			const link = new THREE.Mesh(new THREE.TorusGeometry(0.005, 0.0014, 6, 14), o.metal);
			link.position.set(c - hw - 0.012, y + 0.002, 0);
			link.rotation.y = Math.PI / 2;
			g.add(link);
		}
	}
	if (o.style === 'jade' && o.jade) {
		// the slide (璏): a jade bar on the face, the belt passing behind it
		const { c, th } = at(0.16);
		const slide = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.07, 0.007), o.jade);
		slide.position.set(c, o.y0 + L * 0.16, th + 0.0035);
		slide.castShadow = true;
		g.add(slide);
		for (const s of [1, -1]) {
			const lip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.008, 0.004), o.jade);
			lip.position.set(c, o.y0 + L * 0.16 + s * 0.033, th + 0.0075);
			g.add(lip);
		}
	}
	if (o.style === 'yamato') {
		// the cord knob (栗形) on the face below the mouth
		const { c, th } = at(0.06);
		const knob = new THREE.Mesh(new THREE.TorusGeometry(0.006, 0.0022, 8, 16, Math.PI), o.metal);
		knob.position.set(c, o.y0 + L * 0.06, th + 0.001);
		g.add(knob);
	}
	const n = o.bands ?? 0;
	for (let i = 1; i <= n; i++) band(0.3 + (i * (chapeT - 0.36)) / (n + 1), 0.006);
	return g;
}

/* ------------------------------------------------------------------ light */

let haloMap: THREE.CanvasTexture | null = null;
/** A soft falloff: brightest on the centre line, fading smoothly to nothing at every edge, with no step in it. */
function haloTex(): THREE.CanvasTexture {
	if (haloMap) return haloMap;
	const W = 128;
	const H = 256;
	const c = document.createElement('canvas');
	c.width = W;
	c.height = H;
	const g = c.getContext('2d')!;
	const img = g.createImageData(W, H);
	for (let y = 0; y < H; y++) {
		// along the blade: full through the middle, easing out over the last sixth at each end
		const v = y / (H - 1);
		const end = THREE.MathUtils.smootherstep(Math.min(v, 1 - v), 0, 0.17);
		for (let x = 0; x < W; x++) {
			const u = (x / (W - 1)) * 2 - 1;
			// across it: a bright narrow core on a wide soft skirt
			const a = (0.62 * Math.exp(-u * u * 26) + 0.38 * Math.exp(-u * u * 4.2)) * (1 - THREE.MathUtils.smootherstep(Math.abs(u), 0.72, 1)) * end;
			const i = (y * W + x) * 4;
			img.data[i] = img.data[i + 1] = img.data[i + 2] = 255;
			img.data[i + 3] = Math.round(255 * a);
		}
	}
	g.putImageData(img, 0, 0);
	haloMap = new THREE.CanvasTexture(c);
	haloMap.colorSpace = THREE.SRGBColorSpace;
	return haloMap;
}

const haloEye = new THREE.Vector3();
/**
 * A sheet of soft light standing on a thing's long axis (its own y) that turns about that axis to face
 * whoever looks: light in the air round a blade or a flame, with no edge to it from any side.
 */
export function halo(width: number, height: number, color: string, opacity: number): THREE.Mesh {
	const mat = new THREE.MeshBasicMaterial({ map: haloTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false });
	const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
	sheet.userData.noAO = true;
	sheet.renderOrder = 2;
	sheet.castShadow = false;
	sheet.raycast = () => {};
	sheet.onBeforeRender = (_r, _s, camera) => {
		if (!sheet.parent) return;
		haloEye.setFromMatrixPosition(camera.matrixWorld);
		sheet.parent.worldToLocal(haloEye).sub(sheet.position);
		sheet.rotation.y = Math.atan2(haloEye.x, haloEye.z);
		sheet.updateMatrixWorld(true);
	};
	return sheet;
}

/**
 * Light round a blade. Each layer is a halo as long as the blade (`reach`) and as wide as `spread`
 * blade-widths, fading to nothing at its edges, so the layers melt into one glow: bright along the
 * steel, thinning out into the air. (They were hard shells of the blade's shape once, and showed as bands.)
 */
export function aura(geo: THREE.BufferGeometry, color: string, layers: { spread: number; reach: number; opacity: number }[], at: THREE.Vector3 = new THREE.Vector3()): THREE.Group {
	const g = new THREE.Group();
	g.name = 'aura';
	geo.computeBoundingBox();
	const size = geo.boundingBox!.getSize(new THREE.Vector3());
	const mid = geo.boundingBox!.getCenter(new THREE.Vector3());
	// a blade's long axis is its y; a bar laid along x is turned to match
	const lying = size.x > size.y;
	const long = Math.max(size.x, size.y);
	const wide = Math.max(Math.min(size.x, size.y), size.z, long * 0.03);
	for (const l of layers) {
		const h = halo(wide * (1.6 + l.spread * 1.5), long * (1 + (l.reach - 1) * 1.6) * 1.12, color, Math.min(0.95, l.opacity * 1.9));
		const holder = new THREE.Group();
		holder.position.copy(at).add(mid);
		if (lying) holder.rotation.z = Math.PI / 2;
		holder.add(h);
		g.add(holder);
	}
	return g;
}

/** A material that gives off its own light: a blade that shines, or a crack that burns. */
export function glowing(color: string, intensity: number, base = '#ffffff'): THREE.MeshStandardMaterial {
	const m = new THREE.MeshStandardMaterial({ color: base, emissive: new THREE.Color(color), emissiveIntensity: intensity, roughness: 0.25, metalness: 0.2 });
	m.userData.owned = true;
	return m;
}
