import * as THREE from 'three';
import { rng } from './geo';
import { poly, ribbon, sheet, type Pt } from './crownModels';
import { edgedPlate, type RelicMats } from './relicModels';
import { paintCanvas, silkMaterial, stripGeo } from './relicSurface';
import { scabbard } from './bladeKit';
import { lacquerOf } from './relicSwords';

/**
 * The arms of Tang's banner generals, at true size (metres).
 *
 * The Four Great Weapons (四大兵器) of the Chinese martial tradition are the spear, the sabre, the
 * straight sword and the staff: 槍 刀 劍 棍. The chronicle gives one to each of Taizong's Four
 * Dragons, tied with ribbons in that dragon's colour and worked with gold dragons all round.
 *
 * The four weapons of Gaozong's Four Beasts are the chronicle's own set, drawn from the Romance of
 * the Three Kingdoms: the iron mace, Liu Bei's paired swords, Guan Yu's crescent blade and Zhang
 * Fei's serpent spear. With Xue Rengui's halberd, which the storytellers give to Lü Bu, the four
 * generals who win carry the arms of the three sworn brothers and of the man they fought.
 *
 * None of these is a find or a record. The forms follow the later Chinese tradition, not Tang
 * armouries: the crescent blade and the serpent spear are weapons of Song and Ming books.
 */

export type BannerColor = 'white' | 'red' | 'blue' | 'black';

const BANNER: Record<BannerColor, { silk: string; sheen: string; lacquer: string; ink: string }> = {
	white: { silk: '#f1ede2', sheen: '#ffffff', lacquer: '#e6dfcc', ink: '#b8862c' },
	red: { silk: '#b3201f', sheen: '#ff8f84', lacquer: '#7d1512', ink: '#f0c869' },
	blue: { silk: '#1f4c9e', sheen: '#8fbcff', lacquer: '#123a78', ink: '#f0c869' },
	black: { silk: '#17161b', sheen: '#7c7c92', lacquer: '#101014', ink: '#e8bd5a' }
};

const tex = (c: HTMLCanvasElement): THREE.CanvasTexture => {
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	t.userData.owned = true;
	return t;
};

/* ------------------------------------------------------------------ the dragon, painted */

type Beast = 'dragon' | 'serpent';

/**
 * Paint one dragon (or a legless serpent) along a spine of canvas points, tail first. `r` is the
 * body's half-width at its thickest. With `wrap`, everything is drawn again one width to either
 * side, so a spine that runs off one edge of a tile comes back on at the other.
 */
function paintBeast(g: CanvasRenderingContext2D, spine: Pt[], r: number, ink: string, beast: Beast, wrap = 0): void {
	const n = spine.length;
	const dark = 'rgba(40,26,6,0.55)';
	const at = (i: number): { x: number; y: number; a: number; r: number } => {
		const p = spine[Math.max(0, Math.min(n - 1, i))];
		const q = spine[Math.max(0, Math.min(n - 1, i + 1))];
		const o = spine[Math.max(0, Math.min(n - 1, i - 1))];
		const t = i / (n - 1);
		// a whip of a tail, thickening over the first third
		const k = 0.16 + 0.84 * Math.min(1, t / 0.32) ** 0.8;
		return { x: p[0], y: p[1], a: Math.atan2(q[1] - o[1], q[0] - o[0]), r: r * k * (t > 0.9 ? 1 - (t - 0.9) * 2.2 : 1) };
	};
	const offsets = wrap ? [-wrap, 0, wrap] : [0];
	const each = (draw: (dx: number) => void) => offsets.forEach((dx) => draw(dx));
	const disc = (x: number, y: number, rad: number) => {
		g.beginPath();
		g.arc(x, y, Math.max(0.2, rad), 0, Math.PI * 2);
		g.fill();
	};
	each((dx) => {
		// the outline, then the fins of the back, then the body over them
		g.fillStyle = dark;
		for (let i = 0; i < n; i++) {
			const s = at(i);
			disc(s.x + dx, s.y, s.r + 2.2);
		}
		g.fillStyle = ink;
		if (beast === 'dragon') {
			for (let i = 4; i < n - 6; i += 5) {
				const s = at(i);
				const nx = Math.cos(s.a - Math.PI / 2);
				const ny = Math.sin(s.a - Math.PI / 2);
				g.beginPath();
				g.moveTo(s.x + dx + nx * s.r * 0.7 - Math.cos(s.a) * s.r * 0.5, s.y + ny * s.r * 0.7 - Math.sin(s.a) * s.r * 0.5);
				g.lineTo(s.x + dx + nx * s.r * 1.75 - Math.cos(s.a) * s.r * 0.2, s.y + ny * s.r * 1.75 - Math.sin(s.a) * s.r * 0.2);
				g.lineTo(s.x + dx + nx * s.r * 0.7 + Math.cos(s.a) * s.r * 0.5, s.y + ny * s.r * 0.7 + Math.sin(s.a) * s.r * 0.5);
				g.fill();
			}
		}
		for (let i = 0; i < n; i++) {
			const s = at(i);
			disc(s.x + dx, s.y, s.r);
		}
		// scales: arcs across the body, open toward the tail
		g.strokeStyle = dark;
		g.lineWidth = Math.max(0.8, r * 0.09);
		const pitch = Math.max(3, Math.round((r * 0.85) / Math.max(1, Math.hypot(spine[1][0] - spine[0][0], spine[1][1] - spine[0][1]))));
		for (let i = pitch * 2, row = 0; i < n - pitch; i += pitch, row++) {
			const s = at(i);
			if (s.r < r * 0.3) continue;
			for (const o of row % 2 ? [-0.5, 0.5] : [-0.75, 0, 0.75]) {
				const cx = s.x + dx + Math.cos(s.a + Math.PI / 2) * s.r * o * 0.8;
				const cy = s.y + Math.sin(s.a + Math.PI / 2) * s.r * o * 0.8;
				g.beginPath();
				g.arc(cx, cy, s.r * 0.42, s.a - 1.2, s.a + 1.2);
				g.stroke();
			}
		}
		// legs: two pairs, each a limb and three claws
		if (beast === 'dragon') {
			g.strokeStyle = ink;
			g.lineCap = 'round';
			for (const [t, side] of [
				[0.34, 1],
				[0.4, -1],
				[0.7, 1],
				[0.76, -1]
			]) {
				const s = at(Math.round(t * (n - 1)));
				const out = s.a + (side * Math.PI) / 2;
				const kx = s.x + dx + Math.cos(out) * s.r * 2.1 + Math.cos(s.a) * s.r * 0.5;
				const ky = s.y + Math.sin(out) * s.r * 2.1 + Math.sin(s.a) * s.r * 0.5;
				g.lineWidth = s.r * 0.55;
				g.beginPath();
				g.moveTo(s.x + dx + Math.cos(out) * s.r * 0.6, s.y + Math.sin(out) * s.r * 0.6);
				g.lineTo(kx, ky);
				g.stroke();
				g.lineWidth = s.r * 0.22;
				for (const c of [-0.6, 0, 0.6]) {
					g.beginPath();
					g.moveTo(kx, ky);
					g.lineTo(kx + Math.cos(out + c + side * 0.5) * s.r * 1.1, ky + Math.sin(out + c + side * 0.5) * s.r * 1.1);
					g.stroke();
				}
			}
		}
		// the head, drawn in its own frame looking along the spine
		const h = at(n - 1);
		const R = r * (beast === 'dragon' ? 1.25 : 0.95);
		g.save();
		g.translate(h.x + dx, h.y);
		g.rotate(h.a);
		g.fillStyle = dark;
		g.beginPath();
		g.ellipse(R * 0.7, 0, R * 1.75 + 2, R * 1.05 + 2, 0, 0, Math.PI * 2);
		g.fill();
		g.fillStyle = ink;
		g.beginPath();
		g.ellipse(R * 0.3, 0, R * 1.2, R, 0, 0, Math.PI * 2);
		g.fill();
		g.beginPath();
		g.ellipse(R * 1.5, 0, R * 1.0, R * 0.62, 0, 0, Math.PI * 2);
		g.fill();
		g.strokeStyle = ink;
		g.lineCap = 'round';
		if (beast === 'dragon') {
			// horns back over the neck, each with a tine; a mane; two long whiskers
			for (const s of [1, -1]) {
				g.lineWidth = R * 0.26;
				g.beginPath();
				g.moveTo(-R * 0.2, s * R * 0.6);
				g.quadraticCurveTo(-R * 1.4, s * R * 1.5, -R * 2.6, s * R * 1.2);
				g.stroke();
				g.beginPath();
				g.moveTo(-R * 1.3, s * R * 1.35);
				g.lineTo(-R * 1.7, s * R * 2.0);
				g.stroke();
				g.lineWidth = R * 0.14;
				g.beginPath();
				g.moveTo(R * 2.1, s * R * 0.4);
				g.bezierCurveTo(R * 3.4, s * R * 1.6, R * 2.2, s * R * 2.6, R * 3.6, s * R * 3.0);
				g.stroke();
				for (let k = 0; k < 3; k++) {
					g.beginPath();
					g.moveTo(-R * 0.6, s * R * (0.5 + k * 0.2));
					g.quadraticCurveTo(-R * 1.6, s * R * (1.9 + k * 0.3), -R * (2.0 + k * 0.5), s * R * (2.2 + k * 0.35));
					g.stroke();
				}
			}
		} else {
			// a forked tongue
			g.lineWidth = R * 0.16;
			for (const s of [1, -1]) {
				g.beginPath();
				g.moveTo(R * 2.3, 0);
				g.quadraticCurveTo(R * 3.2, 0, R * 3.9, s * R * 0.7);
				g.stroke();
			}
		}
		g.fillStyle = '#fdf6df';
		for (const s of [1, -1]) disc(R * 0.75, s * R * 0.5, R * 0.26);
		g.fillStyle = '#1a1208';
		for (const s of [1, -1]) disc(R * 0.82, s * R * 0.5, R * 0.13);
		g.restore();
	});
}

/** Small cloud curls between the coils, as dragons are always painted among clouds. */
function paintClouds(g: CanvasRenderingContext2D, w: number, h: number, ink: string, count: number, seed: number, size: number): void {
	const rand = rng(seed);
	g.strokeStyle = ink;
	g.lineCap = 'round';
	g.globalAlpha = 0.7;
	for (let i = 0; i < count; i++) {
		const x = rand() * w;
		const y = rand() * h;
		const s = size * (0.7 + rand() * 0.6);
		g.lineWidth = s * 0.16;
		for (const dx of [-w, 0, w]) {
			g.beginPath();
			for (let k = 0; k <= 26; k++) {
				const a = k * 0.42;
				const rr = s * (1 - k / 30);
				const px = x + dx + Math.cos(a) * rr;
				const py = y + Math.sin(a) * rr * 0.7;
				if (k) g.lineTo(px, py);
				else g.moveTo(px, py);
			}
			g.stroke();
			g.beginPath();
			g.moveTo(x + dx + s, y);
			g.quadraticCurveTo(x + dx + s * 2.2, y + s * 0.5, x + dx + s * 3, y - s * 0.1);
			g.stroke();
		}
	}
	g.globalAlpha = 1;
}

/** A shaft's lacquer with a gold dragon wound round it from butt to head: U runs round the shaft, V along it. */
function coilLacquer(mats: RelicMats, color: BannerColor, turns: number, beast: Beast = 'dragon'): THREE.MeshPhysicalMaterial {
	const W = 256;
	const H = 2048;
	const [c, g] = paintCanvas(W, H);
	const b = BANNER[color];
	g.fillStyle = b.lacquer;
	g.fillRect(0, 0, W, H);
	paintClouds(g, W, H, b.ink, 26, 11 + turns, 9);
	const N = 900;
	const spine: Pt[] = [];
	for (let i = 0; i <= N; i++) {
		const t = i / N;
		spine.push([W * (0.25 + turns * t), H * (0.975 - 0.93 * t)]);
	}
	// the spine climbs across many widths of the tile: paint it once per turn, shifted back onto the tile
	g.save();
	for (let k = -1; k <= Math.ceil(turns) + 1; k++) {
		g.save();
		g.translate(-k * W, 0);
		paintBeast(g, spine, W * 0.15, b.ink, beast);
		g.restore();
	}
	g.restore();
	// gold bands at the two ends
	g.fillStyle = b.ink;
	g.fillRect(0, 0, W, 12);
	g.fillRect(0, H - 12, W, 12);
	const map = tex(c);
	map.wrapS = THREE.RepeatWrapping;
	const m = mats.lacquer.clone();
	m.color.set('#ffffff');
	m.map = map;
	m.roughness = 0.3;
	m.userData.owned = true;
	return m;
}

/** A gold dragon let into the flat of a blade: a thin sheet a hair off the steel, on both faces. */
function bladeInlay(w: number, h: number, color: BannerColor, beast: Beast): THREE.Group {
	const W = 192;
	const H = Math.round((W * h) / w);
	const [c, g] = paintCanvas(W, H);
	g.clearRect(0, 0, W, H);
	const spine: Pt[] = Array.from({ length: 400 }, (_, i): Pt => {
		const t = i / 399;
		return [W / 2 + Math.sin(t * Math.PI * 5) * W * 0.2 * (1 - t * 0.3), H * (0.97 - 0.9 * t)];
	});
	paintBeast(g, spine, W * 0.13, BANNER[color].ink === '#b8862c' ? '#e9c463' : BANNER[color].ink, beast);
	const map = tex(c);
	const mat = new THREE.MeshStandardMaterial({ map, transparent: true, alphaTest: 0.25, metalness: 0.95, roughness: 0.3, color: '#fff2c4', side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2 });
	mat.userData.owned = true;
	const grp = new THREE.Group();
	for (const s of [1, -1]) {
		const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
		m.rotation.y = s > 0 ? 0 : Math.PI;
		grp.add(m);
	}
	return grp;
}

/* ------------------------------------------------------------------ silk */

/** A ribbon's silk in a banner colour, a gold dragon woven down its length between gold selvedges. */
function ribbonSilk(mats: RelicMats, color: BannerColor): THREE.MeshPhysicalMaterial {
	const W = 96;
	const H = 768;
	const [c, g] = paintCanvas(W, H);
	const b = BANNER[color];
	g.fillStyle = b.silk;
	g.fillRect(0, 0, W, H);
	g.fillStyle = b.ink;
	g.fillRect(5, 0, 3, H);
	g.fillRect(W - 8, 0, 3, H);
	const spine: Pt[] = Array.from({ length: 300 }, (_, i): Pt => {
		const t = i / 299;
		return [W / 2 + Math.sin(t * Math.PI * 7) * W * 0.2, H * (0.04 + 0.9 * t)];
	});
	paintBeast(g, spine, W * 0.1, b.ink, 'dragon');
	const m = silkMaterial(mats.kit, '#ffffff', b.sheen, { damask: false, roughness: 0.5 });
	m.map = tex(c);
	return m;
}

/** Two tails of ribbon tied at `at` and left to hang, the second a little shorter, with the knot between them. */
function ribbons(at: THREE.Vector3, out: THREE.Vector3, drop: number, width: number, silk: THREE.Material): THREE.Group {
	const grp = new THREE.Group();
	const side = new THREE.Vector3(-out.z, 0, out.x);
	[1, -1].forEach((s, i) => {
		const d = drop * (i ? 0.82 : 1);
		const lean = side.clone().multiplyScalar(s * 0.03);
		const p = (t: number, o: number): THREE.Vector3 => at.clone().addScaledVector(out, o).add(lean.clone().multiplyScalar(t)).add(new THREE.Vector3(0, -d * t, 0));
		const m = new THREE.Mesh(
			stripGeo({
				spine: [p(0, 0.006), p(0.2, 0.03), p(0.6, 0.022), p(1, 0.04)],
				width: (t) => width * (0.6 + 0.4 * Math.min(1, t * 5)),
				face: out,
				camber: 0.12,
				twist: s * 0.5,
				sway: 0.034,
				swayPow: 1.4,
				segU: 4,
				segV: 26,
				uv: 'unit'
			}),
			silk
		);
		m.castShadow = true;
		grp.add(m);
	});
	const knot = new THREE.Mesh(new THREE.SphereGeometry(width * 0.32, 12, 10), silk);
	knot.position.copy(at).addScaledVector(out, 0.008);
	knot.scale.set(1, 0.8, 0.8);
	grp.add(knot);
	return grp;
}

/** A horsehair tassel (纓) tied round a shaft under its head. */
function tassel(g: THREE.Group, y: number, r: number, mat: THREE.Material, tie: THREE.Material, seed: number, drop = 0.14): void {
	const rand = rng(seed);
	for (let i = 0; i < 40; i++) {
		const a = (i / 40) * Math.PI * 2 + rand() * 0.1;
		const out = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
		const d = drop * (0.85 + rand() * 0.4);
		const top = new THREE.Vector3(0, y, 0).addScaledVector(out, r);
		const lock = new THREE.Mesh(
			stripGeo({
				spine: [top, top.clone().addScaledVector(out, 0.016).add(new THREE.Vector3(0, -d * 0.3, 0)), top.clone().addScaledVector(out, 0.02).add(new THREE.Vector3(0, -d * 0.68, 0)), top.clone().addScaledVector(out, 0.014).add(new THREE.Vector3(0, -d, 0))],
				width: (t) => 0.0052 * (1 - t * 0.55),
				face: out,
				camber: 0.3,
				sway: 0.012,
				swayPow: 1.3,
				segU: 2,
				segV: 10,
				uv: 'metres'
			}),
			mat
		);
		lock.castShadow = true;
		g.add(lock);
	}
	const ring = new THREE.Mesh(new THREE.TorusGeometry(r + 0.0015, 0.0042, 8, 20), tie);
	ring.rotation.x = Math.PI / 2;
	ring.position.y = y - 0.002;
	g.add(ring);
}

/** Plain silk in a banner colour, for tassels and grip cord. */
const plainSilk = (mats: RelicMats, color: BannerColor): THREE.MeshPhysicalMaterial => silkMaterial(mats.kit, BANNER[color].silk, BANNER[color].sheen, { damask: false, roughness: 0.55 });

/* ------------------------------------------------------------------ shared parts */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	return m;
};

/**
 * A pole: a lacquered shaft with its dragon, thicker at the butt as a real shaft is; the butt shod with
 * an iron spike (鐏), four-sided and drawn out to a point, so the weapon can be planted upright or used
 * backhand, in a gilt ferrule with two raised rings; gilt rings where the head begins.
 */
function pole(g: THREE.Group, mats: RelicMats, head: number, r: number, lacquer: THREE.Material): void {
	const ZUN = 0.11;
	const shaft = mesh(new THREE.CylinderGeometry(r, r + 0.003, head - ZUN, 24, 1, true), lacquer, 0, ZUN + (head - ZUN) / 2);
	g.add(shaft);
	// the ferrule, swelling a little at its mouth, with two raised rings
	g.add(mesh(new THREE.CylinderGeometry(r + 0.0045, r + 0.0025, 0.08, 20), mats.giltBronze, 0, ZUN + 0.03));
	for (const y of [ZUN + 0.004, ZUN + 0.062]) {
		const ring = mesh(new THREE.TorusGeometry(r + 0.005, 0.0024, 8, 22), mats.gold, 0, y);
		ring.rotation.x = Math.PI / 2;
		g.add(ring);
	}
	// the spike: a short round neck, then four faces drawn to a point
	g.add(mesh(new THREE.CylinderGeometry(r + 0.0025, r * 0.9, 0.022, 16), mats.darkIron, 0, ZUN - 0.011));
	const spike = mesh(new THREE.ConeGeometry(r * 1.05, ZUN - 0.022, 4), mats.darkIron, 0, (ZUN - 0.022) / 2);
	spike.rotation.x = Math.PI;
	spike.rotation.y = Math.PI / 4;
	g.add(spike);
	for (const y of [ZUN + 0.115, head - 0.012]) {
		const ring = mesh(new THREE.TorusGeometry(r + 0.003, 0.003, 8, 22), mats.giltBronze, 0, y);
		ring.rotation.x = Math.PI / 2;
		g.add(ring);
	}
}

/**
 * A blood groove (血槽): a narrow fuller let into both flats, from `y0` to `y1` at `x`, as a dark
 * channel with a bright lip either side.
 */
function fuller(g: THREE.Group, mats: RelicMats, x: number, y0: number, y1: number, w: number, z: number, lean = 0): void {
	for (const sz of [1, -1]) {
		const groove = mesh(new THREE.BoxGeometry(w, y1 - y0, 0.0006), mats.bluedSteel, x, (y0 + y1) / 2, sz * z);
		groove.rotation.z = lean;
		groove.castShadow = false;
		g.add(groove);
		for (const sx of [-1, 1]) {
			const lip = mesh(new THREE.BoxGeometry(0.0007, y1 - y0, 0.0008), mats.steel, x + (sx * w) / 2, (y0 + y1) / 2, sz * (z + 0.0002));
			lip.rotation.z = lean;
			lip.castShadow = false;
			g.add(lip);
		}
	}
}

/** The waisted collar (銎首) forged between a spear's socket and its blade: eight-sided, pinched in the middle. */
function collar(g: THREE.Group, mats: RelicMats, y: number, r: number, h: number): void {
	const pts = [
		[r * 1.05, 0],
		[r * 0.8, h * 0.35],
		[r * 0.7, h * 0.5],
		[r * 0.8, h * 0.65],
		[r * 0.62, h]
	].map(([a, b]) => new THREE.Vector2(a, b));
	g.add(mesh(new THREE.LatheGeometry(pts, 8), mats.steel, 0, y));
}

/** A socket in gilt bronze cast as a dragon's head, the blade coming out of its mouth: a flared throat, two eyes, two horns swept back. */
function dragonSocket(g: THREE.Group, mats: RelicMats, y: number, r: number, h: number): void {
	const profile: THREE.Vector2[] = [
		[r + 0.002, 0],
		[r + 0.004, h * 0.18],
		[r + 0.0015, h * 0.42],
		[r + 0.006, h * 0.7],
		[r + 0.012, h * 0.92],
		[r + 0.009, h]
	].map(([x, yy]) => new THREE.Vector2(x, yy));
	const throat = mesh(new THREE.LatheGeometry(profile, 28), mats.giltBronze, 0, y);
	throat.scale.z = 0.8;
	g.add(throat);
	for (const s of [1, -1]) {
		const eye = mesh(new THREE.SphereGeometry(0.0042, 10, 8), mats.garnet, s * (r + 0.006), y + h * 0.62, 0.006);
		g.add(eye);
		const horn = mesh(new THREE.ConeGeometry(0.004, 0.05, 8), mats.giltBronze, s * (r + 0.012), y + h * 0.5, -0.006);
		horn.rotation.z = s * (Math.PI - 0.5);
		g.add(horn);
		const fang = mesh(new THREE.ConeGeometry(0.0022, 0.012, 6), mats.silver, s * (r + 0.004), y + h + 0.004, 0.007);
		g.add(fang);
	}
	for (let i = 0; i < 3; i++) {
		const ring = mesh(new THREE.TorusGeometry(r + 0.004 - i * 0.0008, 0.0022, 8, 22), mats.gold, 0, y + h * (0.1 + i * 0.12));
		ring.rotation.x = Math.PI / 2;
		ring.scale.y = 0.8;
		g.add(ring);
	}
}

/** A raised ridge down the middle of a blade, from `y0` to `y1`. */
function ridge(y0: number, y1: number, w: number, thick: number, mat: THREE.Material): THREE.Mesh {
	return mesh(
		sheet(
			ribbon(
				[
					[0, y0],
					[0, (y0 + y1) / 2],
					[0, y1]
				],
				(t) => w * (1 - t * 0.85)
			),
			thick,
			4
		),
		mat,
		0,
		0,
		-thick / 2
	);
}

/* ------------------------------------------------------------------ the Four Great Weapons */

/**
 * 槍, the spear, king of the hundred weapons: the White Dragon's. A leaf blade on a white-lacquered
 * shaft with a gold dragon wound up it, a white horsehair tassel and white ribbons under the head.
 */
export function dragonSpear(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-dragon-spear';
	const HEAD = 2.12;
	pole(g, mats, HEAD, 0.0145, coilLacquer(mats, 'white', 6.5));
	dragonSocket(g, mats, HEAD - 0.01, 0.013, 0.13);
	const leaf = new THREE.Shape();
	leaf.moveTo(-0.008, HEAD + 0.11);
	leaf.lineTo(0.008, HEAD + 0.11);
	leaf.bezierCurveTo(0.03, HEAD + 0.18, 0.022, HEAD + 0.34, 0, HEAD + 0.44);
	leaf.bezierCurveTo(-0.022, HEAD + 0.34, -0.03, HEAD + 0.18, -0.008, HEAD + 0.11);
	g.add(mesh(edgedPlate(leaf, 0.0075, 0.006), mats.steel));
	g.add(ridge(HEAD + 0.11, HEAD + 0.43, 0.0026, 0.0104, mats.steel));
	collar(g, mats, HEAD + 0.09, 0.011, 0.03);
	for (const sx of [-1, 1]) fuller(g, mats, sx * 0.0068, HEAD + 0.13, HEAD + 0.21, 0.0028, 0.0041, -sx * 0.06);
	const inlay = bladeInlay(0.03, 0.2, 'white', 'dragon');
	inlay.position.set(0, HEAD + 0.25, 0);
	inlay.children[0].position.z = 0.0058;
	inlay.children[1].position.z = -0.0058;
	g.add(inlay);
	const hair = plainSilk(mats, 'white');
	tassel(g, HEAD - 0.03, 0.017, hair, mats.giltBronze, 645);
	const silk = ribbonSilk(mats, 'white');
	g.add(ribbons(new THREE.Vector3(0, HEAD - 0.05, 0), new THREE.Vector3(0.6, 0, 0.8).normalize(), 0.62, 0.042, silk));
	g.add(ribbons(new THREE.Vector3(0, HEAD - 0.05, 0), new THREE.Vector3(-0.7, 0, 0.7).normalize(), 0.5, 0.042, silk));
	return g;
}

/**
 * 棍, the staff, forefather of the hundred weapons: the Blue Dragon's. Blue lacquer with a gold
 * dragon the whole length, gilt caps ringed at both ends, blue ribbons under the upper cap.
 */
export function dragonStaff(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-dragon-staff';
	const L = 1.92;
	const r = 0.0158;
	// a staff is cut from one tapering trunk of white wax-wood (白蠟杆): thicker at the butt, a little
	// lighter at the head, so it whips
	g.add(mesh(new THREE.CylinderGeometry(r * 0.86, r * 1.06, L - 0.24, 24, 1, true), coilLacquer(mats, 'blue', 7.5), 0, L / 2));
	// iron bands a hand's breadth inside each cap, where it strikes and is struck
	for (const y of [0.2, 0.26, L - 0.26, L - 0.2]) {
		const k = y / L;
		g.add(mesh(new THREE.CylinderGeometry(r * (1.06 - 0.2 * k) + 0.0022, r * (1.06 - 0.2 * k) + 0.0022, 0.016, 24), mats.darkIron, 0, y));
	}
	for (const [y0, flip] of [
		[0, false],
		[L - 0.12, true]
	] as const) {
		const rr = flip ? r * 0.86 : r * 1.06;
		const cap = mesh(new THREE.CylinderGeometry(rr + 0.003, rr + 0.003, 0.12, 24), mats.gold, 0, y0 + 0.06);
		g.add(cap);
		for (const k of [0.012, 0.034, 0.108]) {
			const ring = mesh(new THREE.TorusGeometry(rr + 0.0036, 0.0026, 8, 24), mats.giltBronze, 0, y0 + (flip ? 0.12 - k : k));
			ring.rotation.x = Math.PI / 2;
			g.add(ring);
		}
		const end = mesh(new THREE.SphereGeometry(rr + 0.003, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mats.gold, 0, flip ? L : 0);
		end.scale.y = 0.45;
		if (!flip) end.rotation.x = Math.PI;
		g.add(end);
	}
	const silk = ribbonSilk(mats, 'blue');
	g.add(ribbons(new THREE.Vector3(0, L - 0.15, 0), new THREE.Vector3(0.5, 0, 0.86).normalize(), 0.7, 0.045, silk));
	g.add(ribbons(new THREE.Vector3(0, L - 0.15, 0), new THREE.Vector3(-0.75, 0, 0.66).normalize(), 0.56, 0.045, silk));
	return g;
}

/**
 * A built hand weapon stands point down with its hilt at `top`; turn it over so it is made like every
 * other sword in the hall, from the butt at y = 0 to the point along +Y.
 */
function upright(name: string, weapon: THREE.Group, top: number): THREE.Group {
	const g = new THREE.Group();
	g.name = name;
	weapon.rotation.z = Math.PI;
	weapon.position.y = top;
	g.add(weapon);
	return g;
}

/**
 * The end of a Chinese hilt: no ring. A flared gilt collar under a cap cast as a ruyi cloud, three
 * lobes and a loop, and a short silk tassel (劍穗) from the loop. Returns the very end of the hilt.
 */
function pommel(g: THREE.Group, mats: RelicMats, y: number, silk: THREE.Material, seed: number): number {
	g.add(mesh(new THREE.CylinderGeometry(0.0128, 0.0152, 0.012, 18), mats.gold, 0, y + 0.006));
	for (const k of [-1, 0, 1]) {
		const lobe = mesh(new THREE.SphereGeometry(0.0118, 16, 12), mats.gold, k * 0.0128, y + 0.02 + (k === 0 ? 0.006 : 0), 0);
		lobe.scale.set(1, 0.82, 0.6);
		g.add(lobe);
	}
	// a groove between the lobes, chased in, reads as the cloud's curl
	for (const s of [1, -1]) {
		const curl = mesh(new THREE.TorusGeometry(0.0062, 0.0013, 6, 16, Math.PI * 1.4), mats.giltBronze, s * 0.0128, y + 0.021, 0.0072);
		curl.rotation.z = s > 0 ? 0.3 : Math.PI - 0.3;
		g.add(curl);
	}
	const loop = mesh(new THREE.TorusGeometry(0.0042, 0.0013, 6, 14), mats.gold, 0, y + 0.036, 0);
	g.add(loop);
	tassel(g, y + 0.034, 0.003, silk, mats.gold, seed, 0.085);
	return y + 0.04;
}

/** A grip bound in cord of a banner colour between two gilt collars, ending in the cloud pommel. Returns the end of the hilt. */
function hilt(g: THREE.Group, mats: RelicMats, y0: number, len: number, cord: THREE.Material, seed = 640): number {
	g.add(mesh(new THREE.CylinderGeometry(0.0135, 0.0125, len, 18), cord, 0, y0 + len / 2));
	for (let i = 0; i < Math.floor(len / 0.012); i++) {
		const wrap = mesh(new THREE.TorusGeometry(0.0134, 0.0016, 6, 18), cord, 0, y0 + 0.008 + i * 0.012);
		wrap.rotation.x = Math.PI / 2 + (i % 2 ? 0.16 : -0.16);
		g.add(wrap);
	}
	for (const y of [y0 + 0.004, y0 + len - 0.004]) g.add(mesh(new THREE.CylinderGeometry(0.0152, 0.0152, 0.01, 18), mats.gold, 0, y));
	return pommel(g, mats, y0 + len, cord, seed);
}

/** The Red Dragon's sabre: guard, point and hilt end in the hall's frame, for its scabbard. */
const SABRE = { TIP: 0.056, LB: 0.74, GRIP: 0.15 };
const SABRE_TOP = SABRE.TIP + SABRE.LB + 0.002 + SABRE.GRIP + 0.04;

/**
 * 刀, the sabre, marshal of the hundred weapons: the Red Dragon's. A single edge on a blade that
 * curves and broadens toward the point, a gold dragon let into the flat, a cupped gilt guard, a grip
 * bound in red and a gilt cloud at its end with a short red tassel. No ring at the butt: that is the
 * Samhan sword's.
 */
export function dragonSabre(mats: RelicMats): THREE.Group {
	const { TIP, LB, GRIP } = SABRE;
	const sword = new THREE.Group();
	// the blade's back and edge, guard (s = 0) to point (s = 1): it leans back as it goes and is widest two thirds down
	const back: Pt[] = [];
	const edge: Pt[] = [];
	for (let i = 0; i <= 40; i++) {
		const s = i / 40;
		const cx = -0.085 * s * s;
		const w = (0.031 + 0.02 * Math.sin(Math.min(1, s * 1.28) * Math.PI * 0.62)) * (s > 0.86 ? Math.max(0, 1 - ((s - 0.86) / 0.14) ** 1.6) : 1);
		const y = TIP + LB * (1 - s);
		back.push([cx - 0.012 - (s > 0.86 ? (s - 0.86) * 0.05 : 0), y]);
		edge.push([cx - 0.012 + w, y]);
	}
	sword.add(mesh(edgedPlate(poly([...back, ...edge.reverse()]), 0.0062, 0.0055, 4), mats.blade));
	// a fuller just under the back from the ricasso to two thirds down, following the curve
	for (let i = 0; i < 10; i++) {
		const s0 = 0.06 + i * 0.06;
		const s1 = s0 + 0.06;
		const x0 = -0.085 * s0 * s0 - 0.012 + 0.0055;
		const x1 = -0.085 * s1 * s1 - 0.012 + 0.0055;
		const y0 = TIP + LB * (1 - s1);
		const y1 = TIP + LB * (1 - s0);
		fuller(sword, mats, (x0 + x1) / 2, y0, y1, 0.0032, 0.0033, Math.atan2(x0 - x1, y1 - y0));
	}
	// the ricasso: a plain collar of steel (吞口) where the blade meets the guard
	sword.add(mesh(new THREE.BoxGeometry(0.036, 0.022, 0.009), mats.steel, 0.002, TIP + LB - 0.028));
	const inlay = bladeInlay(0.03, 0.46, 'red', 'dragon');
	inlay.position.set(0.004, TIP + LB * 0.5, 0);
	inlay.scale.set(0.8, 0.8, 1);
	inlay.rotation.z = -0.07;
	inlay.children[0].position.z = 0.0036;
	inlay.children[1].position.z = -0.0036;
	sword.add(inlay);
	// a cupped oval guard, the cup toward the hand
	const guard = mesh(new THREE.SphereGeometry(0.036, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2.6), mats.gold, 0, TIP + LB - 0.012);
	guard.scale.set(1, 0.7, 0.72);
	sword.add(guard);
	const top = hilt(sword, mats, TIP + LB + 0.002, GRIP, plainSilk(mats, 'red'), 641);
	return upright('crown-dragon-sabre', sword, top);
}

/** The sabre's scabbard: red lacquer following the blade's curve, gold mounts and a cloud-cut chape. */
export function dragonSabreSheath(mats: RelicMats): THREE.Group {
	const { TIP, LB } = SABRE;
	const guard = SABRE_TOP - (TIP + LB);
	return scabbard(mats, {
		y0: guard,
		y1: SABRE_TOP - TIP + 0.014,
		half: 0.023,
		tipHalf: 0.03,
		thick: 0.0085,
		centre: (t) => 0.085 * t * t - 0.006 + 0.006 * t,
		body: lacquerOf(mats, BANNER.red.lacquer),
		metal: mats.gold,
		style: 'tang',
		bands: 2
	});
}

/** A straight double-edged blade from the guard at `y1` down to a point at `y0`, `w` wide at the guard. */
function straightBlade(mats: RelicMats, y0: number, y1: number, w: number, color: BannerColor, steel: THREE.Material): THREE.Group {
	const g = new THREE.Group();
	const len = y1 - y0;
	const s = new THREE.Shape();
	s.moveTo(-w / 2, y1);
	s.lineTo(w / 2, y1);
	s.lineTo(w * 0.36, y0 + len * 0.1);
	s.quadraticCurveTo(w * 0.2, y0 + len * 0.03, 0, y0);
	s.quadraticCurveTo(-w * 0.2, y0 + len * 0.03, -w * 0.36, y0 + len * 0.1);
	s.lineTo(-w / 2, y1);
	g.add(mesh(edgedPlate(s, 0.0066, w * 0.3), steel));
	const inlay = bladeInlay(w * 0.62, len * 0.56, color, 'dragon');
	inlay.position.set(0, y0 + len * 0.62, 0);
	inlay.children[0].position.z = 0.0046;
	inlay.children[1].position.z = -0.0046;
	g.add(inlay);
	return g;
}

/**
 * The jian's medial ridge (脊): the blade is diamond in section, so a bright line runs down the middle
 * of each flat from the guard to the point, where the two bevels meet.
 */
function jianRidge(g: THREE.Group, mats: RelicMats, y0: number, y1: number, z: number): void {
	for (const sz of [1, -1]) {
		const line = mesh(new THREE.BoxGeometry(0.0011, (y1 - y0) * 0.94, 0.0012), mats.steel, 0, y0 + (y1 - y0) * 0.53, sz * z);
		line.castShadow = false;
		g.add(line);
	}
}

const JIAN = { TIP: 0.056, LB: 0.78, GRIP: 0.15 };
const JIAN_TOP = JIAN.TIP + JIAN.LB + 0.012 + JIAN.GRIP + 0.04;

/**
 * 劍, the straight sword, gentleman of the hundred weapons: the Black Dragon's. Two edges and a
 * point, a gold dragon down each flat, a guard cut as a dragon's brow, a grip bound in black, and the
 * old jade fittings of a Chinese gentleman's sword (玉具劍): a jade disc at the end of the hilt and a
 * jade slide and chape on its scabbard. A short black tassel.
 */
export function dragonJian(mats: RelicMats): THREE.Group {
	const { TIP, LB, GRIP } = JIAN;
	const sword = new THREE.Group();
	sword.add(straightBlade(mats, TIP, TIP + LB, 0.038, 'black', mats.blade));
	jianRidge(sword, mats, TIP, TIP + LB, 0.0046);
	// the guard: a brow that sweeps down to two points either side of the blade
	const gy = TIP + LB;
	const brow = poly([
		[-0.05, gy - 0.026],
		[-0.036, gy - 0.004],
		[-0.014, gy + 0.004],
		[0, gy + 0.014],
		[0.014, gy + 0.004],
		[0.036, gy - 0.004],
		[0.05, gy - 0.026],
		[0.03, gy - 0.016],
		[0.02, gy - 0.02],
		[0, gy - 0.012],
		[-0.02, gy - 0.02],
		[-0.03, gy - 0.016]
	]);
	sword.add(mesh(edgedPlate(brow, 0.018, 0.003, 4), mats.gold));
	for (const s of [1, -1]) sword.add(mesh(new THREE.SphereGeometry(0.0036, 10, 8), mats.jadeGreen, s * 0.017, gy - 0.006, 0.0125));
	const cord = plainSilk(mats, 'black');
	const end = hilt(sword, mats, gy + 0.012, GRIP, cord, 649);
	// the jade disc (劍首) capping the hilt over the cloud
	const disc = mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.007, 32), mats.jade, 0, end - 0.012);
	sword.add(disc);
	const bi = mesh(new THREE.TorusGeometry(0.012, 0.0016, 6, 28), mats.jadeGreen, 0, end - 0.0085);
	bi.rotation.x = Math.PI / 2;
	sword.add(bi);
	return upright('crown-dragon-jian', sword, end);
}

/** The jian's scabbard: black lacquer with a jade slide on its face and a jade chape. */
export function dragonJianSheath(mats: RelicMats): THREE.Group {
	const { TIP, LB } = JIAN;
	return scabbard(mats, {
		y0: JIAN_TOP - (TIP + LB) + 0.002,
		y1: JIAN_TOP - TIP + 0.014,
		half: 0.024,
		tipHalf: 0.02,
		thick: 0.0082,
		body: lacquerOf(mats, BANNER.black.lacquer),
		metal: mats.gold,
		jade: mats.jade,
		style: 'jade'
	});
}

/* ------------------------------------------------------------------ the arms of the Four Beasts */

/**
 * 鐵鞭, the iron mace: the White Tiger's. A bar of iron in eleven joints like a bamboo cane, thick at
 * the hand and narrowing to a blunt bud, on a hilt bound in white with tiger stripes and a gilt cloud
 * at its end. No edge at all: it breaks what armour turns.
 */
export function ironMace(mats: RelicMats): THREE.Group {
	const TIP = 0.056;
	const LB = 0.66;
	const mace = new THREE.Group();
	const N = 11;
	for (let i = 0; i < N; i++) {
		// joint i runs from the guard (i = 0) down to the tip
		const s0 = i / N;
		const r0 = 0.0165 - s0 * 0.0055;
		const r1 = 0.0165 - ((i + 1) / N) * 0.0055;
		const h = LB / N;
		const y = TIP + LB - (i + 0.5) * h;
		const seg = mesh(new THREE.CylinderGeometry(r0 * 0.9, r1 * 0.9, h, 12), mats.darkIron, 0, y);
		mace.add(seg);
		const node = mesh(new THREE.TorusGeometry(r0 + 0.0008, 0.0034, 8, 20), mats.greyIron, 0, y + h / 2);
		node.rotation.x = Math.PI / 2;
		mace.add(node);
	}
	const bud = mesh(new THREE.SphereGeometry(0.0125, 14, 12), mats.greyIron, 0, TIP + 0.006);
	bud.scale.y = 1.25;
	mace.add(bud);
	const gy = TIP + LB;
	mace.add(mesh(new THREE.CylinderGeometry(0.034, 0.03, 0.012, 8), mats.gold, 0, gy + 0.006));
	const white = plainSilk(mats, 'white');
	const top = hilt(mace, mats, gy + 0.014, 0.16, white, 662);
	// tiger stripes: uneven black bands round the white grip
	const stripe = plainSilk(mats, 'black');
	const rand = rng(662);
	for (let i = 0; i < 7; i++) {
		const band = mesh(new THREE.CylinderGeometry(0.0146, 0.0146, 0.004 + rand() * 0.006, 16, 1, true), stripe, 0, gy + 0.03 + i * 0.02 + rand() * 0.006);
		band.rotation.z = (rand() - 0.5) * 0.3;
		mace.add(band);
	}
	return upright('crown-iron-mace', mace, top);
}

const PAIR = { TIP: 0.056, LB: 0.68, GRIP: 0.14, X: 0.021 };
const PAIR_TOP = PAIR.TIP + PAIR.LB + 0.012 + PAIR.GRIP + 0.04;

/**
 * 雙股劍, the paired swords: the Red Fowl's. Two slender straight swords made as one, each flat on
 * its inner face and guarded on its outer side only, so the two lie together in one scabbard. Red
 * grips, gilt cloud pommels, short red tassels. They stand side by side as they are carried.
 */
export function pairedSwords(mats: RelicMats): THREE.Group {
	const { TIP, LB, GRIP, X } = PAIR;
	const g = new THREE.Group();
	g.name = 'crown-paired-swords';
	const cord = plainSilk(mats, 'red');
	for (const s of [1, -1]) {
		const sword = new THREE.Group();
		sword.add(straightBlade(mats, TIP, TIP + LB, 0.03, 'red', mats.blade));
		jianRidge(sword, mats, TIP, TIP + LB, 0.0044);
		const gy = TIP + LB;
		// half a guard: a wing on the outer side
		const wing = poly([
			[0, gy + 0.012],
			[s * 0.016, gy + 0.004],
			[s * 0.044, gy + 0.012],
			[s * 0.058, gy - 0.014],
			[s * 0.034, gy - 0.008],
			[s * 0.018, gy - 0.016],
			[0, gy - 0.01],
			[-s * 0.012, gy - 0.004]
		]);
		sword.add(mesh(edgedPlate(wing, 0.016, 0.003, 4), mats.gold));
		hilt(sword, mats, gy + 0.012, GRIP, cord, s > 0 ? 710 : 711);
		const up = upright('paired-sword', sword, PAIR_TOP);
		up.position.x = s * X;
		g.add(up);
	}
	return g;
}

/** One red scabbard for the two, as wide as both blades laid together. */
export function pairedSheath(mats: RelicMats): THREE.Group {
	const { TIP, LB, X } = PAIR;
	return scabbard(mats, {
		y0: PAIR_TOP - (TIP + LB) + 0.002,
		y1: PAIR_TOP - TIP + 0.014,
		half: X + 0.021,
		tipHalf: X + 0.012,
		thick: 0.0088,
		body: lacquerOf(mats, BANNER.red.lacquer),
		metal: mats.gold,
		style: 'tang',
		bands: 3
	});
}

/**
 * 靑龍偃月刀, the Green Dragon crescent blade: the Blue Dragon's. A great curved blade comes out of a
 * gilt dragon's mouth on a blue shaft wound with a gold dragon. Its back is notched below the point
 * and carries a spur with a ring, where a blue tassel hangs. A gold dragon is let into the flat.
 */
export function crescentBlade(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-crescent-blade';
	const HEAD = 1.62;
	pole(g, mats, HEAD, 0.0155, coilLacquer(mats, 'blue', 5.5));
	dragonSocket(g, mats, HEAD - 0.01, 0.014, 0.15);
	const B = HEAD + 0.12;
	// the blade in its own plane: the edge bellies out to +x, the back runs up the −x side to a notch and a hooked point
	const edge: Pt[] = [];
	for (let i = 0; i <= 30; i++) {
		const t = i / 30;
		edge.push([0.012 + Math.sin(t * Math.PI * 0.86) * 0.118 - t * t * 0.07, B + t * 0.62]);
	}
	const back: Pt[] = [
		[-0.058, B + 0.6],
		[-0.03, B + 0.52],
		[-0.05, B + 0.49],
		[-0.064, B + 0.44],
		[-0.03, B + 0.42],
		[-0.024, B + 0.3],
		[-0.022, B + 0.16],
		[-0.014, B + 0.04],
		[-0.012, B]
	];
	g.add(mesh(edgedPlate(poly([...edge, ...back]), 0.0078, 0.007, 6), mats.blade));
	// a groove along the back of the blade, the length of the shaft's line
	fuller(g, mats, -0.006, B + 0.05, B + 0.38, 0.004, 0.0043, 0.02);
	// the back's saw teeth below the spur, as the Ming pictures cut them
	for (let i = 0; i < 4; i++) {
		const tooth = mesh(new THREE.ConeGeometry(0.006, 0.014, 3), mats.blade, -0.026 - (i % 2) * 0.001, B + 0.33 + i * 0.022, 0);
		tooth.rotation.z = Math.PI / 2 + 0.4;
		tooth.scale.z = 0.5;
		g.add(tooth);
	}
	const inlay = bladeInlay(0.07, 0.36, 'blue', 'dragon');
	inlay.position.set(0.03, B + 0.24, 0);
	inlay.children[0].position.z = 0.0046;
	inlay.children[1].position.z = -0.0046;
	g.add(inlay);
	// the spur on the back, its ring, and the tassel
	const ring = mesh(new THREE.TorusGeometry(0.011, 0.0026, 8, 20), mats.gold, -0.07, B + 0.428, 0);
	g.add(ring);
	const blue = plainSilk(mats, 'blue');
	const hang = new THREE.Group();
	tassel(hang, 0, 0.004, blue, mats.gold, 668, 0.2);
	hang.position.set(-0.07, B + 0.412, 0);
	g.add(hang);
	const silk = ribbonSilk(mats, 'blue');
	g.add(ribbons(new THREE.Vector3(0, HEAD - 0.04, 0), new THREE.Vector3(0.55, 0, 0.84).normalize(), 0.66, 0.044, silk));
	g.add(ribbons(new THREE.Vector3(0, HEAD - 0.04, 0), new THREE.Vector3(-0.7, 0, 0.7).normalize(), 0.52, 0.044, silk));
	return g;
}

/**
 * 丈八蛇矛, the serpent spear: the Black Tortoise's. The blade waves like a snake going through
 * grass and ends in a forked tongue, on a black shaft wound with a gold serpent. Black tassel, black
 * ribbons. The Black Tortoise of the north is a tortoise with a serpent wound round it.
 */
export function serpentSpear(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-serpent-spear';
	// 丈八, eighteen spans, would be 4.15 m by the Han foot: a storyteller's boast. The hall's spear is
	// one a horseman can swing, about 3.15 m from butt to tongue.
	const HEAD = 2.45;
	pole(g, mats, HEAD, 0.0155, coilLacquer(mats, 'black', 13, 'serpent'));
	// a plain flared socket with three gold rings
	g.add(mesh(new THREE.CylinderGeometry(0.011, 0.0185, 0.14, 18), mats.giltBronze, 0, HEAD + 0.05));
	for (const y of [HEAD - 0.004, HEAD + 0.05, HEAD + 0.11]) {
		const ring = mesh(new THREE.TorusGeometry(0.0186 - (y - HEAD) * 0.05, 0.003, 8, 22), mats.gold, 0, y);
		ring.rotation.x = Math.PI / 2;
		g.add(ring);
	}
	const B = HEAD + 0.11;
	const LEN = 0.55;
	const left: Pt[] = [];
	const right: Pt[] = [];
	for (let i = 0; i <= 60; i++) {
		const t = i / 60;
		const cx = Math.sin(t * Math.PI * 4.5) * 0.02 * Math.min(1, t * 5) * (1 - t * 0.5);
		// the blade broadens as it climbs and swells into a snake's head below the tongue, the way the
		// Romance's pictures draw it, then narrows quickly to the fork
		const rise = Math.sin(Math.min(1, t * 6) * Math.PI * 0.5);
		const head = Math.exp(-((t - 0.8) ** 2) / 0.012);
		const w = (0.009 + 0.008 * rise + 0.008 * t + 0.016 * head) * (t > 0.93 ? 1 - (t - 0.93) * 8 : 1);
		left.push([cx - w, B + t * LEN]);
		right.push([cx + w, B + t * LEN]);
	}
	// the tongue: the point splits in two
	const tip = left[left.length - 1];
	const tipR = right[right.length - 1];
	const mid = (tip[0] + tipR[0]) / 2;
	const fork: Pt[] = [
		[tipR[0] + 0.006, B + LEN + 0.05],
		[mid + 0.002, B + LEN + 0.012],
		[mid, B + LEN - 0.004],
		[mid - 0.002, B + LEN + 0.012],
		[tip[0] - 0.006, B + LEN + 0.05]
	];
	// the ridge follows the snake down the middle of the blade
	const spine: Pt[] = right.map((p, i) => [(p[0] + left[i][0]) / 2, p[1]]);
	g.add(mesh(edgedPlate(poly([...right, ...fork, ...[...left].reverse()]), 0.0092, 0.0068, 4), mats.blade));
	g.add(mesh(sheet(ribbon(spine.filter((_, i) => i % 3 === 0), (t) => 0.0026 * (1 - t * 0.5)), 0.0118, 4), mats.steel, 0, 0, -0.0059));
	const black = plainSilk(mats, 'black');
	tassel(g, HEAD - 0.03, 0.017, black, mats.gold, 663);
	const silk = ribbonSilk(mats, 'black');
	g.add(ribbons(new THREE.Vector3(0, HEAD - 0.05, 0), new THREE.Vector3(0.6, 0, 0.8).normalize(), 0.62, 0.042, silk));
	g.add(ribbons(new THREE.Vector3(0, HEAD - 0.05, 0), new THREE.Vector3(-0.7, 0, 0.7).normalize(), 0.5, 0.042, silk));
	return g;
}
