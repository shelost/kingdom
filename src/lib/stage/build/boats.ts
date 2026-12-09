import * as THREE from 'three';
import { rng, type P2 } from './geo';
import { bevelGeometry, surface } from './kit';
import { figureGeometry, course, along, type Course, type Dress, type Role } from './people';
import { PART, piece, merge, blob, lathe, rod, rigMaterial, contactMaterial, contactDisc, type Paint, type RigUniforms, type V3 } from './rig';

/**
 * Stylized 7th-century ships for /stage, one per kingdom board (static/ship_*.png) at the canon's
 * real sizes (visual-canon.json → ships): flat-bottomed timber hulls with raked transom ends (never
 * a European keel), battened lug sails, oar galleries, stern castles and the kingdom banner. Plus
 * the river craft every capital had: ferries and fishing skiffs, and Jeju's log raft (teu).
 * Crews are baked into the hull at true size (a man is 1.65 m), so the scale reads at a glance.
 */

export type BoatKind = 'tangTower' | 'tang' | 'goguryeo' | 'silla' | 'baekje' | 'yamato' | 'tamla' | 'ayuta' | 'ferry' | 'skiff' | 'teu';

type Parts = THREE.BufferGeometry[];

const col = (hex: string) => new THREE.Color(hex);

type HullSpec = {
	L: number;
	B: number;
	/** Deck edge above the waterline, midships. */
	D: number;
	draft: number;
	sheerBow: number;
	sheerStern: number;
	/** Half-beam at the ends as a share of the midships half-beam. */
	bowW: number;
	sternW: number;
	/** How far the transoms lean out at the top. */
	bowRake: number;
	sternRake: number;
	/** Bulwark height above the deck. */
	bulwark: number;
	/** Hull colour by length fraction (0 stern, 1 bow) and height. */
	paint: (u: number, y: number) => THREE.Color;
	deck: string;
	rail: string;
};

/** Hull colour bands: dark wet bottom, strakes every `strake` metres, an optional top band. */
function strakes(base: string, dark: string, o: { strake?: number; band?: [string, number]; ports?: [number, number]; L: number; bottom?: string }): (u: number, y: number) => THREE.Color {
	const cb = col(base);
	const cd = col(dark);
	const bottom = col(o.bottom ?? '#2e2620');
	const band = o.band ? col(o.band[0]) : null;
	const out = new THREE.Color();
	const s = o.strake ?? 0.42;
	const wet = col('#3e3a2a');
	return (u, y) => {
		if (y < 0.05) return out.copy(bottom);
		if (band && o.band && y > o.band[1]) return out.copy(band);
		if (o.ports && Math.abs(y - o.ports[0]) < 0.13 && ((u * o.L) % o.ports[1]) < 0.36 && u > 0.12 && u < 0.86) return out.copy(cd).multiplyScalar(0.45);
		if (((y + 10) % s) / s < 0.16) return out.copy(cd);
		// each plank its own board: a little lighter or darker than the next
		const k = Math.floor((y + 10) / s);
		const tone = 1 + (((k * 7919) % 13) / 13 - 0.5) * 0.14;
		out.copy(cb).multiplyScalar(tone);
		// the wet line: the planks just above the water are dark with it
		if (y < 0.22) out.lerp(wet, 0.55 * (1 - y / 0.22));
		return out;
	};
}

function width(h: HullSpec, u: number): number {
	const st = THREE.MathUtils.smoothstep(u, 0, 0.42);
	const bw = 1 - THREE.MathUtils.smoothstep(u, 0.55, 1);
	return (h.sternW + (1 - h.sternW) * st) * (h.bowW + (1 - h.bowW) * bw);
}

function sheer(h: HullSpec, u: number): number {
	return h.D + h.sheerStern * Math.pow(1 - u, 2.5) + h.sheerBow * Math.pow(u, 2.5);
}

/** Close an open section polyline into a fan (the transom planks). */
function cap(pts: THREE.Vector3[]): THREE.BufferGeometry {
	const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
	const pos: number[] = [c.x, c.y, c.z];
	for (const p of pts) pos.push(p.x, p.y, p.z);
	const idx: number[] = [];
	for (let j = 1; j < pts.length; j++) idx.push(0, j, j + 1);
	idx.push(0, pts.length, 1);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** Shown alone in the hall: more sections, and the fittings (`fit`) that a fleet seen from afar leaves off. */
let FINE = false;

/** A lofted flat-bottomed hull with raked transom bow and stern, its deck and its rails. */
function hull(p: Parts, h: HullSpec): void {
	const N = FINE ? 40 : 16;
	const rows: THREE.Vector3[][] = [];
	const deckRows: THREE.Vector3[][] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const z0 = -h.L / 2 + h.L * u;
		const b = (h.B / 2) * width(h, u);
		// a hanseon's floor is broad and flat: thick planks laid side by side, the sides rising off its edge
		const bb = b * (FINE ? 0.74 : 0.62);
		const yt = sheer(h, u);
		const yb = -h.draft * (1 - 0.75 * Math.pow(Math.abs(2 * u - 1), 3));
		const rake = Math.pow(Math.abs(2 * u - 1), 4) * (u < 0.5 ? -h.sternRake : h.bowRake);
		const sec: [number, number][] = [
			[b, yt],
			[b * 1.02, yt - (yt - yb) * 0.35],
			[b * 0.92, yt - (yt - yb) * 0.72],
			[bb, yb + (yt - yb) * 0.08],
			[bb * 0.45, yb],
			[-bb * 0.45, yb],
			[-bb, yb + (yt - yb) * 0.08],
			[-b * 0.92, yt - (yt - yb) * 0.72],
			[-b * 1.02, yt - (yt - yb) * 0.35],
			[-b, yt]
		];
		// shown alone, each side of the section is cut finer, so the strakes painted on it read as planks
		const k = FINE ? 7 : 1;
		const dense: [number, number][] = [];
		for (let j = 0; j < sec.length - 1; j++)
			for (let t = 0; t < k; t++) dense.push([sec[j][0] + ((sec[j + 1][0] - sec[j][0]) * t) / k, sec[j][1] + ((sec[j + 1][1] - sec[j][1]) * t) / k]);
		dense.push(sec[sec.length - 1]);
		rows.push(dense.map(([x, y]) => new THREE.Vector3(x, y, z0 + rake * ((y - yb) / (yt - yb || 1)))));
		const yd = yt - h.bulwark;
		const kd = (yd - yb) / (yt - yb || 1);
		const across = FINE ? Math.max(2, Math.round((h.B * 0.97) / 0.1)) : 1;
		const drow: THREE.Vector3[] = [];
		for (let j = 0; j <= across; j++) drow.push(new THREE.Vector3(b * 0.97 * (1 - (2 * j) / across), yd, z0 + rake * kd));
		deckRows.push(drow);
	}
	const zero = (r: THREE.Vector3[][]) => r.map((row) => row.map(() => [0, 0] as [number, number]));
	const paint: Paint = (_x, y, z, out) => {
		out.copy(h.paint((z + h.L / 2) / h.L, y));
	};
	p.push(piece(surface(rows, zero(rows), new THREE.Vector3(1, 0, 0)), paint, { grad: 0.18 }));
	p.push(piece(cap(rows[0]), paint, { grad: 0.18 }));
	p.push(piece(cap(rows[N]), paint, { grad: 0.18 }));
	const deckC = col(h.deck);
	const seam = deckC.clone().multiplyScalar(0.62);
	// deck planks run fore and aft, a seam every 30 cm
	const planks: Paint = (x, _y, _z, out) => {
		const k = (x + 20) / 0.3;
		out.copy(FINE && k - Math.floor(k) < 0.34 ? seam : deckC);
	};
	p.push(piece(surface(deckRows, zero(deckRows), new THREE.Vector3(0, 1, 0)), planks, { grad: 0 }));
	const r = Math.max(0.04, h.B * 0.012);
	const last = rows[0].length - 1;
	for (const side of [0, last]) {
		for (let i = 0; i < N; i++) p.push(piece(rod(r, rows[i][side].toArray() as [number, number, number], rows[i + 1][side].toArray() as [number, number, number], 5), h.rail, { grad: 0 }));
	}
}

/** Deck height (top of the deck planks) at a length fraction. */
function deckAt(h: HullSpec, u: number): number {
	return sheer(h, u) - h.bulwark;
}

/** A point on the hull's side: `f` 0 at the gunwale, 1 a third of the way down to the floor; `s` the side. */
function sidePt(h: HullSpec, u: number, f: number, s: number): THREE.Vector3 {
	const z0 = -h.L / 2 + h.L * u;
	const b = (h.B / 2) * width(h, u);
	const yt = sheer(h, u);
	const yb = -h.draft * (1 - 0.75 * Math.pow(Math.abs(2 * u - 1), 3));
	const rake = Math.pow(Math.abs(2 * u - 1), 4) * (u < 0.5 ? -h.sternRake : h.bowRake);
	// down the section's own polyline: gunwale, the turn of the side, the chine where the floor begins
	const bb = b * 0.74;
	const sec: [number, number, number][] = [
		[0, b, 0],
		[1, b * 1.02, 0.35],
		[2.057, b * 0.92, 0.72],
		[2.629, bb, 0.92]
	];
	let x = bb;
	let dep = 0.92;
	for (let i = 0; i < sec.length - 1; i++) {
		const [f0, x0, d0] = sec[i];
		const [f1, x1, d1] = sec[i + 1];
		if (f <= f1) {
			const t = (f - f0) / (f1 - f0);
			x = x0 + (x1 - x0) * t;
			dep = d0 + (d1 - d0) * t;
			break;
		}
	}
	const y = yt - (yt - yb) * dep;
	return new THREE.Vector3(s * x, y, z0 + rake * ((y - yb) / (yt - yb || 1)));
}

type Fit = {
	/** Timber of the fittings: wales, beams, rudder, windlass. */
	wood: string;
	/** Heights of the wales on the side, as `sidePt`'s `f`. */
	wales?: number[];
	/** How many crossbeams (가룡목) run through the hull and show their ends outside. */
	beams?: number;
	/** Masts' foot positions along z, for the partners round them, the jars and the coils. */
	masts?: number[];
	/** A wooden anchor at the bow on a windlass (호롱), as Korean ships carry. */
	anchor?: boolean;
	/** Onggi water jars lashed on deck. */
	jars?: number;
	/** The tiller's length. */
	tiller?: number;
};

/**
 * What makes a hull a working ship, close to: heavy wales along the sides; the crossbeams that run
 * through the planking and stand out past it (the Korean hull's 가룡목, seen on the Sinan and
 * Taean wrecks' kin); a big axial rudder hung through the stern transom with its tiller; a windlass and
 * a wooden anchor with a stone stock at the bow; mast partners; water jars and coiled rope on deck.
 * Only on a ship shown alone.
 */
function fit(p: Parts, h: HullSpec, o: Fit): void {
	if (!FINE) return;
	const wood = o.wood;
	const dark = '#2e2118';
	const r = Math.max(0.045, h.B * 0.013);
	// the strakes' seams: a thin dark line where each plank meets the next, down to the chine
	for (let f = 0.5; f < 2.6; f += 0.32) {
		for (const s of [1, -1]) {
			const n = 24;
			for (let i = 0; i < n; i++) {
				const a = sidePt(h, 0.02 + (0.96 * i) / n, f, s);
				const b = sidePt(h, 0.02 + (0.96 * (i + 1)) / n, f, s);
				a.x += s * 0.012;
				b.x += s * 0.012;
				p.push(piece(rod(0.014, a.toArray() as V3, b.toArray() as V3, 3), '#3a2a1e', { grad: 0 }));
			}
		}
	}
	// the transoms are planked across, bow and stern, each plank's edge a line
	for (const [u, dz] of [[0.0005, -0.03], [0.9995, 0.03]] as const) {
		for (let f = 0.25; f < 2.6; f += 0.3) {
			const a = sidePt(h, u, f, 1);
			const b = sidePt(h, u, f, -1);
			p.push(piece(rod(0.016, [a.x, a.y, a.z + dz], [b.x, b.y, b.z + dz], 3), '#3a2a1e', { grad: 0 }));
		}
	}
	for (const f of o.wales ?? [0.3, 0.75]) {
		for (const s of [1, -1]) {
			const n = 30;
			for (let i = 0; i < n; i++) {
				const a = sidePt(h, 0.03 + (0.94 * i) / n, f, s);
				const b = sidePt(h, 0.03 + (0.94 * (i + 1)) / n, f, s);
				a.x += s * r * 0.8;
				b.x += s * r * 0.8;
				p.push(piece(rod(r, a.toArray() as V3, b.toArray() as V3, 6), dark, { grad: 0 }));
			}
		}
	}
	// the crossbeams' ends, square, standing a hand out of the planking
	const nb = o.beams ?? Math.max(3, Math.round(h.L / 3));
	for (let i = 0; i < nb; i++) {
		const u = 0.14 + (0.72 * (i + 0.5)) / nb;
		for (const s of [1, -1]) {
			const q = sidePt(h, u, 0.5, s);
			const w = Math.max(0.1, h.B * 0.03);
			const g = new THREE.BoxGeometry(0.26 + h.B * 0.02, w, w);
			g.translate(q.x + s * 0.08, q.y, q.z);
			p.push(piece(g, wood, { grad: 0.1 }));
		}
	}
	// the rudder: a broad blade hung behind the stern transom on a post through it, the tiller over the deck
	// the post runs up the raked transom's face, from the blade below the floor to the tiller over the deck
	const yb0 = -h.draft * 0.25;
	const top = sheer(h, 0) + 0.3;
	const zLow = -h.L / 2 - 0.08;
	const zTop = -h.L / 2 - h.sternRake - 0.08;
	const chord = Math.max(0.6, h.L * 0.07);
	const bh = h.draft * 1.15 + 0.3;
	const blade = new THREE.BoxGeometry(Math.max(0.06, h.B * 0.016), bh, chord);
	blade.translate(0, yb0 - bh / 2 + 0.25, zLow - chord / 2);
	p.push(piece(blade, wood, { grad: 0.25 }));
	p.push(piece(rod(Math.max(0.07, h.B * 0.016), [0, yb0 - bh + 0.3, zLow], [0, top + 0.25, zTop], 8), wood, { grad: 0.1 }));
	const tl = o.tiller ?? Math.min(4, h.L * 0.16);
	p.push(piece(rod(0.045, [0, top + 0.15, zTop + 0.02], [0, top + 0.05, zTop + 0.1 + tl], 6), dark, { grad: 0 }));
	// the windlass across the bow, between two posts, and the anchor hung off the bow transom
	if (o.anchor !== false) {
		const u = 0.9;
		const dy = deckAt(h, u);
		const zb = -h.L / 2 + h.L * u;
		const bw = (h.B / 2) * width(h, u) * 0.8;
		for (const s of [1, -1]) p.push(piece(rod(0.07, [s * bw, dy, zb], [s * bw, dy + 0.75, zb], 6), wood, { grad: 0.1 }));
		p.push(piece(rod(0.12, [-bw, dy + 0.55, zb], [bw, dy + 0.55, zb], 10), wood, { grad: 0.1 }));
		for (let k = 0; k < 4; k++) {
			const g = new THREE.TorusGeometry(0.15, 0.035, 6, 14);
			g.rotateY(Math.PI / 2);
			g.translate(-bw * 0.5 + k * 0.08, dy + 0.55, zb);
			p.push(piece(g, '#8a7350', { grad: 0 }));
		}
		const bowZ = h.L / 2 + h.bowRake * 0.5;
		const ay = sheer(h, 1) - 0.4;
		const sh = Math.max(1.4, h.L * 0.09);
		p.push(piece(rod(0.06, [0.5, ay, bowZ + 0.15], [0.5, ay - sh, bowZ + 0.35], 6), dark, { grad: 0 }));
		for (const s of [1, -1]) p.push(piece(rod(0.05, [0.5, ay - sh, bowZ + 0.35], [0.5 + s * 0.15, ay - sh + 0.55, bowZ + 0.75], 5), dark, { grad: 0 }));
		const stock = new THREE.BoxGeometry(0.7, 0.18, 0.2);
		stock.translate(0.5, ay - sh * 0.25, bowZ + 0.2);
		p.push(piece(stock, '#8f8a80', { grad: 0.2 }));
		p.push(piece(rod(0.03, [0.5, ay, bowZ + 0.15], [0.4, sheer(h, 0.95), h.L / 2 - 0.6], 4), '#8a7350', { grad: 0 }));
	}
	// mast partners, a coil of rope at each mast, and the water jars
	const jars = o.jars ?? 2;
	(o.masts ?? []).forEach((z, mi) => {
		const u = (z + h.L / 2) / h.L;
		const dy = deckAt(h, u);
		const g = new THREE.BoxGeometry(0.7, 0.35, 0.7);
		g.translate(0, dy + 0.17, z);
		p.push(piece(g, wood, { grad: 0.15 }));
		const coil = new THREE.TorusGeometry(0.28, 0.07, 6, 16);
		coil.rotateX(Math.PI / 2);
		coil.translate(0.75, dy + 0.07, z + 0.4);
		p.push(piece(coil, '#9c8560', { grad: 0 }));
		if (mi < jars) {
			const jar = lathe([[0.001, 0], [0.16, 0.02], [0.27, 0.22], [0.3, 0.38], [0.22, 0.56], [0.15, 0.6], [0.17, 0.64], [0.001, 0.64]], 14);
			for (const dx of [-0.75, -1.3]) {
				const j = jar.clone();
				j.translate(dx, dy, z - 0.6);
				p.push(piece(j, '#4a3226', { grad: 0.3 }));
			}
			jar.dispose();
		}
	});
}

/** A crenellated parapet of boards along both gunwales, with arrow slits: the Tang warship's 女牆. */
function parapet(p: Parts, h: HullSpec, color: string, from = 0.12, to = 0.88): void {
	if (!FINE) return;
	const n = Math.round((h.L * (to - from)) / 0.9);
	for (let i = 0; i < n; i++) {
		const u = from + ((to - from) * (i + 0.5)) / n;
		for (const s of [1, -1]) {
			const q = sidePt(h, u, 0, s);
			const g = new THREE.BoxGeometry(0.1, i % 2 ? 0.75 : 0.55, 0.78);
			g.translate(q.x - s * 0.05, q.y + (i % 2 ? 0.37 : 0.27), q.z);
			p.push(piece(g, color, { grad: 0.15 }));
		}
	}
}

/** Round hide shields hung along the rail, as warships carried them. */
function shields(p: Parts, h: HullSpec, colors: string[], from = 0.2, to = 0.8): void {
	if (!FINE) return;
	const n = Math.round((h.L * (to - from)) / 1.1);
	for (let i = 0; i < n; i++) {
		const u = from + ((to - from) * (i + 0.5)) / n;
		for (const s of [1, -1]) {
			const q = sidePt(h, u, 0.15, s);
			const g = new THREE.CylinderGeometry(0.42, 0.42, 0.06, 18);
			g.rotateZ(Math.PI / 2);
			g.translate(q.x + s * 0.06, q.y, q.z);
			p.push(piece(g, colors[i % colors.length], { grad: 0.1 }));
			const boss = blob(0.06, 0.1, 0.1, q.x + s * 0.11, q.y, q.z, 8);
			p.push(piece(boss, '#c9a24a', { grad: 0 }));
		}
	}
}

const GILT = '#d9ab45';

/**
 * A gilt phoenix standing on a post, after the one that crowns the Baekje Gilt-bronze Incense Burner
 * (6th–7th c., found at Neungsan-ri in 1993): breast out, wings half raised, the tail sweeping up
 * behind in long plumes. `s` is its height in metres; it faces +z.
 */
function phoenix(p: Parts, x: number, y: number, z: number, s: number): void {
	const k = s / 1.6;
	p.push(piece(blob(0.2 * k, 0.32 * k, 0.26 * k, x, y + 0.45 * k, z + 0.05 * k, 12), GILT, { grad: 0.2 }));
	p.push(piece(rod(0.07 * k, [x, y + 0.6 * k, z + 0.15 * k], [x, y + 1.05 * k, z + 0.32 * k], 8), GILT, { grad: 0 }));
	p.push(piece(blob(0.1 * k, 0.11 * k, 0.14 * k, x, y + 1.12 * k, z + 0.38 * k, 10), GILT, { grad: 0 }));
	const beak = new THREE.ConeGeometry(0.035 * k, 0.16 * k, 6);
	beak.rotateX(Math.PI / 2);
	beak.translate(x, y + 1.1 * k, z + 0.56 * k);
	p.push(piece(beak, GILT, { grad: 0 }));
	// the crest: three plumes off the crown
	for (let i = 0; i < 3; i++) p.push(piece(rod(0.015 * k, [x, y + 1.2 * k, z + 0.36 * k], [x + (i - 1) * 0.06 * k, y + 1.42 * k, z + (0.2 - i * 0.05) * k], 4), GILT, { grad: 0 }));
	// the wings, half raised
	for (const sx of [1, -1]) {
		const w = blob(0.05 * k, 0.32 * k, 0.24 * k, x + sx * 0.24 * k, y + 0.7 * k, z, 10);
		w.rotateZ(0);
		p.push(piece(w, GILT, { grad: 0.1 }));
		p.push(piece(rod(0.02 * k, [x + sx * 0.24 * k, y + 0.95 * k, z], [x + sx * 0.42 * k, y + 1.2 * k, z - 0.12 * k], 4), GILT, { grad: 0 }));
	}
	// the tail: five plumes sweeping back and up, curling at their tips
	for (let i = 0; i < 5; i++) {
		const sp = (i - 2) * 0.09 * k;
		const pts: THREE.Vector3[] = [];
		for (let j = 0; j <= 10; j++) {
			const t = j / 10;
			pts.push(new THREE.Vector3(x + sp * (1 + t), y + 0.4 * k + Math.sin(t * 2.4) * 0.7 * k, z - 0.2 * k - t * 0.9 * k));
		}
		p.push(piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.03 * k, 5, false), GILT, { grad: 0 }));
	}
	// the jewel it stands on
	p.push(piece(blob(0.14 * k, 0.14 * k, 0.14 * k, x, y + 0.1 * k, z, 10), GILT, { grad: 0.2 }));
}

/** A gilt lotus roundel of eight petals laid on a hull side or a panel facing ±x. */
function lotus(p: Parts, q: THREE.Vector3, side: number, r: number): void {
	const disc = new THREE.CylinderGeometry(r, r, 0.03, 20);
	disc.rotateZ(Math.PI / 2);
	disc.translate(q.x + side * 0.02, q.y, q.z);
	p.push(piece(disc, GILT, { grad: 0 }));
	for (let i = 0; i < 8; i++) {
		const a = (i / 8) * Math.PI * 2;
		p.push(piece(blob(0.02, r * 0.28, r * 0.14, q.x + side * 0.045, q.y + Math.sin(a) * r * 0.62, q.z + Math.cos(a) * r * 0.62, 6), '#f0cf6a', { grad: 0 }));
	}
	p.push(piece(blob(0.03, r * 0.22, r * 0.22, q.x + side * 0.05, q.y, q.z, 8), '#a3231e', { grad: 0 }));
}

/** A ridge-end ornament (치미, chimi) of a tiled roof: a tall finned horn curling in, gilt, as Baekje set them. */
function chimi(p: Parts, x: number, y: number, z: number, h: number, facing: number): void {
	const pts: THREE.Vector3[] = [];
	for (let j = 0; j <= 10; j++) {
		const t = j / 10;
		pts.push(new THREE.Vector3(x, y + t * h, z + facing * (Math.sin(t * 2.2) * h * 0.35 - t * h * 0.1)));
	}
	p.push(piece(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, h * 0.13, 6, false), GILT, { grad: 0.2 }));
	for (let i = 1; i < 5; i++) p.push(piece(blob(0.02, h * 0.1, h * 0.06, x, y + (i / 5) * h, z - facing * h * 0.12, 5), GILT, { grad: 0 }));
}

/** A gilt parasol (일산) on a pole, a fringe of silk round its rim, over a dais on deck. */
function parasol(p: Parts, x: number, y: number, z: number, r: number, color: string): void {
	p.push(piece(rod(0.05, [x, y, z], [x, y + 3.2, z], 8), '#7a1a14', { grad: 0 }));
	p.push(piece(lathe([[r, 0], [r * 0.95, 0.06], [r * 0.6, 0.3], [0.08, 0.55], [0.001, 0.58]], 24).translate(x, y + 2.7, z), color, { grad: 0.2 }));
	for (let i = 0; i < 24; i++) {
		const a = (i / 24) * Math.PI * 2;
		p.push(piece(rod(0.012, [x + Math.cos(a) * r, y + 2.7, z + Math.sin(a) * r], [x + Math.cos(a) * r, y + 2.45, z + Math.sin(a) * r], 3), i % 2 ? GILT : '#a3231e', { grad: 0 }));
	}
	p.push(piece(blob(0.09, 0.12, 0.09, x, y + 3.35, z, 8), GILT, { grad: 0 }));
}

/** Gilt rail posts with lotus-bud finials along both gunwales, a red-lacquered rail between their heads. */
function railPosts(p: Parts, h: HullSpec, from: number, to: number, ht: number): void {
	const n = Math.round((h.L * (to - from)) / 1.2);
	for (const s of [1, -1]) {
		let last: THREE.Vector3 | null = null;
		for (let i = 0; i <= n; i++) {
			const q = sidePt(h, from + ((to - from) * i) / n, 0, s);
			q.x -= s * 0.06;
			p.push(piece(rod(0.04, [q.x, q.y, q.z], [q.x, q.y + ht, q.z], 6), GILT, { grad: 0 }));
			p.push(piece(blob(0.07, 0.1, 0.07, q.x, q.y + ht + 0.08, q.z, 8), GILT, { grad: 0 }));
			const top = new THREE.Vector3(q.x, q.y + ht - 0.05, q.z);
			if (last) p.push(piece(rod(0.035, last.toArray() as V3, top.toArray() as V3, 6), '#a3231e', { grad: 0 }));
			last = top;
		}
	}
}

/** A war drum on its stand: a hide-headed barrel, red-lacquered, struck to time the oars and the volleys. */
function drum(p: Parts, x: number, y: number, z: number): void {
	if (!FINE) return;
	const g = lathe([[0.001, -0.35], [0.42, -0.35], [0.5, 0], [0.42, 0.35], [0.001, 0.35]], 18);
	g.rotateZ(Math.PI / 2);
	g.translate(x, y + 0.95, z);
	p.push(piece(g, '#8e2a1c', { grad: 0.1 }));
	for (const sx of [1, -1]) {
		const head = new THREE.CylinderGeometry(0.43, 0.43, 0.02, 18);
		head.rotateZ(Math.PI / 2);
		head.translate(x + sx * 0.36, y + 0.95, z);
		p.push(piece(head, '#e6d8b8', { grad: 0 }));
		p.push(piece(rod(0.04, [x + sx * 0.3, y, z], [x + sx * 0.3, y + 0.75, z], 5), '#3a2618', { grad: 0 }));
	}
}

/** Straw-wrapped bales and lashed jars of cargo, in a block on deck. */
function cargo(p: Parts, x: number, y: number, z: number, cols: number, rows: number): void {
	if (!FINE) return;
	for (let i = 0; i < cols; i++)
		for (let j = 0; j < rows; j++) {
			const g = new THREE.CylinderGeometry(0.3, 0.3, 0.8, 10);
			g.rotateZ(Math.PI / 2);
			g.translate(x + (j % 2 ? 0.1 : -0.1), y + 0.3 + (j > 1 ? 0.55 : 0), z + i * 0.65 + (j % 2) * 0.32);
			p.push(piece(g, j % 2 ? '#c9ad74' : '#b89a62', { grad: 0.2 }));
		}
}

/** Hands about the deck, so the ship's size reads against them: `us` their places along it, sides alternating. */
function hands(p: Parts, h: HullSpec, dress: Dress, role: Role, us: number[], inset = 0.75): void {
	if (!FINE) return;
	crew(
		p,
		us.map((u, i) => {
			const s = i % 2 ? -1 : 1;
			const b = (h.B / 2) * width(h, u) * inset;
			return [role, dress, s * b, deckAt(h, u), -h.L / 2 + h.L * u, s * 1.57] as [Role, Dress, number, number, number, number];
		})
	);
}

/**
 * The face of a timber storey: posts round it a bay apart, a lintel band under the eaves, and between
 * the posts lattice screens (dark, with their muntins) over a plain dado. Laid just proud of a `block`.
 */
function storey(p: Parts, w: number, ht: number, d: number, x: number, y: number, z: number, post: string, lintel: string, lattice: string): void {
	if (!FINE) return;
	const faces: [number, number, number, number, 'x' | 'z'][] = [
		[x, z + d / 2 + 0.03, w, 1, 'x'],
		[x, z - d / 2 - 0.03, w, -1, 'x'],
		[x + w / 2 + 0.03, z, d, 1, 'z'],
		[x - w / 2 - 0.03, z, d, -1, 'z']
	];
	for (const [cx, cz, len, , along] of faces) {
		const bays = Math.max(1, Math.round(len / 1.6));
		for (let i = 0; i <= bays; i++) {
			const t = -len / 2 + (i * len) / bays;
			const px = along === 'x' ? cx + t : cx;
			const pz = along === 'z' ? cz + t : cz;
			p.push(piece(rod(0.09, [px, y, pz], [px, y + ht, pz], 8), post, { grad: 0.1 }));
			if (i === bays) continue;
			const mid = t + len / bays / 2;
			const bw = len / bays - 0.3;
			const panel = along === 'x' ? new THREE.BoxGeometry(bw, ht * 0.45, 0.04) : new THREE.BoxGeometry(0.04, ht * 0.45, bw);
			panel.translate(along === 'x' ? cx + mid : cx, y + ht * 0.55, along === 'z' ? cz + mid : cz);
			p.push(piece(panel, lattice, { grad: 0 }));
			// the muntins: a grid of thin bars over the screen
			for (let m = 1; m < 4; m++) {
				const off = -bw / 2 + (m * bw) / 4;
				const a: V3 = along === 'x' ? [cx + mid + off, y + ht * 0.33, cz] : [cx, y + ht * 0.33, cz + mid + off];
				const b: V3 = along === 'x' ? [cx + mid + off, y + ht * 0.77, cz] : [cx, y + ht * 0.77, cz + mid + off];
				p.push(piece(rod(0.02, a, b, 3), post, { grad: 0 }));
			}
			for (const v of [0.45, 0.62]) {
				const a: V3 = along === 'x' ? [cx + mid - bw / 2, y + ht * v, cz] : [cx, y + ht * v, cz + mid - bw / 2];
				const b: V3 = along === 'x' ? [cx + mid + bw / 2, y + ht * v, cz] : [cx, y + ht * v, cz + mid + bw / 2];
				p.push(piece(rod(0.02, a, b, 3), post, { grad: 0 }));
			}
		}
		const band = along === 'x' ? new THREE.BoxGeometry(len + 0.2, 0.26, 0.08) : new THREE.BoxGeometry(0.08, 0.26, len + 0.2);
		band.translate(cx, y + ht - 0.14, cz);
		p.push(piece(band, lintel, { grad: 0 }));
	}
}

/** A chunky bevelled block (cabin, castle storey). */
function block(p: Parts, w: number, ht: number, d: number, x: number, y: number, z: number, paint: string | Paint): void {
	const g = bevelGeometry(w, ht, d, Math.min(w, ht, d) * 0.12);
	g.translate(x, y + ht / 2, z);
	p.push(piece(g, paint, { grad: 0.2 }));
}

/** A curved hip roof (eaves swept up) over a w × d plan at height y. */
function roof(p: Parts, w: number, d: number, ht: number, x: number, y: number, z: number, color: string): void {
	const r = Math.SQRT1_2;
	const g = lathe([[r * 1.08, 0], [r * 0.98, ht * 0.08], [r * 0.7, ht * 0.32], [r * 0.3, ht * 0.8], [0, ht]], 4);
	g.rotateY(Math.PI / 4);
	g.scale(w, 1, d);
	g.translate(x, y, z);
	p.push(piece(g, color, { grad: 0.3 }));
}

/** Window rows painted on a storey: dark openings between posts. */
function windows(base: string, dark: string, y0: number, ht: number): Paint {
	const cb = col(base);
	const cd = col(dark);
	return (x, y, z, out) => {
		const v = (y - y0) / ht;
		const a = Math.abs(x) + Math.abs(z);
		out.copy(v > 0.35 && v < 0.75 && a % 1.1 < 0.6 ? cd : cb);
	};
}

type SailOpts = {
	x?: number;
	z: number;
	foot: number;
	height: number;
	width: number;
	/** Share of the sail forward of the mast. */
	fore?: number;
	color: string;
	batten?: string;
	battens: number;
	billow?: number;
	trim?: number;
	/** Extra height at the aft top corner (the junk lug's peak). */
	peak?: number;
	mast?: number;
	/** Deck height under the sail: when set, the sheets fan from the battens' after ends down to it. */
	deck?: number;
};

/** A battened lug sail on its mast, with the battens as real slats. */
function sail(p: Parts, o: SailOpts): void {
	const x0 = o.x ?? 0;
	const fore = o.fore ?? 0.3;
	const R = o.battens * 2 + 1;
	const C = 5;
	const trim = o.trim ?? 0.3;
	const cs = Math.cos(trim);
	const sn = Math.sin(trim);
	const pt = (r: number, c: number) => {
		const t = r / (R - 1);
		const k = c / (C - 1);
		const y = o.foot + t * o.height + (o.peak ?? 0) * t * t * k;
		const lz = fore * o.width - k * o.width;
		const lx = (o.billow ?? o.width * 0.08) * Math.sin(Math.PI * k) * (0.4 + 0.6 * Math.sin(Math.PI * t));
		return new THREE.Vector3(x0 + lx * cs + lz * sn, y, o.z - lx * sn + lz * cs);
	};
	const rows: THREE.Vector3[][] = [];
	for (let r = 0; r < R; r++) {
		const row: THREE.Vector3[] = [];
		for (let c = 0; c < C; c++) row.push(pt(r, c));
		rows.push(row);
	}
	// the cloth is sewn in vertical cloths about 60 cm wide; a seam shows as a darker line
	const cloth = col(o.color);
	const seamC = cloth.clone().multiplyScalar(0.8);
	const seams: Paint = (x, _y, z, out) => {
		const along = Math.abs((z - o.z) * cs + (x - x0) * sn);
		const k = along / 0.6;
		out.copy(FINE && k - Math.floor(k) < 0.17 ? seamC : cloth);
	};
	const cols = FINE ? Math.max(C, Math.round(o.width / 0.1)) : C;
	const fineRows = FINE ? o.battens * 4 + 1 : R;
	const ptf = (r: number, c: number) => pt((r / (fineRows - 1)) * (R - 1), (c / (cols - 1)) * (C - 1));
	const srows: THREE.Vector3[][] = [];
	for (let r = 0; r < fineRows; r++) {
		const row: THREE.Vector3[] = [];
		for (let c = 0; c < cols; c++) row.push(ptf(r, c));
		srows.push(row);
	}
	p.push(piece(surface(srows, srows.map((row) => row.map(() => [0, 0] as [number, number])), new THREE.Vector3(1, 0, 0)), seams, { grad: 0.12 }));
	const bc = o.batten ?? '#3a2a1e';
	const br = Math.max(0.03, o.width * 0.008);
	for (let r = 0; r < R; r += 2) {
		// the yard at the head and the boom at the foot are spars, heavier than the battens between
		const k = r === 0 || r === R - 1 ? 1.8 : 1;
		for (let c = 0; c < C - 1; c++) {
			const a = pt(r, c);
			const b = pt(r, c + 1);
			p.push(piece(rod(br * k, [a.x, a.y, a.z], [b.x, b.y, b.z], 5), bc, { grad: 0 }));
		}
	}
	if (FINE && o.deck !== undefined) {
		// the sheets: a line from each batten's after end, gathered to one block on the deck behind the sail
		const aft = pt(0, C - 1);
		const block: V3 = [aft.x * 0.5, o.deck + 0.4, aft.z - o.width * 0.12];
		for (let r = 0; r < R; r += 2) {
			const a = pt(r, C - 1);
			p.push(piece(rod(0.012, [a.x, a.y, a.z], block, 3), '#6e5a40', { grad: 0 }));
		}
		// the halyard down the mast's forward side
		const hy = pt(R - 1, 0);
		p.push(piece(rod(0.014, [x0, hy.y + 0.2, o.z], [x0, o.deck + 0.5, o.z + 0.35], 3), '#6e5a40', { grad: 0 }));
	}
	const top = o.foot + o.height + (o.peak ?? 0);
	const mr = o.mast ?? Math.max(0.06, o.width * 0.018);
	p.push(piece(rod(mr, [x0, o.foot - o.height * 0.12, o.z], [x0, top + o.height * 0.06, o.z], 6), '#5a3b26', { grad: 0.15 }));
}

/** A kingdom banner hanging off a pole: the cloth waves in the shader. */
function banner(p: Parts, x: number, y: number, z: number, h: number, color: string, o: { w?: number; ht?: number } = {}): void {
	const w = o.w ?? h * 0.42;
	const ht = o.ht ?? h * 0.3;
	p.push(piece(rod(Math.max(0.025, h * 0.012), [x, y, z], [x, y + h, z], 5), '#4a3020', { grad: 0 }));
	const g = new THREE.PlaneGeometry(w, ht, 6, 2);
	g.rotateY(Math.PI / 2);
	g.translate(x, y + h - ht / 2 - h * 0.02, z - w / 2);
	p.push(piece(g, color, { part: PART.flag, pivot: [x, y, z], grad: 0.1 }));
}

/** A pennant streamer (narrow vertical sail) at a masthead. */
function pennant(p: Parts, x: number, y: number, z: number, len: number, color: string): void {
	const g = new THREE.PlaneGeometry(len, len * 0.18, 6, 1);
	g.rotateY(Math.PI / 2);
	g.translate(x, y, z - len / 2);
	p.push(piece(g, color, { part: PART.flag, pivot: [x, y, z], grad: 0 }));
}

/** Oars out of both sides; each sweeps about its oarlock in the shader. */
function oars(p: Parts, h: HullSpec, n: number, from: number, to: number, reach: number, y?: number): void {
	for (let i = 0; i < n; i++) {
		const u = from + ((to - from) * (i + 0.5)) / n;
		const z = -h.L / 2 + h.L * u;
		const b = (h.B / 2) * width(h, u);
		const yl = y ?? sheer(h, u) - h.bulwark * 0.3;
		for (const s of [1, -1]) {
			const g = rod(0.045, [s * b, yl, z], [s * (b + reach), -0.15, z - 0.4], 4);
			const blade = blob(0.03, 0.06, 0.32, s * (b + reach * 0.96), -0.1, z - 0.4, 5);
			p.push(piece(g, '#7a5236', { part: s > 0 ? PART.oar : PART.oarR, pivot: [s * b, yl, z], grad: 0 }));
			p.push(piece(blade, '#7a5236', { part: s > 0 ? PART.oar : PART.oarR, pivot: [s * b, yl, z], grad: 0 }));
		}
	}
}

/** Crew baked into the hull at true size (still figures). */
function crew(p: Parts, list: [Role, Dress, number, number, number, number?, string?][]): void {
	for (const [role, dress, x, y, z, yaw, cloth] of list) {
		const g = figureGeometry(role, dress, { still: true, cloth });
		g.rotateY(yaw ?? 0);
		g.translate(x, y, z);
		p.push(g);
	}
}

/** Shrouds from a masthead to both rails. */
function shrouds(p: Parts, z: number, top: number, b: number, deck: number): void {
	// a junk's or a hanseon's mast stands in its partners without standing rigging: shown alone, it has none
	if (FINE) return;
	for (const s of [1, -1]) p.push(piece(rod(0.025, [0, top, z], [s * b, deck + 0.4, z - top * 0.12], 3), '#3a2a1e', { grad: 0 }));
}

/* ------------------------------------------------------------------ the boats */

type BoatDef = { parts: Parts; L: number; B: number; draft: number; bob: number };

/** One boat's merged parts; river craft carry folk in the site's own dress. */
function buildBoat(kind: BoatKind, dress: Dress): BoatDef {
	const p: Parts = [];
	if (kind === 'tangTower') {
		const h : HullSpec = { L: 35, B: 8.6, D: 3, draft: 1.8, sheerBow: 1.2, sheerStern: 2.6, bowW: 0.5, sternW: 0.7, bowRake: 2.2, sternRake: 1.6, bulwark: 1.1, deck: '#7a5a3e', rail: '#3a2618', paint: strakes('#5e3e28', '#3e2818', { L: 35, ports: [1.9, 1.6] }) };
		hull(p, h);
		const d = deckAt(h, 0.2);
		const castle = (lvl: number, w: number, dd: number, z: number) => {
			const y = d + lvl * 3.4;
			block(p, w, 3.0, dd, 0, y, z, windows('#7a4e30', '#2a1a10', y, 3.0));
			storey(p, w, 3.0, dd, 0, y, z, '#3a2618', '#7a1a14', '#2a1a10');
			roof(p, w + 1.2, dd + 1.2, 1.1, 0, y + 3.0, z, '#3e4248');
		};
		castle(0, 7.6, 10, -11);
		castle(1, 6.6, 8.2, -11.5);
		castle(2, 5.2, 6, -12);
		parapet(p, h, '#5a3a24', 0.36, 0.9);
		fit(p, h, { wood: '#4a3020', wales: [0.25, 0.6, 0.95], masts: [2, 12], jars: 2, tiller: 5 });
		if (FINE) oars(p, h, 12, 0.4, 0.86, 5.4, 1.9);
		drum(p, 0, d + 6.8, -10);
		hands(p, h, 'tang', 'archer', [0.4, 0.46, 0.52, 0.58, 0.64, 0.7, 0.76, 0.82]);
		block(p, 5, 2.2, 6, 0, deckAt(h, 0.78), 9, '#6e4a30');
		roof(p, 5.8, 6.8, 0.9, 0, deckAt(h, 0.78) + 2.2, 9, '#3e4248');
		sail(p, { z: 2, foot: deckAt(h, 0.55) + 1.5, height: 15, width: 10, color: '#a8321f', battens: 8, peak: 1.2, trim: 0.25, deck: deckAt(h, 0.55) });
		sail(p, { z: 12, foot: deckAt(h, 0.85) + 1.4, height: 12, width: 8, color: '#a8321f', battens: 7, peak: 1, trim: 0.3, deck: deckAt(h, 0.85) });
		sail(p, { z: -15, foot: d + 10.6, height: 6.5, width: 6, color: '#a8321f', battens: 5, peak: 0.6, trim: 0.35, deck: d });
		shrouds(p, 2, deckAt(h, 0.55) + 17.5, 4, deckAt(h, 0.55));
		banner(p, 2.6, d + 10.2, -16.5, 6, '#d8452b');
		banner(p, -2.6, d + 10.2, -16.5, 6, '#d8452b');
		banner(p, 0, deckAt(h, 0.95) + 0.5, 16.5, 4.5, '#d8452b');
		crew(p, [
			['guard', 'tang', 3.2, d + 3.4, -8, 1.57],
			['guard', 'tang', -3.2, d + 3.4, -8, -1.57],
			['archer', 'tang', 3, d + 6.8, -9.5, 1.57],
			['guard', 'tang', 3.6, deckAt(h, 0.5), 0, 1.57],
			['guard', 'tang', -3.6, deckAt(h, 0.55), 3, -1.57],
			['man', 'tang', 1, deckAt(h, 0.65), 6, 0.4],
			['guard', 'tang', 0, deckAt(h, 0.92), 14, 0],
			['official', 'tang', 0, d + 10.2, -12, 0]
		]);
		return { parts: p, L: 35, B: 8.6, draft: 1.8, bob: 0.05 };
	}
	if (kind === 'tang') {
		const h : HullSpec = { L: 24, B: 6, D: 2.6, draft: 1.4, sheerBow: 1, sheerStern: 1.8, bowW: 0.5, sternW: 0.7, bowRake: 1.6, sternRake: 1.2, bulwark: 1, deck: '#7a5a3e', rail: '#3a2618', paint: strakes('#5e3e28', '#3e2818', { L: 24 }) };
		hull(p, h);
		const d = deckAt(h, 0.15);
		block(p, 5, 2.6, 5.5, 0, d, -8, windows('#7a4e30', '#2a1a10', d, 2.6));
		storey(p, 5, 2.6, 5.5, 0, d, -8, '#3a2618', '#7a1a14', '#2a1a10');
		roof(p, 5.8, 6.3, 1, 0, d + 2.6, -8, '#3e4248');
		parapet(p, h, '#5a3a24', 0.3, 0.9);
		fit(p, h, { wood: '#4a3020', wales: [0.25, 0.65], masts: [1.5, 8.5] });
		drum(p, 0, d + 2.6, -8);
		hands(p, h, 'tang', 'guard', [0.35, 0.45, 0.6, 0.66, 0.78, 0.84]);
		sail(p, { z: 1.5, foot: deckAt(h, 0.56) + 1.3, height: 11, width: 7.5, color: '#a8321f', battens: 7, peak: 0.9, deck: deckAt(h, 0.56) });
		sail(p, { z: 8.5, foot: deckAt(h, 0.85) + 1.2, height: 8, width: 5.6, color: '#a8321f', battens: 5, peak: 0.7, trim: 0.36, deck: deckAt(h, 0.85) });
		shrouds(p, 1.5, deckAt(h, 0.56) + 13, 2.8, deckAt(h, 0.56));
		banner(p, 0, d + 3.6, -10.5, 5, '#d8452b');
		crew(p, [
			['guard', 'tang', 2.4, deckAt(h, 0.45), -1, 1.57],
			['guard', 'tang', -2.4, deckAt(h, 0.5), 0.5, -1.57],
			['archer', 'tang', 2.2, deckAt(h, 0.7), 5, 1.57],
			['man', 'tang', 0, deckAt(h, 0.92), 9.5, 0]
		]);
		return { parts: p, L: 24, B: 6, draft: 1.4, bob: 0.06 };
	}
	if (kind === 'goguryeo') {
		const h : HullSpec = { L: 25, B: 6, D: 2.5, draft: 1.3, sheerBow: 0.9, sheerStern: 1.6, bowW: 0.48, sternW: 0.72, bowRake: 1.8, sternRake: 1.1, bulwark: 0.95, deck: '#a07a52', rail: '#5a3820', paint: strakes('#9a643a', '#6a4024', { L: 25, ports: [1.35, 1.25] }) };
		hull(p, h);
		const d = deckAt(h, 0.14);
		block(p, 5.4, 2.4, 6, 0, d, -8.4, windows('#a0683e', '#3a2414', d, 2.4));
		storey(p, 5.4, 2.4, 6, 0, d, -8.4, '#5a2a18', '#8e2a1c', '#2a1a10');
		roof(p, 6.2, 6.8, 0.9, 0, d + 2.4, -8.4, '#4a4440');
		block(p, 4.2, 2, 4.4, 0, d + 3.3, -8.8, windows('#a0683e', '#3a2414', d + 3.3, 2));
		storey(p, 4.2, 2, 4.4, 0, d + 3.3, -8.8, '#5a2a18', '#8e2a1c', '#2a1a10');
		roof(p, 5, 5.2, 0.8, 0, d + 5.3, -8.8, '#4a4440');
		shields(p, h, ['#7a1a14', '#2a2420'], 0.3, 0.78);
		drum(p, 0, d + 3.3, -9.6);
		hands(p, h, 'goguryeo', 'archer', [0.3, 0.38, 0.62, 0.68, 0.76, 0.84], 0.7);
		fit(p, h, { wood: '#5a3820', wales: [0.15, 0.95], masts: [0.5, 7.5, -4.6] });
		oars(p, h, 10, 0.24, 0.82, 4.2);
		sail(p, { z: 0.5, foot: deckAt(h, 0.52) + 1.2, height: 10.5, width: 7, color: '#efe6d2', battens: 8, peak: 1, deck: deckAt(h, 0.52) });
		sail(p, { z: 7.5, foot: deckAt(h, 0.8) + 1.1, height: 7.5, width: 5.2, color: '#efe6d2', battens: 6, peak: 0.7, trim: 0.36, deck: deckAt(h, 0.8) });
		sail(p, { z: -4.6, foot: d + 2.6, height: 5.6, width: 3.6, color: '#efe6d2', battens: 4, peak: 0.6, trim: 0.5, deck: d });
		shrouds(p, 0.5, deckAt(h, 0.52) + 12.5, 2.8, deckAt(h, 0.52));
		banner(p, 1.6, d + 5.8, -11.4, 4.2, '#C30000');
		banner(p, -1.6, d + 5.8, -11.4, 3.6, '#C30000');
		crew(p, [
			['guard', 'goguryeo', 2.3, deckAt(h, 0.45), -1.5, 1.57],
			['guard', 'goguryeo', -2.3, deckAt(h, 0.5), 0, -1.57],
			['archer', 'goguryeo', 1.8, d + 3.3, -7.2, 0.4],
			['man', 'goguryeo', 0.6, deckAt(h, 0.7), 5, 0.3],
			['guard', 'goguryeo', 0, deckAt(h, 0.92), 9.6, 0]
		]);
		return { parts: p, L: 25, B: 6, draft: 1.3, bob: 0.06 };
	}
	if (kind === 'silla') {
		const h : HullSpec = { L: 20, B: 5, D: 2, draft: 1.1, sheerBow: 0.8, sheerStern: 1.1, bowW: 0.5, sternW: 0.72, bowRake: 1.3, sternRake: 0.9, bulwark: 0.8, deck: '#c9a476', rail: '#6a4a2c', paint: strakes('#bd8f5c', '#8a6238', { L: 20 }) };
		hull(p, h);
		block(p, 3.6, 1.6, 4.2, 0, deckAt(h, 0.36), -3, '#b08458');
		roof(p, 4.2, 4.8, 0.7, 0, deckAt(h, 0.36) + 1.6, -3, '#6c6a64');
		fit(p, h, { wood: '#6a4a2c', masts: [2.2, -6.4] });
		// Silla's ships went to Tang as much for trade as for war: cargo on the deck forward of the cabin
		cargo(p, 0, deckAt(h, 0.45), -0.6, 3, 3);
		hands(p, h, 'silla', 'man', [0.5, 0.62, 0.74, 0.86]);
		if (FINE) pennant(p, 0, deckAt(h, 0.6) + 10, 2.2, 2.6, '#2A5FB8');
		sail(p, { z: 2.2, foot: deckAt(h, 0.6) + 1, height: 8.6, width: 6.4, color: '#efe6d2', battens: 4, peak: 0.3, fore: 0.45, deck: deckAt(h, 0.6) });
		sail(p, { z: -6.4, foot: deckAt(h, 0.2) + 1, height: 5.8, width: 4.2, color: '#efe6d2', battens: 3, peak: 0.3, fore: 0.45, trim: 0.4, deck: deckAt(h, 0.2) });
		banner(p, 0, sheer(h, 0.02), -10.2, 3.4, '#2A5FB8');
		crew(p, [
			['man', 'silla', 1.6, deckAt(h, 0.55), 1, 1.57],
			['man', 'silla', -1.5, deckAt(h, 0.7), 4, -1.2],
			['guard', 'silla', 0, deckAt(h, 0.12), -7.5, 3.1],
			['man', 'silla', 0.4, deckAt(h, 0.9), 7.6, 0]
		]);
		return { parts: p, L: 20, B: 5, draft: 1.1, bob: 0.07 };
	}
	if (kind === 'baekje') {
		// the great ship of the sea lanes, the finest afloat: longer than any Samhan hull, second only to Tang's tower ship
		const L = 28;
		const B = 6.4;
		const h: HullSpec = { L, B, D: 2.4, draft: 1.3, sheerBow: 2.4, sheerStern: 1.7, bowW: 0.42, sternW: 0.7, bowRake: 2.8, sternRake: 1.2, bulwark: 0.9, deck: '#d2aa6a', rail: '#7a1a14', paint: strakes('#c99a52', '#9a6e34', { L, band: ['#8e2a1c', 2.2] }) };
		hull(p, h);
		fit(p, h, { wood: '#7a5428', wales: [0.2, 1.1], masts: [2, 9.5], jars: 2, tiller: 4 });
		const ds = deckAt(h, 0.1);
		// the stern pavilion: two storeys of red pillars and dark green lintels under grey tile, gilt chimi on the ridges
		block(p, 6, 2.4, 6.4, 0, ds, -10, windows('#a3231e', '#2a1a10', ds, 2.4));
		roof(p, 7.2, 7.6, 1.2, 0, ds + 2.4, -10, '#5e6066');
		block(p, 4.6, 2, 4.6, 0, ds + 3.3, -10.3, windows('#a3231e', '#2a1a10', ds + 3.3, 2));
		roof(p, 5.8, 5.8, 1.3, 0, ds + 5.3, -10.3, '#5e6066');
		const lintel = new THREE.BoxGeometry(6.1, 0.25, 6.5);
		lintel.translate(0, ds + 2.3, -10);
		p.push(piece(lintel, '#2f6a58', { grad: 0 }));
		storey(p, 6, 2.4, 6.4, 0, ds, -10, '#a3231e', '#2f6a58', '#3a2418');
		storey(p, 4.6, 2, 4.6, 0, ds + 3.3, -10.3, '#a3231e', '#2f6a58', '#3a2418');
		if (FINE) {
			// a short ridge on the upper roof's crown, a gilt chimi at each end of it
			p.push(piece(rod(0.12, [-0.7, ds + 6.5, -10.3], [0.7, ds + 6.5, -10.3], 8), '#3e4045', { grad: 0 }));
			for (const sx of [1, -1]) chimi(p, sx * 0.75, ds + 6.45, -10.3, 0.85, -sx);
			// lotus lanterns at the pavilion's eaves
			for (const sx of [1, -1])
				for (const sz of [1, -1]) {
					p.push(piece(rod(0.01, [sx * 3.4, ds + 2.9, -10 + sz * 3.6], [sx * 3.4, ds + 2.4, -10 + sz * 3.6], 3), GILT, { grad: 0 }));
					p.push(piece(blob(0.22, 0.2, 0.22, sx * 3.4, ds + 2.2, -10 + sz * 3.6, 10), '#f3b8c4', { grad: 0 }));
				}
			// gilt posts and a red rail all along the waist, lotus roundels down the vermilion band
			railPosts(p, h, 0.3, 0.86, 0.85);
			for (let i = 0; i < 12; i++) {
				const u = 0.22 + (0.64 * (i + 0.5)) / 12;
				for (const sx of [1, -1]) {
					const q = sidePt(h, u, 0.32, sx);
					lotus(p, q, sx, 0.26);
				}
			}
			// the phoenix on a carved stem post above the upswept bow
			const by = sheer(h, 1);
			const bz = L / 2 + h.bowRake * 0.85;
			p.push(piece(rod(0.14, [0, by - 0.8, bz - 0.4], [0, by + 0.9, bz], 10), '#8e2a1c', { grad: 0.1 }));
			for (const t of [0.2, 0.55, 0.9]) {
				const ring = new THREE.TorusGeometry(0.16, 0.035, 6, 16);
				ring.rotateX(Math.PI / 2 - 0.23);
				ring.translate(0, by - 0.8 + 1.7 * t, bz - 0.4 + 0.4 * t);
				p.push(piece(ring, GILT, { grad: 0 }));
			}
			phoenix(p, 0, by + 0.9, bz, 1.6);
			// a gilt parasol over the envoys' dais forward of the pavilion
			const dd = deckAt(h, 0.3);
			block(p, 3, 0.3, 2.6, 0, dd, -4.2, '#8e2a1c');
			parasol(p, 0, dd + 0.3, -4.2, 1.5, '#e2bd4e');
			oars(p, h, 9, 0.32, 0.8, 4.2);
		}
		sail(p, { z: 2, foot: deckAt(h, 0.57) + 1.3, height: 13, width: 9.5, color: '#efe6d2', batten: '#5a3b26', battens: 9, peak: 1.1, deck: deckAt(h, 0.57) });
		sail(p, { z: 9.5, foot: deckAt(h, 0.84) + 1.1, height: 8, width: 5.6, color: '#efe6d2', batten: '#5a3b26', battens: 6, peak: 0.7, trim: 0.36, deck: deckAt(h, 0.84) });
		sail(p, { z: 12.4, foot: deckAt(h, 0.95) + 0.9, height: 5.2, width: 1.9, color: '#e2bd4e', battens: 2, fore: 0.1, trim: 0.1, billow: 0.1, deck: deckAt(h, 0.95) });
		pennant(p, 0, deckAt(h, 0.57) + 15, 2, 5, '#e2bd4e');
		pennant(p, 0, deckAt(h, 0.84) + 9.8, 9.5, 3.6, '#e2bd4e');
		banner(p, 2.2, ds + 6.6, -12.4, 4.4, '#d9b13a');
		banner(p, -2.2, ds + 6.6, -12.4, 4.4, '#d9b13a');
		crew(p, [
			['man', 'baekje', 2.4, deckAt(h, 0.5), 0, 1.57],
			['man', 'baekje', -2.3, deckAt(h, 0.6), 3, -1.4],
			['man', 'baekje', 1.8, deckAt(h, 0.72), 6, 1.2],
			['man', 'baekje', -1.6, deckAt(h, 0.82), 8.5, -1.6],
			['guard', 'baekje', 2.6, deckAt(h, 0.4), -2, 1.57],
			['guard', 'baekje', -2.6, deckAt(h, 0.4), -2, -1.57],
			['official', 'baekje', 0.5, deckAt(h, 0.3) + 0.3, -4.2, 0.2],
			['guard', 'baekje', 0, ds + 3.3, -9, 0],
			['man', 'baekje', 0.4, deckAt(h, 0.95), 12, 0]
		]);
		return { parts: p, L, B, draft: 1.3, bob: 0.06 };
	}
	if (kind === 'yamato') {
		const h : HullSpec = {
			L: 15,
			B: 3,
			D: 0.95,
			draft: 0.6,
			sheerBow: 0.8,
			sheerStern: 0.6,
			bowW: 0.38,
			sternW: 0.6,
			bowRake: 1.4,
			sternRake: 0.6,
			bulwark: 0.35,
			deck: '#c9a476',
			rail: '#b3262e',
			paint: strakes('#efe9de', '#d9d0c0', { L: 15, band: ['#b3262e', 0.9], strake: 0.5, bottom: '#3a2a22' })
		};
		hull(p, h);
		block(p, 2, 1.2, 2.2, 0, deckAt(h, 0.12), -5.3, '#8a5a3a');
		roof(p, 2.6, 2.8, 0.5, 0, deckAt(h, 0.12) + 1.2, -5.3, '#6a4a30');
		fit(p, h, { wood: '#8a5a3a', wales: [0.35], beams: 0, masts: [], anchor: false, tiller: 2 });
		if (FINE) {
			// the tall end boards that rise off bow and stern, as the ship haniwa of the Kofun age show them
			for (const [u, z, lean] of [[1, h.L / 2 + h.bowRake * 0.6, 0.35], [0, -h.L / 2 - h.sternRake * 0.6, -0.3]] as const) {
				const y0 = sheer(h, u) - 0.4;
				const g = new THREE.BoxGeometry(h.B * 0.42, 1.5, 0.09);
				g.rotateX(lean);
				g.translate(0, y0 + 0.75, z);
				p.push(piece(g, '#efe9de', { grad: 0.1 }));
				const band = new THREE.BoxGeometry(h.B * 0.44, 0.14, 0.11);
				band.rotateX(lean);
				band.translate(0, y0 + 1.35, z + Math.sin(lean) * 0.6);
				p.push(piece(band, '#b3262e', { grad: 0 }));
			}
		}
		oars(p, h, 6, 0.3, 0.8, 2.4);
		sail(p, { z: 2.6, foot: deckAt(h, 0.67) + 0.9, height: 6.4, width: 4.6, color: '#ead79a', battens: 5, peak: 0.6, trim: 0.4, deck: deckAt(h, 0.67) });
		p.push(piece(rod(0.07, [0, deckAt(h, 0.22), -3.6], [0, deckAt(h, 0.22) + 6, -3.6], 5), '#5a3b26'));
		banner(p, 0, deckAt(h, 0.05) + 1.2, -6.6, 2.6, '#c8322e');
		const rowers: [Role, Dress, number, number, number, number?, string?][] = [];
		for (let i = 0; i < 6; i++) {
			const u = 0.3 + (0.5 * (i + 0.5)) / 6;
			rowers.push(['man', 'yamato', (i % 2 ? -1 : 1) * 0.55, deckAt(h, u), -7.5 + 15 * u, i % 2 ? -1.57 : 1.57, '#efe9de']);
		}
		crew(p, rowers);
		return { parts: p, L: 15, B: 3, draft: 0.6, bob: 0.1 };
	}
	if (kind === 'tamla') {
		const h : HullSpec = { L: 10, B: 2.8, D: 1.1, draft: 0.7, sheerBow: 0.7, sheerStern: 0.5, bowW: 0.45, sternW: 0.72, bowRake: 0.9, sternRake: 0.5, bulwark: 0.55, deck: '#d2aa6a', rail: '#7a5428', paint: strakes('#c99a52', '#9a6e34', { L: 10, strake: 0.36 }) };
		hull(p, h);
		sail(p, { z: 0.8, foot: deckAt(h, 0.56) + 0.7, height: 5, width: 3.6, color: '#efe6d2', battens: 4, peak: 0.5, fore: 0.25, deck: deckAt(h, 0.56) });
		fit(p, h, { wood: '#7a5428', wales: [0.4], beams: 3, masts: [0.8], jars: 1, tiller: 1.6 });
		// a catch in baskets, and the divers' gourd floats (테왁) hung at the rail
		cargo(p, 0, deckAt(h, 0.3), -2.6, 2, 2);
		if (FINE) for (let i = 0; i < 4; i++) p.push(piece(blob(0.17, 0.15, 0.17, (i % 2 ? -1 : 1) * 1.25, sheer(h, 0.6) - 0.3, 1 + i * 0.5, 8), '#e8c070', { grad: 0 }));
		banner(p, 0, sheer(h, 0.04), -4.7, 1.8, '#E07030');
		crew(p, [
			['man', 'tamla', 0.6, deckAt(h, 0.3), -2, 1.2],
			['man', 'tamla', -0.5, deckAt(h, 0.75), 2.4, -0.6],
			['man', 'tamla', 0, deckAt(h, 0.1), -4, 0]
		]);
		return { parts: p, L: 10, B: 2.8, draft: 0.7, bob: 0.11 };
	}
	if (kind === 'ayuta') {
		const h : HullSpec = { L: 18, B: 4.4, D: 1.9, draft: 1, sheerBow: 1.2, sheerStern: 1.4, bowW: 0.45, sternW: 0.7, bowRake: 1.6, sternRake: 1, bulwark: 0.8, deck: '#8a5a3a', rail: '#d4a640', paint: strakes('#a3231e', '#6e1612', { L: 18, strake: 0.5, band: ['#d4a640', 2.65] }) };
		hull(p, h);
		block(p, 3.2, 1.8, 3.6, 0, deckAt(h, 0.15), -5.5, windows('#a3231e', '#d4a640', deckAt(h, 0.15), 1.8));
		roof(p, 3.8, 4.2, 0.8, 0, deckAt(h, 0.15) + 1.8, -5.5, '#7a1a16');
		fit(p, h, { wood: '#5a2a1a', masts: [1.4, -7.6] });
		if (FINE) {
			banner(p, 0, sheer(h, 0.02), -8.8, 3.2, '#c01818');
			// a red silk canopy over the princess's seat amidships, lanterns at its corners
			const dc = deckAt(h, 0.42);
			for (const sx of [1, -1]) for (const sz of [1, -1]) p.push(piece(rod(0.05, [sx * 1.3, dc, -1.4 + sz * 1.2], [sx * 1.3, dc + 2.2, -1.4 + sz * 1.2], 6), GILT, { grad: 0 }));
			const top = new THREE.BoxGeometry(2.9, 0.08, 2.7);
			top.translate(0, dc + 2.25, -1.4);
			p.push(piece(top, '#b01e1e', { grad: 0 }));
			for (const sx of [1, -1]) for (const sz of [1, -1]) p.push(piece(blob(0.16, 0.2, 0.16, sx * 1.45, dc + 1.9, -1.4 + sz * 1.35, 8), '#f0b040', { grad: 0 }));
			crew(p, [['woman', 'gaya', 0, dc, -1.4, 0, '#c0302a']]);
			for (let i = 0; i < 8; i++) {
				const u = 0.25 + (0.55 * (i + 0.5)) / 8;
				for (const sx of [1, -1]) lotus(p, sidePt(h, u, 0.4, sx), sx, 0.2);
			}
		}
		hands(p, h, 'gaya', 'man', [0.6, 0.72, 0.85, 0.18]);
		sail(p, { z: 1.4, foot: deckAt(h, 0.58) + 1, height: 9.4, width: 7, color: '#b01e1e', battens: 7, peak: 0.9, deck: deckAt(h, 0.58) });
		sail(p, { z: -7.6, foot: deckAt(h, 0.08) + 2, height: 3.6, width: 2.6, color: '#b01e1e', battens: 3, peak: 0.4, trim: 0.45, deck: deckAt(h, 0.08) });
		return { parts: p, L: 18, B: 4.4, draft: 1, bob: 0.08 };
	}
	if (kind === 'ferry') {
		const h : HullSpec = { L: 8, B: 2.6, D: 0.6, draft: 0.35, sheerBow: 0.35, sheerStern: 0.3, bowW: 0.62, sternW: 0.72, bowRake: 0.7, sternRake: 0.5, bulwark: 0.32, deck: '#b8925e', rail: '#6a4a2c', paint: strakes('#9a7048', '#6e4c2e', { L: 8, strake: 0.3 }) };
		hull(p, h);
		const d = deckAt(h, 0.5);
		p.push(piece(rod(0.035, [0.3, d + 1.1, -3.6], [1.4, -0.6, -4.8], 4), '#7a5236', { grad: 0 }));
		crew(p, [
			['man', dress, 0.2, deckAt(h, 0.06), -3.5, 0.5, '#efe9db'],
			['woman', dress, 0.6, d, -0.5, 1.2, '#f1ece0'],
			['man', dress, -0.6, d, 0.6, -1.4, '#e9e2d0'],
			['woman', dress, 0.3, d, 2, 2.6, '#efe9db']
		]);
		return { parts: p, L: 8, B: 2.6, draft: 0.35, bob: 0.12 };
	}
	if (kind === 'skiff') {
		const h : HullSpec = { L: 5, B: 1.4, D: 0.45, draft: 0.25, sheerBow: 0.3, sheerStern: 0.18, bowW: 0.4, sternW: 0.62, bowRake: 0.5, sternRake: 0.3, bulwark: 0.28, deck: '#b8925e', rail: '#5a3c24', paint: strakes('#8e6640', '#6a4a2c', { L: 5, strake: 0.25 }) };
		hull(p, h);
		const d = deckAt(h, 0.4);
		p.push(piece(rod(0.025, [-0.2, d + 0.9, -1.3], [-1.6, 0.6, 1.8], 4), '#6b4a2c', { grad: 0 }));
		crew(p, [['man', dress, 0, d, -1.1, 0.3, '#e9e2d0']]);
		return { parts: p, L: 5, B: 1.4, draft: 0.25, bob: 0.13 };
	}
	// teu: Jeju log raft, nine logs lashed side by side, the bow ends sweeping up, a straw-mat sail
	const logs = 9;
	const r = 0.13;
	for (let i = 0; i < logs; i++) {
		const x = (i - (logs - 1) / 2) * r * 2;
		p.push(piece(rod(r, [x, 0.05, -2.4], [x, 0.05, 1.4], 7), i % 2 ? '#8a6a44' : '#9a7a50', { grad: 0.2 }));
		p.push(piece(rod(r * 0.92, [x, 0.05, 1.4], [x * 0.85, 0.5, 2.6], 7), i % 2 ? '#8a6a44' : '#9a7a50', { grad: 0.2 }));
	}
	for (const z of [-1.8, 0, 1.2]) p.push(piece(rod(0.04, [-1.25, 0.2, z], [1.25, 0.2, z], 4), '#5a3c24', { grad: 0 }));
	if (FINE) {
		// the yokes (멍에) pegged across the logs, a plank deck (덕판) at the stern, and the sculling oar (노) over the stern
		for (const z of [-2.1, -0.9, 0.5]) p.push(piece(rod(0.07, [-1.3, 0.24, z], [1.3, 0.24, z], 6), '#6a4a2c', { grad: 0.1 }));
		const deck = new THREE.BoxGeometry(1.6, 0.06, 0.9);
		deck.translate(0, 0.3, -1.9);
		p.push(piece(deck, '#a88a5c', { grad: 0 }));
		p.push(piece(rod(0.04, [0.3, 0.6, -2.3], [0.5, -0.25, -4.2], 5), '#7a5236', { grad: 0 }));
		p.push(piece(blob(0.04, 0.18, 0.45, 0.5, -0.3, -4.3, 6), '#7a5236', { grad: 0 }));
	}
	sail(p, { z: 0.4, foot: 1, height: 2.6, width: 1.8, color: '#c9ad74', batten: '#7a5a34', battens: 3, peak: 0.2, fore: 0.4, billow: 0.12 });
	crew(p, [
		['man', 'tamla', 0.4, 0.18, -1.6, 0.4, '#e8dfcb'],
		['man', 'tamla', -0.4, 0.18, 0.9, -2.2, '#ddd0b4']
	]);
	return { parts: p, L: 5, B: 2.4, draft: 0.2, bob: 0.14 };
}

/* ------------------------------------------------------------------ one ship, on its own */

/**
 * One ship as a single model, for a hall: the same hull, sails and crew the fleets are made of, set
 * down on its bottom (its keel at y 0), its length along x. `u` drives the flags; the oars rest unless
 * `row` is set.
 */
export function boatModel(kind: BoatKind, dress: Dress, u: RigUniforms, o: { row?: boolean; afloat?: boolean } = {}): THREE.Group {
	FINE = true;
	let def: BoatDef;
	try {
		def = buildBoat(kind, dress);
	} finally {
		FINE = false;
	}
	const geo = merge(def.parts);
	const n = geo.attributes.position.count;
	const folk = new Float32Array(n * 4);
	for (let i = 0; i < n; i++) folk.set([0.7, o.row ? 1 : 0, 1.7, 0], i * 4);
	geo.setAttribute('aFolk', new THREE.BufferAttribute(folk, 4));
	geo.setAttribute('aCloth', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3));
	const mesh = new THREE.Mesh(geo, rigMaterial(u, `boat-${kind}`, { figure: false, side: THREE.DoubleSide, rim: 0.18 }));
	mesh.name = `boat-${kind}`;
	mesh.castShadow = true;
	mesh.receiveShadow = true;
	geo.computeBoundingBox();
	const box = geo.boundingBox!;
	const g = new THREE.Group();
	// the fleets sail along z; a hall's rows run along x
	mesh.rotation.y = Math.PI / 2;
	// set down on its bottom; afloat, its waterline (the hull's own y 0) is the group's origin
	mesh.position.y = o.afloat ? 0 : -box.min.y;
	g.add(mesh);
	g.userData.draft = def.draft;
	return g;
}

/* ------------------------------------------------------------------ the collector */

type BoatSlot = { kind: BoatKind; x: number; z: number; yaw: number; row: boolean; path?: Course; len: number; d: number; speed: number; dir: 1 | -1; closed: boolean; lane: number; phase: number; water: number };

/** Geometry and owned materials are freed with the site (`disposeTree`). */
export type FleetBuild = {
	group: THREE.Group;
	tick(t: number, dt: number, show: number, cam: THREE.Vector3 | null): void;
};

/** Metres beyond which a fleet is not drawn. */
const FAR = 2600;

const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler(0, 0, 0, 'YXZ');
const tmpP = new THREE.Vector3();
const ONE = new THREE.Vector3(1, 1, 1);

/**
 * Collects a site's boats, then makes one instanced mesh per boat type; hulls bob and drift on the
 * CPU. `dress` is who rides the ferries and skiffs.
 */
export class Fleet {
	private slots: BoatSlot[] = [];
	private rand: () => number;

	constructor(
		readonly water: number,
		readonly dress: Dress,
		seed = 1
	) {
		this.rand = rng(seed * 13 + 5);
	}

	get count(): number {
		return this.slots.length;
	}

	/** A boat riding at anchor (or tied at a pier); `row` keeps its oars working; `y` is its own water level. */
	moor(kind: BoatKind, x: number, z: number, yaw: number, o: { row?: boolean; y?: number } = {}): void {
		this.slots.push({ kind, x, z, yaw, row: !!o.row, len: 0, d: 0, speed: 0, dir: 1, closed: false, lane: 0, phase: this.rand() * Math.PI * 2, water: o.y ?? this.water });
	}

	/** `n` boats under way along a river or a sea lane: they go up and back on an open path, round a closed one. */
	drift(kind: BoatKind, path: P2[], n = 1, o: { speed?: number; lane?: number; row?: boolean; y?: number } = {}): void {
		if (path.length < 2) return;
		const c = course(path);
		const len = c.cum[c.cum.length - 1] || 1;
		const closed = Math.hypot(path[0][0] - path[path.length - 1][0], path[0][1] - path[path.length - 1][1]) < 1;
		for (let i = 0; i < n; i++) {
			this.slots.push({
				kind,
				x: 0,
				z: 0,
				yaw: 0,
				row: o.row ?? (kind === 'goguryeo' || kind === 'yamato'),
				path: c,
				len,
				d: ((i + this.rand() * 0.6) / n) * len,
				speed: (o.speed ?? (kind === 'ferry' || kind === 'skiff' || kind === 'teu' ? 0.7 : 1.1)) * (0.8 + this.rand() * 0.4),
				dir: this.rand() > 0.5 ? 1 : -1,
				closed,
				lane: (this.rand() - 0.5) * 2 * (o.lane ?? 6),
				phase: this.rand() * Math.PI * 2,
				water: o.y ?? this.water
			});
		}
	}

	build(u: RigUniforms): FleetBuild {
		const group = new THREE.Group();
		group.name = 'fleet';
		const mat = rigMaterial(u, 'fleet', { figure: false, side: THREE.DoubleSide, rim: 0.18 });
		const shadowMat = contactMaterial(u, 0.28, false);
		const kinds = new Map<BoatKind, BoatSlot[]>();
		for (const s of this.slots) {
			const list = kinds.get(s.kind);
			if (list) list.push(s);
			else kinds.set(s.kind, [s]);
		}
		const meshes: { mesh: THREE.InstancedMesh; shadow: THREE.InstancedMesh; list: BoatSlot[]; def: Omit<BoatDef, 'parts'> }[] = [];
		for (const [kind, list] of kinds) {
			const def = buildBoat(kind, this.dress);
			const geo = merge(def.parts);
			const n = list.length;
			const folk = new Float32Array(n * 4);
			const cloth = new Float32Array(n * 3).fill(1);
			list.forEach((s, i) => folk.set([s.phase, s.row ? 1 : 0, 1.7, 0], i * 4));
			geo.setAttribute('aFolk', new THREE.InstancedBufferAttribute(folk, 4));
			geo.setAttribute('aCloth', new THREE.InstancedBufferAttribute(cloth, 3));
			const mesh = new THREE.InstancedMesh(geo, mat, n);
			mesh.name = `fleet-${kind}`;
			mesh.castShadow = true;
			mesh.receiveShadow = true;
			mesh.frustumCulled = false;
			const shadow = new THREE.InstancedMesh(contactDisc(def.B * 0.85, def.L * 0.58, 0.04), shadowMat, n);
			shadow.instanceMatrix = mesh.instanceMatrix;
			shadow.frustumCulled = false;
			shadow.renderOrder = -1;
			group.add(mesh, shadow);
			meshes.push({ mesh, shadow, list, def: { L: def.L, B: def.B, draft: def.draft, bob: def.bob } });
		}

		const m = new THREE.Matrix4();
		const ease = (k: number) => k * k * (3 - 2 * k);
		const center = new THREE.Vector3();

		function steer(t: number, dt: number, show: number, cam: THREE.Vector3 | null) {
			for (const { mesh, list, def } of meshes) {
				let near = false;
				list.forEach((s, i) => {
					let x = s.x;
					let z = s.z;
					let yaw = s.yaw;
					if (s.path) {
						s.d += s.speed * dt * s.dir;
						if (s.closed) s.d = ((s.d % s.len) + s.len) % s.len;
						else if (s.d > s.len) {
							s.d = s.len - (s.d - s.len);
							s.dir = -1;
						} else if (s.d < 0) {
							s.d = -s.d;
							s.dir = 1;
						}
						const p = along(s.path, s.d / s.len);
						x = p.x + Math.cos(p.yaw) * s.lane;
						z = p.z - Math.sin(p.yaw) * s.lane;
						yaw = p.yaw + (s.dir < 0 ? Math.PI : 0);
					}
					if (cam && cam.distanceTo(center.set(x, s.water, z)) < FAR + def.L) near = true;
					const k = ease(Math.min(1, Math.max(0, show * 1.5 - (i / Math.max(1, list.length)) * 0.5)));
					const sink = (1 - k) * (def.draft + 6);
					const y = s.water + Math.sin(t * 0.8 + s.phase) * def.bob - sink;
					tmpE.set(Math.sin(t * 0.6 + s.phase) * def.bob * 0.25, yaw, Math.sin(t * 0.7 + s.phase * 1.3) * def.bob * 0.4);
					m.compose(tmpP.set(x, y, z), tmpQ.setFromEuler(tmpE), ONE);
					mesh.setMatrixAt(i, m);
				});
				mesh.instanceMatrix.needsUpdate = true;
				mesh.visible = !cam || near;
			}
		}

		return {
			group,
			tick(t, dt, show, cam) {
				steer(t, dt, show, cam);
				for (const c of meshes) c.shadow.visible = c.mesh.visible;
			}
		};
	}
}
