import * as THREE from 'three';
import { rng } from './geo';
import { hang, type CrownMats, type OrientedPt } from './crownModels';
import { normalFromHeight, paintCanvas } from './relicSurface';

/**
 * The two Baekje caps of the relic hall, drawn as their metal really is: one thin sheet, cut through
 * (openwork) and chased along every edge, not a bundle of wires.
 *
 * - **King Muryeong's gold cap ornaments** (무령왕 금제 관식, National Treasure 154; 30.7 and 29.2 cm).
 *   RECORD: Samguk Sagi and the Zhou and Sui histories say the king wore a black gauze (烏羅) cap
 *   ornamented with gold flowers. EXCAVATED: the pair lay by the king's head in his tomb at Gongju
 *   (opened 1971): honeysuckle scrolls rising as flame from a lotus foot, a flame bud at the top,
 *   127 gold spangles wired through each. The cap itself rotted away; its shape here is a reconstruction.
 * - **The silver flower of an official** (은제 관식, Neungsan-ri and elsewhere in Buyeo). RECORD: the Zhou
 *   history says officials from the sixth rank (Nasol) up wore silver flowers in their caps. EXCAVATED:
 *   a thin silver sheet creased down its centre: a stem with a pointed swelling, a flame bud at the
 *   top, and branches ending in buds.
 */

type Sheet = { geo: THREE.BufferGeometry; mat: THREE.MeshPhysicalMaterial; spangles: [number, number][] };

/** Painted things are made once per material set and kept. */
const MADE = new WeakMap<object, Map<string, unknown>>();
function once<T>(owner: object, key: string, make: () => T): T {
	let m = MADE.get(owner);
	if (!m) MADE.set(owner, (m = new Map()));
	if (!m.has(key)) m.set(key, make());
	return m.get(key) as T;
}

/* ------------------------------------------------------------------ drawing the cut sheet */

/** A pen over a canvas whose x runs -1..1 across the sheet and y 0..1 up it. */
class Pen {
	constructor(
		readonly g: CanvasRenderingContext2D,
		readonly W: number,
		readonly H: number,
		readonly mirror: boolean
	) {}
	X(x: number) {
		return this.W / 2 + x * (this.W / 2 - 6);
	}
	Y(y: number) {
		return this.H - 6 - y * (this.H - 12);
	}
	/** Unit of width, in pixels, for a value in sheet half-widths. */
	R(r: number) {
		return r * (this.W / 2 - 6);
	}
	private both(f: (s: number) => void) {
		f(1);
		if (this.mirror) f(-1);
	}
	/** A tapering stroke along a cubic curve: the cut metal of a vine. */
	vine(p0: number[], p1: number[], p2: number[], p3: number[], w0: number, w1: number) {
		this.both((s) => {
			const n = 90;
			for (let i = 0; i <= n; i++) {
				const t = i / n;
				const a = (1 - t) ** 3;
				const b = 3 * (1 - t) ** 2 * t;
				const c = 3 * (1 - t) * t * t;
				const d = t ** 3;
				const x = a * p0[0] + b * p1[0] + c * p2[0] + d * p3[0];
				const y = a * p0[1] + b * p1[1] + c * p2[1] + d * p3[1];
				this.g.beginPath();
				this.g.arc(this.X(s * x), this.Y(y), this.R(w0 + (w1 - w0) * t), 0, Math.PI * 2);
				this.g.fill();
			}
		});
	}
	/** A spiral curl that winds in from (x, y): the tendril at the heart of a honeysuckle scroll. */
	curl(x: number, y: number, r: number, turns: number, start: number, dir: number, w: number) {
		this.both((s) => {
			const n = 120;
			for (let i = 0; i <= n; i++) {
				const t = i / n;
				const a = start + dir * t * turns * Math.PI * 2;
				const rr = r * (1 - 0.82 * t);
				this.g.beginPath();
				this.g.arc(this.X(s * (x + Math.cos(a) * rr)), this.Y(y + Math.sin(a) * rr * (this.W / this.H)), this.R(w * (1 - 0.5 * t)), 0, Math.PI * 2);
				this.g.fill();
			}
		});
	}
	/** A flame bud or leaf: pointed at the tip, round at the foot, leaning by `lean` radians. */
	bud(x: number, y: number, w: number, h: number, lean: number, hollow = 0) {
		this.both((s) => {
			const g = this.g;
			g.save();
			g.translate(this.X(s * x), this.Y(y));
			g.rotate(-s * lean);
			const ww = this.R(w);
			const hh = this.R(h) * 1;
			const shape = (k: number) => {
				g.beginPath();
				g.moveTo(0, -hh * k);
				g.bezierCurveTo(ww * 0.3 * k, -hh * 0.62 * k, ww * k, -hh * 0.3 * k, ww * 0.7 * k, hh * 0.1 * k);
				g.bezierCurveTo(ww * 0.5 * k, hh * 0.32 * k, -ww * 0.5 * k, hh * 0.32 * k, -ww * 0.7 * k, hh * 0.1 * k);
				g.bezierCurveTo(-ww * k, -hh * 0.3 * k, -ww * 0.3 * k, -hh * 0.62 * k, 0, -hh * k);
				g.fill();
			};
			shape(1);
			if (hollow) {
				const was = g.fillStyle;
				g.fillStyle = '#000';
				g.translate(0, hh * 0.06);
				shape(hollow);
				g.fillStyle = was;
			}
			g.restore();
		});
	}
	/** A rosette of `n` petals: the lotus flowers set along the ornament. */
	rosette(x: number, y: number, r: number, n: number, eye = true) {
		this.both((s) => {
			const g = this.g;
			for (let i = 0; i < n; i++) {
				const a = (i / n) * Math.PI * 2;
				g.beginPath();
				g.ellipse(this.X(s * x) + Math.cos(a) * this.R(r) * 0.55, this.Y(y) + Math.sin(a) * this.R(r) * 0.55, this.R(r) * 0.5, this.R(r) * 0.26, a, 0, Math.PI * 2);
				g.fill();
			}
			if (eye) {
				const was = g.fillStyle;
				g.fillStyle = '#000';
				g.beginPath();
				g.arc(this.X(s * x), this.Y(y), this.R(r) * 0.2, 0, Math.PI * 2);
				g.fill();
				g.fillStyle = was;
			}
		});
	}
	rect(x0: number, y0: number, x1: number, y1: number) {
		this.g.fillRect(this.X(x0), this.Y(y1), this.X(x1) - this.X(x0), this.Y(y0) - this.Y(y1));
	}
	/** Punch a hole for a spangle's wire, with a ring of metal kept round it. */
	hole(x: number, y: number, r: number) {
		this.both((s) => {
			const g = this.g;
			const was = g.fillStyle;
			g.fillStyle = '#000';
			g.beginPath();
			g.arc(this.X(s * x), this.Y(y), this.R(r), 0, Math.PI * 2);
			g.fill();
			g.fillStyle = was;
		});
	}
}

/**
 * Cut a sheet: the drawing gives the outline (alpha), and the same drawing, softened, gives its relief:
 * a low dome over each cut strip with a chased line running just inside every edge, the way Baekje
 * smiths outlined their openwork. Spangle points come back in sheet coordinates.
 */
function cutSheet(
	o: { W: number; H: number; width: number; height: number; color: string; roughness: number; mirror: boolean; envMapIntensity?: number },
	draw: (p: Pen, spangle: (x: number, y: number) => void) => void
): Sheet {
	const [cut, g] = paintCanvas(o.W, o.H);
	g.fillStyle = '#000';
	g.fillRect(0, 0, o.W, o.H);
	g.fillStyle = '#fff';
	const pen = new Pen(g, o.W, o.H, o.mirror);
	const sp: [number, number][] = [];
	draw(pen, (x, y) => {
		sp.push([x, y]);
		if (o.mirror) sp.push([-x, y]);
	});
	// the relief
	const [soft, sg] = paintCanvas(o.W, o.H);
	sg.filter = 'blur(2.6px)';
	sg.drawImage(cut, 0, 0);
	sg.filter = 'none';
	const img = sg.getImageData(0, 0, o.W, o.H);
	const d = img.data;
	for (let i = 0; i < d.length; i += 4) {
		const v = d[i] / 255;
		const dome = Math.min(1, Math.max(0, (v - 0.05) / 0.5));
		const chase = 0.34 * Math.exp(-(((v - 0.74) / 0.055) ** 2));
		const h = Math.max(0, dome * dome * (3 - 2 * dome) - chase) * 255;
		d[i] = d[i + 1] = d[i + 2] = h;
	}
	sg.putImageData(img, 0, 0);
	const tex = (c: HTMLCanvasElement, srgb: boolean) => {
		const t = new THREE.CanvasTexture(c);
		t.anisotropy = 8;
		if (srgb) t.colorSpace = THREE.SRGBColorSpace;
		t.userData.owned = true;
		return t;
	};
	const mat = new THREE.MeshPhysicalMaterial({
		color: o.color,
		metalness: 1,
		roughness: o.roughness,
		alphaMap: tex(cut, false),
		alphaTest: 0.5,
		normalMap: tex(normalFromHeight(soft, 3.2, false), false),
		normalScale: new THREE.Vector2(1, 1),
		envMapIntensity: o.envMapIntensity ?? 1,
		side: THREE.DoubleSide
	});
	mat.userData.owned = true;
	const geo = new THREE.PlaneGeometry(o.width, o.height, 24, 48);
	geo.translate(0, o.height / 2, 0);
	return { geo, mat, spangles: sp.map(([x, y]) => [x * (o.width / 2), y * o.height]) };
}

/** Bend a sheet's points back by `k`·x² (round a cap) and lean its top out by `lean`·y². */
function bent(src: THREE.BufferGeometry, k: number, lean: number, fold = 0): THREE.BufferGeometry {
	const geo = src.clone();
	const p = geo.attributes.position;
	for (let i = 0; i < p.count; i++) {
		const x = p.getX(i);
		const y = p.getY(i);
		p.setZ(i, -k * x * x - fold * Math.abs(x) + lean * y * y);
	}
	geo.computeVertexNormals();
	return geo;
}

/* ------------------------------------------------------------------ the black gauze cap */

/** Black gauze (羅): a lozenge net of crossed threads, open between them, over a lining of plain black silk. */
function gauze(owner: object): THREE.MeshPhysicalMaterial {
	return once(owner, 'baekje:gauze', () => {
		const S = 64;
		const [c, g] = paintCanvas(S, S);
		g.fillStyle = '#000';
		g.fillRect(0, 0, S, S);
		g.strokeStyle = '#fff';
		g.lineWidth = 7;
		g.lineCap = 'square';
		for (const [a, b, e, f] of [
			[0, 0, S, S],
			[S, 0, 0, S],
			[-S, 0, S, 2 * S],
			[0, -S, 2 * S, S],
			[2 * S, 0, 0, 2 * S],
			[S, -S, -S, S]
		]) {
			g.beginPath();
			g.moveTo(a, b);
			g.lineTo(e, f);
			g.stroke();
		}
		// the twisted pairs of the gauze weave: knots where the threads cross
		g.fillStyle = '#fff';
		for (const [x, y] of [
			[0, 0],
			[S, 0],
			[0, S],
			[S, S],
			[S / 2, S / 2]
		]) {
			g.beginPath();
			g.arc(x, y, 6, 0, Math.PI * 2);
			g.fill();
		}
		const alpha = new THREE.CanvasTexture(c);
		alpha.wrapS = alpha.wrapT = THREE.RepeatWrapping;
		alpha.repeat.set(120, 34);
		alpha.userData.owned = true;
		const [hc, hg] = paintCanvas(S, S);
		hg.filter = 'blur(2px)';
		hg.drawImage(c, 0, 0);
		const normal = new THREE.CanvasTexture(normalFromHeight(hc, 2.2, true));
		normal.wrapS = normal.wrapT = THREE.RepeatWrapping;
		normal.repeat.copy(alpha.repeat);
		normal.userData.owned = true;
		const m = new THREE.MeshPhysicalMaterial({
			color: '#0b0a0e',
			roughness: 0.5,
			sheen: 1,
			sheenColor: new THREE.Color('#4a4658'),
			sheenRoughness: 0.35,
			alphaMap: alpha,
			alphaTest: 0.45,
			normalMap: normal,
			envMapIntensity: 0.4,
			side: THREE.DoubleSide
		});
		m.userData.owned = true;
		return m;
	});
}

/** A tall cap: lining, gauze over it, a folded brow band with its stitching, and seams to the crown. */
function gauzeCap(mats: CrownMats, profile: [number, number][], o: { sx: number; sz: number; band: number; seams: number }): THREE.Group {
	const g = new THREE.Group();
	const lathe = (pts: [number, number][], off: number) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r + off), y)), 96, 0, Math.PI * 2);
	const lining = new THREE.Mesh(lathe(profile, -0.0018), mats.velvet);
	const net = new THREE.Mesh(lathe(profile, 0), gauze(mats));
	for (const m of [lining, net]) {
		m.scale.set(o.sx, 1, o.sz);
		m.castShadow = true;
		m.receiveShadow = true;
		g.add(m);
	}
	// seams of doubled silk from the band to the crown, where the gauze panels are joined
	for (let i = 0; i < o.seams; i++) {
		const a = (i / o.seams) * Math.PI * 2;
		const pts = profile.filter(([, y]) => y > o.band * 0.8).map(([r, y]) => new THREE.Vector3(Math.sin(a) * (r + 0.0008) * o.sx, y, Math.cos(a) * (r + 0.0008) * o.sz));
		if (pts.length < 2) continue;
		g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.0014, 5, false), mats.silk));
	}
	// the brow band: plain black silk folded double, a rolled edge at top and bottom
	const r0 = profile[0][0];
	const band = new THREE.Mesh(
		new THREE.LatheGeometry(
			[
				[r0 + 0.003, -0.001],
				[r0 + 0.0048, 0.004],
				[r0 + 0.0046, o.band * 0.5],
				[r0 + 0.0048, o.band - 0.003],
				[r0 + 0.003, o.band],
				[r0 + 0.0005, o.band + 0.0005]
			].map(([r, y]) => new THREE.Vector2(r, y)),
			96
		),
		mats.silk
	);
	band.scale.set(o.sx, 1, o.sz);
	band.castShadow = true;
	g.add(band);
	// running stitches along the band's upper edge
	const stitch = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0022, 0.0006, 0.0006), mats.velvet, 120);
	const M = new THREE.Matrix4();
	for (let i = 0; i < 120; i++) {
		const a = (i / 120) * Math.PI * 2;
		M.makeRotationY(a).setPosition(Math.sin(a) * (r0 + 0.0049) * o.sx, o.band - 0.0045, Math.cos(a) * (r0 + 0.0049) * o.sz);
		stitch.setMatrixAt(i, M);
	}
	g.add(stitch);
	return g;
}

/* ------------------------------------------------------------------ King Muryeong's gold flowers */

/** One of the king's gold flowers: lotus foot, flame of honeysuckle scrolls, flame bud at the top. */
function muryeongSheet(mats: CrownMats): Sheet {
	return once(mats, 'baekje:muryeong-sheet', () =>
		cutSheet({ W: 640, H: 1280, width: 0.14, height: 0.307, color: '#e3b65a', roughness: 0.24, mirror: true }, (p, spangle) => {
			// the tang that goes into the cap, and the stem
			p.rect(-0.1, 0, 0.1, 0.13);
			p.vine([0, 0.12], [0, 0.4], [0, 0.6], [0, 0.88], 0.055, 0.035);
			// the lotus it rises from: petals turned down over the tang
			for (const [x, l] of [
				[0.08, 0.5],
				[0.24, 0.9],
				[0.4, 1.25]
			])
				p.bud(x, 0.155, 0.11, 0.075, Math.PI - l, 0.45);
			p.vine([0, 0.18], [0.25, 0.17], [0.42, 0.19], [0.5, 0.2], 0.03, 0.018);
			// four tiers of honeysuckle: each springs from the stem, swings out and up, and turns in at
			// the top as a flame of three tongues; a tendril curls inside each swing
			const tiers: [number, number, number, number][] = [
				// foot y, reach, height of climb, tip x
				[0.2, 0.9, 0.34, 0.62],
				[0.34, 0.84, 0.32, 0.52],
				[0.49, 0.7, 0.28, 0.4],
				[0.63, 0.5, 0.22, 0.26]
			];
			for (const [y0, reach, rise, tip] of tiers) {
				const yt = y0 + rise;
				p.vine([0.04, y0], [reach * 0.55, y0 + rise * 0.05], [reach * 1.04, y0 + rise * 0.4], [tip, yt], 0.05, 0.034);
				// the flame at the end: a tall tongue leaning in, a short one leaning out, a leaf under
				p.bud(tip - 0.03, yt + 0.045, 0.2, 0.3, 0.22, 0.5);
				p.bud(tip + 0.12, yt + 0.01, 0.12, 0.2, -0.75, 0.42);
				// the curl inside
				p.curl(reach * 0.58, y0 + rise * 0.45, 0.2, 1.15, Math.PI * 0.9, -1, 0.034);
				// leaves where the scroll leaves the stem and along the outer swing
				p.bud(0.16, y0 + 0.045, 0.11, 0.16, 0.95, 0.4);
				p.bud(reach * 1.0, y0 + rise * 0.22, 0.1, 0.17, -0.5, 0.35);
				p.bud(reach * 0.86, y0 + rise * 0.72, 0.1, 0.15, 0.6, 0.35);
				for (const [x, y] of [
					[tip - 0.03, yt + 0.0],
					[tip + 0.1, yt - 0.02],
					[reach * 0.78, y0 + rise * 0.1],
					[reach * 0.98, y0 + rise * 0.52],
					[reach * 0.4, y0 + rise * 0.6],
					[0.18, y0 + 0.03]
				]) {
					p.hole(x, y, 0.01);
					spangle(x, y);
				}
			}
			// rosettes on the stem
			for (const y of [0.29, 0.5, 0.7]) {
				p.rosette(0, y, 0.16, 8);
				spangle(0.001, y + 0.02);
			}
			// the flame bud at the top: a big bud, hollow, with a smaller bud standing inside it
			p.bud(0, 0.86, 0.48, 0.42, 0, 0.64);
			p.bud(0, 0.85, 0.17, 0.2, 0, 0);
			p.vine([0, 0.8], [0.2, 0.82], [0.32, 0.88], [0.28, 0.94], 0.03, 0.018);
			for (const [x, y] of [
				[0.27, 0.92],
				[0.1, 0.95],
				[0.3, 0.85]
			]) {
				p.hole(x, y, 0.009);
				spangle(x, y);
			}
		})
	);
}

/**
 * King Muryeong's crown: a tall cap of black gauze, and the two gold flowers set into its left and
 * right sides, flaring a little outward so from the front they frame it like flame.
 */
export function baekjeCrown(mats: CrownMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje';
	const profile: [number, number][] = [
		[0.104, 0],
		[0.11, 0.03],
		[0.113, 0.08],
		[0.108, 0.13],
		[0.093, 0.17],
		[0.07, 0.198],
		[0.04, 0.214],
		[0.012, 0.219],
		[0, 0.22]
	];
	g.add(gauzeCap(mats, profile, { sx: 1, sz: 1.08, band: 0.046, seams: 8 }));
	const sheet = muryeongSheet(mats);
	const rand = rng(154);
	for (const s of [1, -1]) {
		const flower = new THREE.Group();
		const mesh = new THREE.Mesh(bent(sheet.geo, 1.6, 0.18), sheet.mat);
		mesh.castShadow = true;
		flower.add(mesh);
		// the spangles, on twisted gold wire through their holes: they hang a hair in front and shiver
		const pts: OrientedPt[] = sheet.spangles.map(([x, y]) => ({ at: new THREE.Vector3(x, y - 0.002, 0.0028 - 1.6 * x * x + 0.18 * y * y), s: 0.85 + rand() * 0.25 }));
		hang(flower, pts, mats.gold, 0.0034, 154 + s);
		// the right flower is the taller of the pair (30.7 cm against 29.2)
		flower.scale.setScalar(s > 0 ? 1 : 29.2 / 30.7);
		flower.rotation.order = 'YXZ';
		flower.rotation.y = s * Math.PI * 0.5;
		flower.rotation.x = 0.07;
		flower.position.set(s * 0.1175, 0.012, 0.004);
		g.add(flower);
		// the gold socket at the band where the tang goes into the cap
		const socket = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.026, 0.03), mats.gold);
		socket.position.set(s * 0.116, 0.026, 0.004);
		g.add(socket);
	}
	return g;
}

/* ------------------------------------------------------------------ the official's silver flower */

function silverSheet(owner: object): Sheet {
	return once(owner, 'baekje:silver-sheet', () =>
		cutSheet({ W: 512, H: 1152, width: 0.088, height: 0.2, color: '#d9dde2', roughness: 0.2, mirror: true }, (p) => {
			// the stem, its foot that slides into the cap, and the pointed swelling two-thirds up
			p.vine([0, 0], [0, 0.3], [0, 0.6], [0, 0.9], 0.09, 0.06);
			const g = p.g;
			g.beginPath();
			g.moveTo(p.X(0), p.Y(0.54));
			g.bezierCurveTo(p.X(0.12), p.Y(0.58), p.X(0.24), p.Y(0.63), p.X(0.2), p.Y(0.665));
			g.bezierCurveTo(p.X(0.12), p.Y(0.7), p.X(0.05), p.Y(0.72), p.X(0), p.Y(0.76));
			g.bezierCurveTo(p.X(-0.05), p.Y(0.72), p.X(-0.12), p.Y(0.7), p.X(-0.2), p.Y(0.665));
			g.bezierCurveTo(p.X(-0.24), p.Y(0.63), p.X(-0.12), p.Y(0.58), p.X(0), p.Y(0.54));
			g.fill();
			// the flame bud at the top, its point drawn long
			p.bud(0, 0.86, 0.44, 0.5, 0, 0);
			// the lower branches: out from the foot, round and up to a bud leaning out
			p.vine([0.06, 0.1], [0.62, 0.1], [0.98, 0.28], [0.74, 0.48], 0.08, 0.06);
			p.bud(0.68, 0.6, 0.34, 0.44, 0.3, 0);
			p.curl(0.56, 0.3, 0.2, 0.95, Math.PI * 1.05, -1, 0.055);
			p.bud(0.36, 0.15, 0.2, 0.22, 1.2, 0);
			// the upper branches, smaller, from just under the swelling
			p.vine([0.06, 0.38], [0.44, 0.38], [0.7, 0.5], [0.52, 0.64], 0.07, 0.05);
			p.bud(0.46, 0.75, 0.28, 0.36, 0.24, 0);
			p.curl(0.4, 0.5, 0.13, 0.9, Math.PI * 1.05, -1, 0.045);
		})
	);
}

/**
 * The silver flower of a Baekje official, set in the front of his black cap. The sheet is creased down
 * its middle so each half catches the light apart; an iron frame stiffens the cap behind it and shows
 * through the gauze as a triangle at the brow.
 */
export function baekjeSilverCap(mats: CrownMats & { silver: THREE.MeshPhysicalMaterial }): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-baekje-silver';
	const SX = 0.86;
	const SZ = 1.1;
	const profile: [number, number][] = [
		[0.086, 0],
		[0.09, 0.03],
		[0.086, 0.075],
		[0.072, 0.118],
		[0.05, 0.15],
		[0.024, 0.168],
		[0, 0.172]
	];
	g.add(gauzeCap(mats, profile, { sx: SX, sz: SZ, band: 0.034, seams: 6 }));
	// the iron frame inside: a ridge rising from the band to the crown, front and sides
	for (const a of [0, Math.PI * 0.62, -Math.PI * 0.62]) {
		const pts = profile.slice(1, 6).map(([r, y]) => new THREE.Vector3(Math.sin(a) * (r + 0.0012) * SX, y, Math.cos(a) * (r + 0.0012) * SZ));
		g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.0022, 6, false), mats.silk));
	}
	const sheet = silverSheet(mats);
	const mat = sheet.mat;
	mat.color.copy(mats.silver.color).multiplyScalar(0.86);
	mat.roughness = 0.32;
	const flower = new THREE.Mesh(bent(sheet.geo, 0, 0.1, 0.16), mat);
	flower.castShadow = true;
	flower.position.set(0, 0.012, 0.0905 * SZ + 0.012);
	flower.rotation.x = -0.24;
	g.add(flower);
	// the cord that ties the flower's foot to the frame
	const tie = new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0011, 6, 20), mats.silk);
	tie.position.set(0, 0.03, 0.0905 * SZ + 0.0145);
	tie.rotation.x = Math.PI / 2 - 0.24;
	tie.scale.set(1, 1, 0.6);
	g.add(tie);
	return g;
}
