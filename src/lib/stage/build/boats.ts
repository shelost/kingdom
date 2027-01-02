import * as THREE from 'three';
import { swapGlb } from '../glbSwap';
import { rng, type P2 } from './geo';
import { bevelGeometry, surface } from './kit';
import { figureGeometry, commonCloth, course, along, type Course, type Dress, type Role } from './people';
import { PART, piece as paintPiece, merge, blob, lathe, rod, rigMaterial, contactMaterial, contactDisc, type Paint, type PieceOpts, type RigUniforms, type V3 } from './rig';
import { shipMaterial, type ShipStuff } from './shipSurface';

/**
 * Stylized 7th-century ships for /stage, one per kingdom board (static/ship_*.png) at the canon's
 * real sizes (the world’s look/canon.json → ships): flat-bottomed timber hulls with raked transom ends (never
 * a European keel), battened lug sails, oar galleries, stern castles and the kingdom banner. Plus
 * the river craft every capital had: ferries and fishing skiffs, and Jeju's log raft (teu).
 * Crews are baked into the hull at true size (a man is 1.65 m), so the scale reads at a glance.
 */

export type BoatKind = 'tangTower' | 'tang' | 'goguryeo' | 'silla' | 'baekje' | 'yamato' | 'tamla' | 'ayuta' | 'ferry' | 'skiff' | 'teu';

type Parts = THREE.BufferGeometry[];

const col = (hex: string) => new THREE.Color(hex);

const GILT = '#d9ab45';
const GILT_PALE = '#f0cf6a';

/** The stuff the pieces now being made are of; a ship shown alone is one mesh per stuff (`shipSurface.ts`). */
let STUFF: ShipStuff = 'wood';

/** Make pieces of another stuff: `of('lacquer', () => …)`. */
function of<T>(stuff: ShipStuff, make: () => T): T {
	const was = STUFF;
	STUFF = stuff;
	try {
		return make();
	} finally {
		STUFF = was;
	}
}

/** The rig's `piece`, which also notes the stuff: gilt by its colour, a flag as silk, the rest as told. */
function piece(g: THREE.BufferGeometry, color: THREE.ColorRepresentation | Paint, o: PieceOpts = {}): THREE.BufferGeometry {
	paintPiece(g, color, o);
	g.userData.stuff = color === GILT || color === GILT_PALE ? 'gilt' : o.part === PART.flag ? 'silk' : STUFF;
	return g;
}

/* ------------------------------------------------------------------ the parts that move */

/** An oar on its thole: the geometry is drawn about the thole, which is the pivot. */
type OarPart = { pivot: V3; side: 1 | -1; geo: THREE.BufferGeometry };
/** A sail that can be lowered: cloth and spars, each vertex with where it lies when the sail is down. */
type SailPart = { cloth: THREE.BufferGeometry; spars: THREE.BufferGeometry; foot: number };
type CrewPart = { role: Role; dress: Dress; x: number; y: number; z: number; yaw: number; cloth?: string };
/** The rudder about the head of its post: the post leans `rake` radians aft of upright. */
type RudderPart = { geo: THREE.BufferGeometry; pivot: V3; rake: number };
/** Where a hand can walk: the main deck between two length fractions, clear of the houses on it. */
type WalkSpec = { from: number; to: number; inset: number; hands: number; dress: Dress; role?: Role };
type Moving = { oars: OarPart[]; sails: SailPart[]; crew: CrewPart[]; rudder: RudderPart | null; hull: HullSpec | null; floors: Floor[] };
/** A floor above the main deck that a figure can stand on: a storey's roof-deck, a dais. */
type Floor = { x0: number; x1: number; z0: number; z1: number; y: number };

/** Set while a ship is built to be shown alone: the moving parts are kept apart, not merged into the hull. */
let MOVING: Moving | null = null;

/** Set while a ship is built for the 3D map (`mapShipGeometry`): no crew, no oars, no rigging lines, and the sail cloth marked. */
let MAP = false;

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
	/**
	 * How much of the sheer's rise toward the ends the deck follows (default 1, all of it). A Korean hull's
	 * sides sweep up high at stern and bow over a deck that rises far less, so the bulwark stands tall there:
	 * the museum models of the Hanseong Baekje Museum and the Jang Bogo trade ship all have it.
	 */
	deckRise?: number;
	/** Hull colour by length fraction (0 stern, 1 bow) and height. */
	paint: (u: number, y: number) => THREE.Color;
	deck: string;
	rail: string;
	/** Height of one strake of planking (default 0.42 m). */
	strake?: number;
	/** The rail and the stanchions are lacquered, not bare timber. */
	lacquer?: boolean;
};

/** Set while the lapped hull samples a strake's ground colour: no painted seams, the laps are real. */
let FLAT = false;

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
		if (FLAT) return out.copy(cb);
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

/** A station of the hull at a length fraction: where it is, how wide, its sheer and its floor. */
function station(h: HullSpec, u: number): { z0: number; b: number; yt: number; yb: number; rake: number } {
	return {
		z0: -h.L / 2 + h.L * u,
		b: (h.B / 2) * width(h, u),
		yt: sheer(h, u),
		yb: -h.draft * (1 - 0.75 * Math.pow(Math.abs(2 * u - 1), 3)),
		rake: Math.pow(Math.abs(2 * u - 1), 4) * (u < 0.5 ? -h.sternRake : h.bowRake)
	};
}

/** `f` at the chine, where the side meets the floor. */
const F_CHINE = 2.629;

/** The side's section down from the gunwale (`f` 0) to the chine: [half-breadth as a share of the beam's, depth as a share of the side's]. */
function sideShape(f: number): [number, number] {
	const sec: [number, number, number][] = [
		[0, 1, 0],
		[1, 1.02, 0.35],
		[2.057, 0.92, 0.72],
		[F_CHINE, 0.74, 0.92]
	];
	for (let i = 0; i < sec.length - 1; i++) {
		const [f0, x0, d0] = sec[i];
		const [f1, x1, d1] = sec[i + 1];
		if (f <= f1) {
			const t = (f - f0) / (f1 - f0);
			return [x0 + (x1 - x0) * t, d0 + (d1 - d0) * t];
		}
	}
	return [0.74, 0.92];
}

/** A lofted flat-bottomed hull with raked transom bow and stern, its deck and its rails. */
function hull(p: Parts, h: HullSpec): void {
	if (FINE) return lappedHull(p, h);
	const N = 16;
	const rows: THREE.Vector3[][] = [];
	const deckRows: THREE.Vector3[][] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const { z0, b, yt, yb, rake } = station(h, u);
		// a hanseon's floor is broad and flat: thick planks laid side by side, the sides rising off its edge
		const bb = b * 0.62;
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
		rows.push(sec.map(([x, y]) => new THREE.Vector3(x, y, z0 + rake * ((y - yb) / (yt - yb || 1)))));
		const yd = deckAt(h, u);
		const kd = (yd - yb) / (yt - yb || 1);
		deckRows.push([new THREE.Vector3(b * 0.97, yd, z0 + rake * kd), new THREE.Vector3(-b * 0.97, yd, z0 + rake * kd)]);
	}
	const zero = (r: THREE.Vector3[][]) => r.map((row) => row.map(() => [0, 0] as [number, number]));
	const paint: Paint = (_x, y, z, out) => {
		out.copy(h.paint((z + h.L / 2) / h.L, y));
	};
	p.push(piece(surface(rows, zero(rows), new THREE.Vector3(1, 0, 0)), paint, { grad: 0.18 }));
	p.push(piece(cap(rows[0]), paint, { grad: 0.18 }));
	p.push(piece(cap(rows[N]), paint, { grad: 0.18 }));
	p.push(piece(surface(deckRows, zero(deckRows), new THREE.Vector3(0, 1, 0)), h.deck, { grad: 0 }));
	const r = Math.max(0.04, h.B * 0.012);
	const last = rows[0].length - 1;
	for (const side of [0, last]) {
		for (let i = 0; i < N; i++) p.push(piece(rod(r, rows[i][side].toArray() as [number, number, number], rows[i + 1][side].toArray() as [number, number, number], 5), h.rail, { grad: 0 }));
	}
}

/**
 * The hull of a ship shown alone, planked as it was built: each strake of the side is its own board
 * lapped over the one below (the Korean hull's rabbeted lap, and the Tang hull's too), so every seam
 * is a real step that takes the light; each strake is several boards end to end, no two the same tone;
 * the planks just above the water are dark with it. A capping rail on the gunwale, stanchions inside
 * the bulwark, and the deck's planks with their seams and butts.
 */
function lappedHull(p: Parts, h: HullSpec): void {
	const N = 48;
	const lapH = h.strake ?? 0.42;
	const NS = Math.max(3, Math.round(((h.D + h.draft) * 0.95) / lapH));
	const lap = Math.min(0.07, lapH * 0.16);
	const mid = station(h, 0.5);
	const wet = col('#3e3a2a');
	const tint = new Map<string, THREE.Color>();
	const key = (x: number, y: number, z: number) => `${Math.round(x * 400)},${Math.round(y * 400)},${Math.round(z * 400)}`;
	const rows: THREE.Vector3[][] = [];
	const deckRows: THREE.Vector3[][] = [];
	const c = new THREE.Color();
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const { z0, b, yt, yb, rake } = station(h, u);
		const row: THREE.Vector3[] = [];
		const put = (x: number, y: number, colour: THREE.Color) => {
			const v = new THREE.Vector3(x, y, z0 + rake * ((y - yb) / (yt - yb || 1)));
			row.push(v);
			// keyed as the float the geometry will hold, so the painter finds it again
			tint.set(key(Math.fround(v.x), Math.fround(v.y), Math.fround(v.z)), colour.clone());
		};
		const strake = (k: number, s: number) => {
			const fTop = (k * F_CHINE) / NS;
			const fBot = ((k + 1) * F_CHINE) / NS;
			// a strake keeps its paint from stem to stern: the band follows the sheer, as the plank does
			const [, dm] = sideShape((fTop + fBot) / 2);
			FLAT = true;
			const ground = h.paint(0.5, mid.yt - (mid.yt - mid.yb) * dm).clone();
			FLAT = false;
			const board = Math.floor((u * h.L + k * 1.7) / 4.5);
			ground.multiplyScalar(1 + ((((k * 7919 + board * 104729) % 17) + 17) % 17) / 17 * 0.26 - 0.13);
			const ends: [number, number][] = s > 0 ? [[fTop, 0], [fBot, lap]] : [[fBot, lap], [fTop, 0]];
			for (const [f, off] of ends) {
				const [xs, dep] = sideShape(f);
				const y = yt - (yt - yb) * dep;
				// under the lap of the strake above, a plank is in shadow and holds the damp
				c.copy(ground).multiplyScalar(off ? 1.06 : 0.66);
				if (y < 0.3) c.lerp(wet, 0.6 * (1 - Math.max(0, y) / 0.3));
				if (y < 0.02) c.set('#2e2620');
				put(s * (b * xs + off), y, c);
			}
		};
		for (let k = 0; k < NS; k++) strake(k, 1);
		const bb = b * 0.74;
		c.set('#2e2620');
		put(bb * 0.45, yb, c);
		put(-bb * 0.45, yb, c);
		for (let k = NS - 1; k >= 0; k--) strake(k, -1);
		rows.push(row);
		const yd = deckAt(h, u);
		const kd = (yd - yb) / (yt - yb || 1);
		const across = Math.max(2, Math.round((h.B * 0.97) / 0.1));
		const drow: THREE.Vector3[] = [];
		for (let j = 0; j <= across; j++) drow.push(new THREE.Vector3(b * 0.97 * (1 - (2 * j) / across), yd, z0 + rake * kd));
		deckRows.push(drow);
	}
	const zero = (r: THREE.Vector3[][]) => r.map((row) => row.map(() => [0, 0] as [number, number]));
	const paint: Paint = (x, y, z, out) => {
		const t = tint.get(key(x, y, z));
		if (t) out.copy(t);
		else out.copy(h.paint((z + h.L / 2) / h.L, y));
	};
	p.push(piece(surface(rows, zero(rows), new THREE.Vector3(1, 0, 0)), paint, { grad: 0 }));
	p.push(piece(cap(rows[0]), paint, { grad: 0.18 }));
	p.push(piece(cap(rows[N]), paint, { grad: 0.18 }));
	const deckC = col(h.deck);
	const seam = deckC.clone().multiplyScalar(0.55);
	// deck planks run fore and aft, 30 cm wide, butted every few metres, each its own tone
	const planks: Paint = (x, _y, z, out) => {
		const k = (x + 20) / 0.3;
		const n = Math.floor(k);
		const butt = (z + 60 + (n % 3) * 1.3) / 3.9;
		if (k - n < 0.3 || butt - Math.floor(butt) < 0.012) return void out.copy(seam);
		out.copy(deckC).multiplyScalar(0.92 + ((((n * 31 + Math.floor(butt) * 17) % 11) + 11) % 11) / 11 * 0.16);
	};
	p.push(piece(surface(deckRows, zero(deckRows), new THREE.Vector3(0, 1, 0)), planks, { grad: 0 }));
	of(h.lacquer ? 'lacquer' : 'wood', () => {
		// the capping rail: a squared timber laid along the gunwale, and stanchions under it inside the bulwark
		const r = Math.max(0.075, h.B * 0.016);
		const last = rows[0].length - 1;
		for (const side of [0, last]) {
			for (let i = 0; i < N; i++) {
				const a = rows[i][side];
				const q = rows[i + 1][side];
				p.push(piece(rod(r, [a.x, a.y + r * 0.4, a.z], [q.x, q.y + r * 0.4, q.z], 4), h.rail, { grad: 0.1 }));
			}
		}
		const ns = Math.round(h.L / 1.3);
		for (let i = 1; i < ns; i++) {
			const u = 0.04 + (0.92 * i) / ns;
			const { z0, b, yt, yb, rake } = station(h, u);
			const yd = deckAt(h, u);
			for (const s of [1, -1]) {
				const g = new THREE.BoxGeometry(0.1, yt - yd, 0.13);
				g.translate(s * (b * 0.985 - 0.07), (yd + yt) / 2, z0 + rake * ((yd - yb) / (yt - yb || 1)));
				p.push(piece(g, h.rail, { grad: 0.15 }));
			}
		}
	});
}

/** Deck height (top of the deck planks) at a length fraction. */
function deckAt(h: HullSpec, u: number): number {
	return h.D - h.bulwark + (h.deckRise ?? 1) * (sheer(h, u) - h.D);
}

/** A point on the hull's side: `f` 0 at the gunwale, 1 a third of the way down to the floor; `s` the side. */
function sidePt(h: HullSpec, u: number, f: number, s: number): THREE.Vector3 {
	const { z0, b, yt, yb, rake } = station(h, u);
	const [xs, dep] = sideShape(Math.min(f, F_CHINE));
	const y = yt - (yt - yb) * dep;
	return new THREE.Vector3(s * b * xs, y, z0 + rake * ((y - yb) / (yt - yb || 1)));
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
	// the rudder: a broad blade hung behind the stern transom on a post that runs up the raked transom's
	// face, the tiller over the deck. It is its own part, turning about the post.
	{
		const yb0 = -h.draft * 0.25;
		const top = sheer(h, 0) + 0.55;
		const zLow = -h.L / 2 - 0.08;
		const zTop = -h.L / 2 - h.sternRake - 0.08;
		const chord = Math.max(0.6, h.L * 0.07);
		const bh = h.draft * 1.15 + 0.3;
		const fall = top - (yb0 - bh + 0.3);
		const len = Math.hypot(fall, zLow - zTop);
		const thick = Math.max(0.07, h.B * 0.016);
		const parts: Parts = [];
		parts.push(piece(rod(thick, [0, 0, 0], [0, -len, 0], 8), wood, { grad: 0.1 }));
		// the blade: three boards side by side, cleated together
		for (let k = 0; k < 3; k++) {
			const board = new THREE.BoxGeometry(thick * 1.1, bh, chord / 3 - 0.02);
			board.translate(0, -len + bh / 2, -(chord / 3) * (k + 0.5) - thick);
			parts.push(piece(board, wood, { grad: 0.2 }));
		}
		for (const t of [0.25, 0.75]) {
			const cleat = new THREE.BoxGeometry(thick * 1.7, 0.1, chord);
			cleat.translate(0, -len + bh * t, -chord / 2 - thick);
			parts.push(piece(cleat, dark, { grad: 0 }));
		}
		const tl = o.tiller ?? Math.min(4, h.L * 0.16);
		parts.push(piece(rod(0.05, [0, -0.12, 0], [0, 0.05, tl], 6), dark, { grad: 0 }));
		if (MOVING) MOVING.rudder = { geo: merge(parts), pivot: [0, top, zTop], rake: -Math.atan2(zLow - zTop, fall) };
	}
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
		p.push(piece(blob(0.02, r * 0.28, r * 0.14, q.x + side * 0.045, q.y + Math.sin(a) * r * 0.62, q.z + Math.cos(a) * r * 0.62, 6), GILT_PALE, { grad: 0 }));
	}
	p.push(piece(blob(0.03, r * 0.22, r * 0.22, q.x + side * 0.05, q.y, q.z, 8), '#a3231e', { grad: 0 }));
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

/** One wall of a house on deck: where it stands, which way it runs and which way it faces. */
type Face = { cx: number; cz: number; tx: number; tz: number; nx: number; nz: number; len: number };

/** The four walls of a `w` by `d` house centred at (x, z): fore, aft, starboard, port. */
function faces(w: number, d: number, x: number, z: number): Face[] {
	return [
		{ cx: x, cz: z + d / 2, tx: 1, tz: 0, nx: 0, nz: 1, len: w },
		{ cx: x, cz: z - d / 2, tx: 1, tz: 0, nx: 0, nz: -1, len: w },
		{ cx: x + w / 2, cz: z, tx: 0, tz: 1, nx: 1, nz: 0, len: d },
		{ cx: x - w / 2, cz: z, tx: 0, tz: 1, nx: -1, nz: 0, len: d }
	];
}

/** A board on a wall: `along` its run and `ht` high, `thick` through, centred `t` along at height `y`, `out` proud. */
function slab(f: Face, t: number, y: number, along: number, ht: number, thick: number, out = 0): THREE.BufferGeometry {
	const g = f.tx ? new THREE.BoxGeometry(along, ht, thick) : new THREE.BoxGeometry(thick, ht, along);
	g.translate(f.cx + f.tx * t + f.nx * out, y, f.cz + f.tz * t + f.nz * out);
	return g;
}

const tube = (pts: V3[], r: number, radial = 5) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((v) => new THREE.Vector3(...v))), pts.length * 2, r, radial, false);

/**
 * A ridge-end ornament (치미, chimi): the tall finned horn that closes a tiled ridge, curling in over
 * it. RECORD: Baekje and Silla set great chimi on their halls (the Mireuksa and Hwangnyongsa pieces
 * survive); on a ship's house they are the chronicle's. (`dx`, `dz`) points in along the ridge.
 */
function ridgeHorn(p: Parts, x: number, y: number, z: number, h: number, dx: number, dz: number, color: string): void {
	const pts: V3[] = [];
	for (let j = 0; j <= 8; j++) {
		const t = j / 8;
		const lean = Math.sin(t * 1.9) * h * 0.42 - h * 0.12;
		pts.push([x + dx * lean, y + t * h, z + dz * lean]);
	}
	p.push(piece(tube(pts, h * 0.13, 6), color, { grad: 0.2 }));
	for (let i = 1; i < 6; i++) {
		const t = i / 6;
		const lean = Math.sin(t * 1.9) * h * 0.42 - h * 0.12 - h * 0.17;
		p.push(piece(blob(h * 0.07, h * 0.1, h * 0.07, x + dx * lean, y + t * h, z + dz * lean, 6), color, { grad: 0 }));
	}
}

type RoofLook = { tile: string; rafter?: string; over?: number; ridge?: 'chimi' | 'plain'; stuff?: ShipStuff };

/**
 * A hipped roof of fired tile as the Three Kingdoms laid them: the slopes sag between ridge and eave
 * and the eaves lift at the corners; rows of round cover-tiles run down every slope, each ending in a
 * roundel at the eave; a ridge of stacked tile along the top and down each hip; rafters under the
 * eaves. `w` by `d` over all, `H` to the ridge.
 */
function tiledRoof(p: Parts, w: number, d: number, H: number, x: number, y: number, z: number, o: RoofLook): void {
	if (!FINE) return roof(p, w, d, H, x, y, z, o.tile);
	const a = w / 2;
	const b = d / 2;
	const m = Math.min(a, b);
	const lift = m * 0.13;
	const Y = (px: number, pz: number) => {
		const t = Math.max(0, Math.min(a - Math.abs(px), b - Math.abs(pz)) / m);
		const c = Math.min(Math.abs(px) / a, Math.abs(pz) / b);
		return H * (0.42 * t + 0.58 * t * t) + lift * c * c * c * (1 - t) * (1 - t);
	};
	const P = (px: number, pz: number, up = 0): V3 => [x + px, y + Y(px, pz) + up, z + pz];
	const tile = col(o.tile);
	of(o.stuff ?? 'tile', () => {
		const nx = Math.ceil(w / 0.2);
		const nz = Math.ceil(d / 0.2);
		const rows: THREE.Vector3[][] = [];
		for (let i = 0; i <= nz; i++) {
			const row: THREE.Vector3[] = [];
			for (let j = 0; j <= nx; j++) row.push(new THREE.Vector3(...P(-a + (w * j) / nx, -b + (d * i) / nz)));
			rows.push(row);
		}
		const pan: Paint = (px, _py, pz, out) => {
			const k = Math.floor((px - x) / 0.3) * 13 + Math.floor((pz - z) / 0.3) * 7;
			out.copy(tile).multiplyScalar(0.8 + (((k % 9) + 9) % 9) / 9 * 0.14);
		};
		p.push(piece(surface(rows, rows.map((r) => r.map(() => [0, 0] as [number, number])), new THREE.Vector3(0, 1, 0)), pan, { grad: 0 }));
		// the cover-tiles: a rib down the fall of each slope, a roundel closing it at the eave
		const rib = (at: (dist: number) => [number, number], run: number) => {
			const pts: V3[] = [];
			for (let q = 0; q <= 5; q++) {
				const [px, pz] = at((run * q) / 5);
				pts.push(P(px, pz, 0.035));
			}
			p.push(piece(tube(pts, 0.055), o.tile, { grad: 0 }));
			p.push(piece(blob(0.07, 0.07, 0.07, ...pts[0], 6), o.tile, { grad: 0 }));
		};
		for (let px = -a + 0.16; px < a; px += 0.31) for (const sg of [1, -1]) rib((dist) => [px, sg * (b - dist)], Math.min(a - Math.abs(px), b));
		for (let pz = -b + 0.16; pz < b; pz += 0.31) for (const sg of [1, -1]) rib((dist) => [sg * (a - dist), pz], Math.min(b - Math.abs(pz), a));
		// the ridge along the longer way, and a ridge down each hip to its corner
		const alongX = a >= b;
		const rl = Math.abs(a - b);
		const end = (sg: number): [number, number] => (alongX ? [sg * rl, 0] : [0, sg * rl]);
		if (rl > 0.2) {
			const [ax, az] = end(-1);
			const [bx, bz] = end(1);
			p.push(piece(rod(0.14, P(ax, az, 0.1), P(bx, bz, 0.1), 8), o.tile, { grad: 0.2 }));
			p.push(piece(rod(0.07, P(ax, az, 0.26), P(bx, bz, 0.26), 6), o.tile, { grad: 0 }));
		}
		for (const sx of [1, -1])
			for (const sz of [1, -1]) {
				const [ex, ez] = end(alongX ? sx : sz);
				const pts: V3[] = [];
				for (let q = 0; q <= 6; q++) pts.push(P(ex + ((sx * a - ex) * q) / 6, ez + ((sz * b - ez) * q) / 6, 0.07));
				p.push(piece(tube(pts, 0.09, 6), o.tile, { grad: 0 }));
				p.push(piece(blob(0.12, 0.14, 0.12, ...P(sx * a, sz * b, 0.14), 7), o.tile, { grad: 0 }));
			}
		if (rl > 0.2) {
			for (const sg of [1, -1]) {
				const [ex, ez] = end(sg);
				const top = P(ex, ez, 0.2);
				if (o.ridge === 'chimi') ridgeHorn(p, top[0], top[1], top[2], Math.max(0.6, m * 0.3), alongX ? -sg : 0, alongX ? 0 : -sg, GILT);
				else ridgeHorn(p, top[0], top[1], top[2], Math.max(0.35, m * 0.16), alongX ? -sg : 0, alongX ? 0 : -sg, o.tile);
			}
		} else {
			// a square roof closes in a point: a gilt jar on its crown
			p.push(piece(lathe([[0.001, 0], [0.2, 0.02], [0.26, 0.2], [0.14, 0.42], [0.07, 0.5], [0.11, 0.6], [0.001, 0.78]], 12).translate(x, y + H, z), GILT, { grad: 0.2 }));
		}
	});
	// the rafters' ends under the eaves
	if (o.rafter) {
		const over = o.over ?? 0.9;
		of('lacquer', () => {
			for (let px = -a + 0.25; px < a; px += 0.45) for (const sg of [1, -1]) p.push(piece(rod(0.04, P(px, sg * (b - over), -0.13), P(px, sg * (b - 0.04), -0.06), 4), o.rafter as string, { grad: 0 }));
			for (let pz = -b + 0.25; pz < b; pz += 0.45) for (const sg of [1, -1]) p.push(piece(rod(0.04, P(sg * (a - over), pz, -0.13), P(sg * (a - 0.04), pz, -0.06), 4), o.rafter as string, { grad: 0 }));
		});
	}
}

type HallLook = RoofLook & {
	post: string;
	lintel: string;
	/** The boarded dado under the screens. */
	panel: string;
	/** The dark behind the lattice. */
	lattice: string;
	/** A veranda this wide round the house, with a balustrade. */
	veranda?: number;
	/** No walls: an open pavilion of posts under the roof. */
	open?: boolean;
};

/**
 * A timber house on deck, framed as a hall was: a sill, round posts a bay apart swelling a little at
 * the waist, a lintel and a plate over them, a bracket arm on each post's head carrying the eave, and
 * between the posts a boarded dado under lattice screens; lattice doors in the middle bay facing the
 * bow. Over it a tiled hip roof. One storey: the Samhan built no higher on a ship.
 */
function pavilion(p: Parts, w: number, d: number, ht: number, x: number, y: number, z: number, k: HallLook): void {
	const over = k.over ?? 0.9;
	const H = Math.min(w, d) * 0.3 + 0.5;
	if (!FINE) {
		block(p, w, ht, d, x, y, z, windows(k.panel, k.lattice, y, ht));
		roof(p, w + 1.2, d + 1.2, H * 0.8, x, y + ht, z, k.tile);
		return;
	}
	const v = k.veranda ?? 0;
	of('lacquer', () => {
		const sill = new THREE.BoxGeometry(w + v * 2 + 0.3, 0.18, d + v * 2 + 0.3);
		sill.translate(x, y + 0.09, z);
		p.push(piece(sill, k.post, { grad: 0.2 }));
	});
	const y0 = y + 0.18;
	for (const [fi, f] of faces(w, d, x, z).entries()) {
		const bays = Math.max(1, Math.round(f.len / 1.7));
		const bay = f.len / bays;
		of('lacquer', () => {
			for (let i = 0; i <= bays; i++) {
				// a corner post belongs to two walls: the fore and aft walls raise them
				if ((i === 0 || i === bays) && fi > 1) continue;
				const t = -f.len / 2 + i * bay;
				const post = lathe([[0.11, 0], [0.128, ht * 0.35], [0.1, ht]], 10);
				post.translate(f.cx + f.tx * t, y0, f.cz + f.tz * t);
				p.push(piece(post, k.post, { grad: 0.12 }));
				// the bracket arm on the post's head, reaching out under the eave
				for (const [out, yy, len] of [[0.2, ht - 0.1, 0.5], [0.34, ht + 0.06, 0.8]] as const) {
					const arm = slab(f, t, y0 + yy, 0.16, 0.13, len, out);
					p.push(piece(arm, k.lintel, { grad: 0 }));
				}
				p.push(piece(blob(0.07, 0.07, 0.07, f.cx + f.tx * t + f.nx * 0.72, y0 + ht + 0.06, f.cz + f.tz * t + f.nz * 0.72, 6), GILT, { grad: 0 }));
			}
			p.push(piece(slab(f, 0, y0 + ht - 0.24, f.len + 0.24, 0.2, 0.15), k.lintel, { grad: 0 }));
			p.push(piece(slab(f, 0, y0 + ht - 0.02, f.len + 0.5, 0.13, 0.2), k.post, { grad: 0 }));
		});
		for (let i = 0; i < bays; i++) {
			const t = -f.len / 2 + (i + 0.5) * bay;
			const bw = bay - 0.26;
			if (k.open) {
				// an open bay: a low rail between the posts
				of('lacquer', () => {
					p.push(piece(slab(f, t, y0 + 0.62, bw, 0.07, 0.07), k.post, { grad: 0 }));
					p.push(piece(slab(f, t, y0 + 0.3, bw, 0.05, 0.05), k.post, { grad: 0 }));
				});
				continue;
			}
			const door = fi === 0 && i === Math.floor(bays / 2);
			const dado = door ? 0 : ht * 0.28;
			if (!door) p.push(piece(slab(f, t, y0 + dado / 2, bw, dado, 0.06), k.panel, { grad: 0.15 }));
			const top = ht - 0.36;
			p.push(piece(slab(f, t, y0 + (dado + top) / 2, bw, top - dado, 0.04, -0.02), k.lattice, { grad: 0 }));
			// the lattice: upright and level bars over the dark
			of('lacquer', () => {
				const ups = Math.max(3, Math.round(bw / 0.2));
				for (let m = 1; m < ups; m++) p.push(piece(slab(f, t - bw / 2 + (m * bw) / ups, y0 + (dado + top) / 2, 0.028, top - dado, 0.03, 0.02), k.post, { grad: 0 }));
				const levels = Math.max(2, Math.round((top - dado) / 0.3));
				for (let m = 1; m < levels; m++) p.push(piece(slab(f, t, y0 + dado + ((top - dado) * m) / levels, bw, 0.028, 0.03, 0.02), k.post, { grad: 0 }));
				if (door) p.push(piece(slab(f, t, y0 + (dado + top) / 2, 0.07, top - dado, 0.05, 0.03), k.post, { grad: 0 }));
				p.push(piece(slab(f, t, y0 + top + 0.03, bw, 0.06, 0.07), k.post, { grad: 0 }));
			});
		}
	}
	if (v > 0.2) {
		// the veranda's balustrade: lotus-bud posts and two rails, open before the doors
		of('lacquer', () => {
			for (const [fi, f] of faces(w + v * 2, d + v * 2, x, z).entries()) {
				const n = Math.max(2, Math.round(f.len / 1.1));
				for (let i = 0; i <= n; i++) {
					const t = -f.len / 2 + (i * f.len) / n;
					if (fi === 0 && Math.abs(t) < 0.7) continue;
					p.push(piece(rod(0.04, [f.cx + f.tx * t, y0, f.cz + f.tz * t], [f.cx + f.tx * t, y0 + 0.7, f.cz + f.tz * t], 6), k.post, { grad: 0 }));
					p.push(piece(blob(0.06, 0.08, 0.06, f.cx + f.tx * t, y0 + 0.76, f.cz + f.tz * t, 7), GILT, { grad: 0 }));
				}
				for (const sg of fi === 0 ? [1, -1] : [0]) {
					const len = fi === 0 ? f.len / 2 - 0.7 : f.len;
					const t = fi === 0 ? sg * (0.7 + len / 2) : 0;
					p.push(piece(slab(f, t, y0 + 0.64, len, 0.06, 0.06), k.post, { grad: 0 }));
					p.push(piece(slab(f, t, y0 + 0.34, len, 0.04, 0.04), k.lintel, { grad: 0 }));
				}
			}
		});
	}
	tiledRoof(p, w + over * 2, d + over * 2, H, x, y0 + ht + 0.06, z, k);
}

type FortLook = { wall: string; trim: string; dark: string; floor: string };

/**
 * One storey of a Tang fighting castle, as Du You's Tongdian (801) lists a tower ship's: plank walls
 * with crossbow windows (弩窗) under propped shutters and spear holes (矛穴) between them, and over
 * the storey a deck walled with a crenellated parapet (女牆). Returns the height of that deck, where
 * the next storey or the men stand.
 */
function fortStorey(p: Parts, w: number, d: number, ht: number, x: number, y: number, z: number, k: FortLook): number {
	const top = y + ht + 0.16;
	if (!FINE) {
		block(p, w, ht, d, x, y, z, windows(k.wall, k.dark, y, ht));
		return top;
	}
	for (const [fi, f] of faces(w, d, x, z).entries()) {
		p.push(piece(slab(f, 0, y + ht / 2, f.len, ht, 0.14, -0.07), k.wall, { grad: 0.25 }));
		// wales along the wall and a stud every few boards
		of('lacquer', () => {
			for (const yy of [0.14, ht - 0.14]) p.push(piece(slab(f, 0, y + yy, f.len + 0.16, 0.16, 0.08, 0.03), k.trim, { grad: 0 }));
		});
		const studs = Math.max(2, Math.round(f.len / 1.25));
		for (let i = 0; i <= studs; i++) p.push(piece(slab(f, -f.len / 2 + (i * f.len) / studs, y + ht / 2, 0.11, ht - 0.3, 0.06, 0.03), k.dark, { grad: 0 }));
		const n = Math.max(1, Math.round(f.len / 2.5));
		for (let i = 0; i < n; i++) {
			const t = -f.len / 2 + ((i + 0.5) * f.len) / n;
			if (fi === 0 && i === Math.floor(n / 2)) {
				// the door in the fore wall
				p.push(piece(slab(f, t, y + 0.95, 0.9, 1.75, 0.03, 0.012), '#120b07', { grad: 0 }));
				of('lacquer', () => {
					for (const sg of [1, -1]) p.push(piece(slab(f, t + sg * 0.5, y + 0.95, 0.1, 1.85, 0.07, 0.03), k.trim, { grad: 0 }));
					p.push(piece(slab(f, t, y + 1.88, 1.1, 0.1, 0.07, 0.03), k.trim, { grad: 0 }));
				});
				continue;
			}
			const wy = y + ht * 0.6;
			p.push(piece(slab(f, t, wy, 0.62, 0.4, 0.03, 0.012), '#120b07', { grad: 0 }));
			of('lacquer', () => {
				p.push(piece(slab(f, t, wy - 0.24, 0.78, 0.07, 0.07, 0.03), k.trim, { grad: 0 }));
				for (const sg of [1, -1]) p.push(piece(slab(f, t + sg * 0.35, wy, 0.07, 0.48, 0.06, 0.03), k.trim, { grad: 0 }));
			});
			// the shutter, hinged at its head and propped open
			const sh = f.tx ? new THREE.BoxGeometry(0.7, 0.03, 0.46) : new THREE.BoxGeometry(0.46, 0.03, 0.7);
			if (f.tx) sh.rotateX(f.nz * 0.5);
			else sh.rotateZ(-f.nx * 0.5);
			sh.translate(f.cx + f.tx * t + f.nx * 0.24, wy + 0.32, f.cz + f.tz * t + f.nz * 0.24);
			p.push(piece(sh, k.wall, { grad: 0 }));
			// a spear hole beside it
			p.push(piece(slab(f, t + f.len / n / 2 - 0.1, y + ht * 0.34, 0.13, 0.13, 0.03, 0.012), '#120b07', { grad: 0 }));
		}
	}
	// the deck over the storey, its joists' ends showing under the overhang
	const floor = new THREE.BoxGeometry(w + 0.5, 0.16, d + 0.5);
	floor.translate(x, y + ht + 0.08, z);
	const fc = col(k.floor);
	p.push(
		piece(floor, (px, _py, _pz, out) => {
			const q = (px + 30) / 0.3;
			out.copy(fc).multiplyScalar(q - Math.floor(q) < 0.12 ? 0.6 : 0.94 + ((Math.floor(q) * 7) % 5) * 0.03);
		}, { grad: 0 })
	);
	for (const f of faces(w, d, x, z).slice(2)) {
		const n = Math.round(f.len / 1.1);
		for (let i = 0; i <= n; i++) p.push(piece(slab(f, -f.len / 2 + (i * f.len) / n, y + ht - 0.09, 0.14, 0.16, 0.5, 0.12), k.dark, { grad: 0 }));
	}
	// the parapet round that deck: a breast-high wall of boards, a merlon and an embrasure by turns
	for (const f of faces(w + 0.4, d + 0.4, x, z)) {
		p.push(piece(slab(f, 0, top + 0.3, f.len, 0.6, 0.09), k.wall, { grad: 0.2 }));
		of('lacquer', () => p.push(piece(slab(f, 0, top + 0.08, f.len + 0.1, 0.1, 0.13), k.trim, { grad: 0 })));
		const n = Math.max(2, Math.round(f.len / 0.95));
		for (let i = 0; i < n; i++) p.push(piece(slab(f, -f.len / 2 + ((i + 0.5) * f.len) / n, top + 0.84, (f.len / n) * 0.56, 0.5, 0.09), k.wall, { grad: 0.2 }));
	}
	MOVING?.floors.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: top });
	return top;
}

/** A ladder from one deck up to the next, leaning `run` metres toward +z at its foot. */
function ladder(p: Parts, x: number, y0: number, y1: number, z: number, run: number): void {
	if (!FINE) return;
	for (const sx of [1, -1]) p.push(piece(rod(0.04, [x + sx * 0.28, y0, z + run], [x + sx * 0.28, y1 + 0.5, z - run * 0.2], 5), '#4a3020', { grad: 0 }));
	const n = Math.round((y1 - y0) / 0.3);
	for (let i = 1; i <= n; i++) {
		const t = i / (n + 1);
		p.push(piece(rod(0.025, [x - 0.28, y0 + (y1 - y0) * t, z + run * (1 - t)], [x + 0.28, y0 + (y1 - y0) * t, z + run * (1 - t)], 4), '#4a3020', { grad: 0 }));
	}
}

/**
 * A traction trebuchet (拋車): the Tongdian sets them on a tower ship's top deck with a pile of stones.
 * A beam on an axle between two trestles; a gang hauls the ropes at its short end and the sling at
 * the long end throws.
 */
function trebuchet(p: Parts, x: number, y: number, z: number): void {
	if (!FINE) return;
	const wood = '#4a3020';
	for (const sx of [1, -1]) {
		for (const sz of [1, -1]) p.push(piece(rod(0.09, [x + sx * 0.95, y, z + sz * 1], [x + sx * 0.55, y + 2.9, z], 6), wood, { grad: 0.1 }));
		p.push(piece(rod(0.07, [x + sx * 0.95, y + 0.08, z - 1], [x + sx * 0.95, y + 0.08, z + 1], 5), wood, { grad: 0 }));
	}
	for (const sz of [1, -1]) p.push(piece(rod(0.07, [x - 0.95, y + 0.08, z + sz], [x + 0.95, y + 0.08, z + sz], 5), wood, { grad: 0 }));
	p.push(piece(rod(0.08, [x - 0.7, y + 2.9, z], [x + 0.7, y + 2.9, z], 8), '#2e2118', { grad: 0 }));
	const short: V3 = [x, y + 3.9, z + 1.5];
	const long: V3 = [x, y + 1.1, z - 3.4];
	p.push(piece(rod(0.085, short, long, 8), wood, { grad: 0.1 }));
	for (let i = 0; i < 7; i++) p.push(piece(rod(0.013, short, [x + (i - 3) * 0.22, y + 1.3, z + 2.1 + Math.abs(i - 3) * 0.08], 3), '#9c8560', { grad: 0 }));
	p.push(piece(rod(0.013, long, [x - 0.12, y + 0.22, z - 2.5], 3), '#9c8560', { grad: 0 }));
	p.push(piece(rod(0.013, long, [x + 0.12, y + 0.22, z - 2.5], 3), '#9c8560', { grad: 0 }));
	p.push(piece(blob(0.2, 0.17, 0.2, x, y + 0.2, z - 2.5, 8), '#8f8a80', { grad: 0.2 }));
	for (let i = 0; i < 9; i++) p.push(piece(blob(0.17, 0.15, 0.17, x + 1.5 + (i % 3) * 0.3, y + 0.15 + (i > 5 ? 0.25 : 0), z + 0.3 + Math.floor((i % 6) / 3) * 0.32, 7), i % 2 ? '#8f8a80' : '#7c7870', { grad: 0.2 }));
}

/** A hatch in the deck: a coaming of four timbers and a grating over the hold. */
function hatch(p: Parts, x: number, y: number, z: number, w: number, d: number): void {
	if (!FINE) return;
	const dark = new THREE.BoxGeometry(w, 0.04, d);
	dark.translate(x, y + 0.12, z);
	p.push(piece(dark, '#150e09', { grad: 0 }));
	for (const sx of [1, -1]) p.push(piece(new THREE.BoxGeometry(0.12, 0.2, d + 0.24).translate(x + sx * (w / 2 + 0.06), y + 0.1, z), '#5a3b26', { grad: 0.1 }));
	for (const sz of [1, -1]) p.push(piece(new THREE.BoxGeometry(w + 0.24, 0.2, 0.12).translate(x, y + 0.1, z + sz * (d / 2 + 0.06)), '#5a3b26', { grad: 0.1 }));
	const n = Math.round(w / 0.18);
	for (let i = 1; i < n; i++) p.push(piece(new THREE.BoxGeometry(0.05, 0.05, d).translate(x - w / 2 + (i * w) / n, y + 0.18, z), '#6e4a30', { grad: 0 }));
	const m = Math.round(d / 0.18);
	for (let i = 1; i < m; i++) p.push(piece(new THREE.BoxGeometry(w, 0.04, 0.05).translate(x, y + 0.16, z - d / 2 + (i * d) / m), '#6e4a30', { grad: 0 }));
}

/** Figures round the edge of a deck, facing out over its parapet. */
function ring(role: Role, dress: Dress, w: number, d: number, x: number, y: number, z: number, n: number): [Role, Dress, number, number, number, number, string?][] {
	const out: [Role, Dress, number, number, number, number, string?][] = [];
	const per = 2 * (w + d);
	for (let i = 0; i < n; i++) {
		let s = ((i + 0.5) / n) * per;
		for (const f of faces(w - 0.9, d - 0.9, x, z)) {
			const len = f.tx ? w : d;
			if (s < len) {
				const t = -f.len / 2 + (s / len) * f.len;
				out.push([role, dress, f.cx + f.tx * t, y, f.cz + f.tz * t, Math.atan2(f.nx, f.nz), dress === 'tang' ? '#a8321f' : undefined]);
				break;
			}
			s -= len;
		}
	}
	return out;
}

/** A chunky bevelled block (cabin, castle storey). */
function block(p: Parts, w: number, ht: number, d: number, x: number, y: number, z: number, paint: string | Paint): void {
	const g = bevelGeometry(w, ht, d, Math.min(w, ht, d) * 0.12);
	g.translate(x, y + ht / 2, z);
	p.push(piece(g, paint, { grad: 0.2 }));
}

/**
 * The raised after deck a stern house stands on: the deck climbs toward the stern, so the house gets a
 * level floor at the height of the deck under its after wall, built up from the deck under its fore wall.
 * Returns that floor's height.
 */
function poop(p: Parts, h: HullSpec, w: number, d: number, z: number, color: string): number {
	const uAft = Math.max(0, (z - d / 2 + h.L / 2) / h.L);
	const uFore = Math.min(1, (z + d / 2 + h.L / 2) / h.L);
	const top = deckAt(h, uAft) + 0.06;
	const low = deckAt(h, uFore) - 0.05;
	block(p, w + 0.4, top - low, d + 0.3, 0, low, z, color);
	MOVING?.floors.push({ x0: -w / 2 - 0.2, x1: w / 2 + 0.2, z0: z - d / 2 - 0.15, z1: z + d / 2 + 0.15, y: top });
	return top;
}

/** The sail colours of the Samhan's woven mat sails (황포돛): ochre-dyed, as on the museum models. */
const MAT = { baekje: '#c08a3c', goguryeo: '#9a7650', silla: '#a8916a', tamla: '#b49c70', batten: '#4a3420' };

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
	/** Woven matting (돗자리 돛) rather than sewn cloth: narrow upright mats laced edge to edge, each its own shade. */
	mat?: boolean;
};

/** A battened lug sail on its mast, with the battens as real slats. */
function sail(p: Parts, o: SailOpts): void {
	if (FINE) return riggedSail(p, o);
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
	const cloth = piece(surface(rows, rows.map((row) => row.map(() => [0, 0] as [number, number])), new THREE.Vector3(1, 0, 0)), o.color, { grad: 0.12 });
	if (MAP) cloth.userData.sail = true;
	p.push(cloth);
	const bc = o.batten ?? '#3a2a1e';
	const br = Math.max(0.03, o.width * 0.008);
	for (let r = 0; r < R; r += 2) {
		for (let c = 0; c < C - 1; c++) {
			const a = pt(r, c);
			const b = pt(r, c + 1);
			p.push(piece(rod(br, [a.x, a.y, a.z], [b.x, b.y, b.z], 5), bc, { grad: 0 }));
		}
	}
	const top = o.foot + o.height + (o.peak ?? 0);
	const mr = o.mast ?? Math.max(0.06, o.width * 0.018);
	p.push(piece(rod(mr, [x0, o.foot - o.height * 0.12, o.z], [x0, top + o.height * 0.06, o.z], 6), '#5a3b26', { grad: 0.15 }));
}

/** A piece that goes with a sail as it is lowered: `down` holds where each of its vertices ends. */
function lowering(g: THREE.BufferGeometry, down: THREE.BufferGeometry | Float32Array): THREE.BufferGeometry {
	const arr = down instanceof Float32Array ? down : (down.getAttribute('position').array as Float32Array).slice();
	g.setAttribute('aDown', new THREE.BufferAttribute(arr, 3));
	if (!(down instanceof Float32Array)) down.dispose();
	return g;
}

/**
 * The sail of a ship shown alone, rigged to work. The mast stands in a tabernacle of two cheeks, tapers
 * to a truck, and carries the halyard and the lifts that hold the boom; it stays with the hull. The
 * sail itself is a part of its own: matting sewn in cloths, bellying between its battens, a yard at the
 * head and a boom at the foot, a sheet from every batten gathered to one block on deck. Every vertex
 * knows where it lies when the yard is let down the mast and the battens stack on the boom, so the
 * sail lowers and hoists (`ShipRig.furl`).
 */
function riggedSail(p: Parts, o0: SailOpts): void {
	// the boom swings clear of the heads of the hands who walk under it
	const clear = o0.deck === undefined ? 0 : Math.max(0, Math.min(o0.deck + 2 - o0.foot, o0.height * 0.2));
	const o = { ...o0, foot: o0.foot + clear, height: o0.height - clear };
	const x0 = o.x ?? 0;
	const fore = o.fore ?? 0.3;
	const R = o.battens * 2 + 1;
	const trim = o.trim ?? 0.3;
	const cs = Math.cos(trim);
	const sn = Math.sin(trim);
	const belly = o.billow ?? o.width * 0.08;
	const deck = o.deck ?? o.foot - o.height * 0.12;
	/** `r` in batten rows (0 the boom, R-1 the yard), `k` 0..1 from luff to leech; `set` 1 hoisted, 0 stacked on the boom. */
	const pt = (r: number, k: number, set: number): V3 => {
		const t = r / (R - 1);
		const between = Math.abs(Math.sin((Math.PI * r) / 2));
		const lz = fore * o.width - k * o.width;
		let lx = belly * Math.sin(Math.PI * k) * (0.4 + 0.6 * Math.sin(Math.PI * t)) * (1 + 0.3 * between) * set;
		let y = o.foot + t * o.height + (o.peak ?? 0) * t * t * k;
		if (set < 1) {
			// lowered: the panels fold to either side of the boom, the battens lying one on the next
			const fold = (Math.floor(r / 2) % 2 ? 1 : -1) * 0.16 * between;
			lx += fold * (1 - set);
			y = o.foot + (y - o.foot) * (set + (1 - set) * 0.07);
		}
		return [x0 + lx * cs + lz * sn, y, o.z - lx * sn + lz * cs];
	};
	const cols = Math.max(6, Math.round(o.width / 0.3)) + 1;
	const rowsN = o.battens * 6 + 1;
	const grid = (set: number) => {
		const rows: THREE.Vector3[][] = [];
		for (let i = 0; i < rowsN; i++) {
			const row: THREE.Vector3[] = [];
			for (let j = 0; j < cols; j++) row.push(new THREE.Vector3(...pt((i / (rowsN - 1)) * (R - 1), j / (cols - 1), set)));
			rows.push(row);
		}
		return rows;
	};
	const up = grid(1);
	const dn = grid(0);
	const cloth = col(o.color);
	const seamC = cloth.clone().multiplyScalar(0.78);
	// sewn in upright cloths about 60 cm wide: the seams are darker, and each cloth weathers its own way.
	// A mat sail is woven in narrower mats, laced edge to edge, and darkens toward the foot where it is handled
	const width_ = o.mat ? 0.45 : 0.6;
	const seams: Paint = (x, y, z, out) => {
		const along = Math.abs((z - o.z) * cs + (x - x0) * sn + 40) / width_;
		const n = Math.floor(along);
		out.copy(along - n < (o.mat ? 0.14 : 0.09) ? seamC : cloth).multiplyScalar(0.93 + ((n * 5) % 7) * (o.mat ? 0.03 : 0.02));
		if (o.mat) out.multiplyScalar(0.82 + 0.18 * Math.min(1, Math.max(0, (y - o.foot) / (o.height * 0.5))));
	};
	const zero = up.map((row) => row.map(() => [0, 0] as [number, number]));
	const cg = of('cloth', () => piece(surface(up, zero, new THREE.Vector3(1, 0, 0)), seams, { grad: 0.1 }));
	const down = new Float32Array(rowsN * cols * 3);
	dn.forEach((row, i) => row.forEach((v, j) => down.set([v.x, v.y, v.z], (i * cols + j) * 3)));
	lowering(cg, down);
	const spars: Parts = [];
	const bc = o.batten ?? '#3a2a1e';
	const br = Math.max(0.035, o.width * 0.008);
	const SEG = 8;
	for (let r = 0; r < R; r += 2) {
		// the yard at the head and the boom at the foot are spars, heavier than the battens between
		const k = r === 0 || r === R - 1 ? 1.9 : 1;
		for (let c = 0; c < SEG; c++) {
			const g = piece(rod(br * k, pt(r, c / SEG, 1), pt(r, (c + 1) / SEG, 1), 6), bc, { grad: 0 });
			spars.push(lowering(g, rod(br * k, pt(r, c / SEG, 0), pt(r, (c + 1) / SEG, 0), 6)));
		}
		// the parrel: a loop of rope that holds the batten to the mast and slides down it
		const ring = (set: number) => {
			const [, y] = pt(r, fore, set);
			return new THREE.TorusGeometry(Math.max(0.1, o.width * 0.024), 0.022, 5, 12).rotateX(Math.PI / 2).translate(x0, y, o.z);
		};
		spars.push(lowering(piece(ring(1), '#9c8560', { grad: 0 }), ring(0)));
		// the sheet from the batten's after end to the block on deck
		const blockAt: V3 = [x0 * 0.5 + pt(0, 1, 1)[0] * 0.5, deck + 0.4, pt(0, 1, 1)[2] - o.width * 0.12];
		spars.push(lowering(piece(rod(0.014, pt(r, 1, 1), blockAt, 3), '#8a7350', { grad: 0 }), rod(0.014, pt(r, 1, 0), blockAt, 3)));
	}
	const top = o.foot + o.height + (o.peak ?? 0);
	// the halyard's running part: from the yard up to the masthead
	const head = (set: number): V3 => pt(R - 1, fore, set);
	const truck: V3 = [x0, top + o.height * 0.05, o.z];
	spars.push(lowering(piece(rod(0.016, head(1), truck, 3), '#8a7350', { grad: 0 }), rod(0.016, head(0), truck, 3)));
	MOVING?.sails.push({ cloth: cg, spars: merge(spars), foot: o.foot });

	// what stays: the mast, its tabernacle and truck, the halyard's fall, the lifts to the boom
	const mr = o.mast ?? Math.max(0.09, o.width * 0.022);
	const mh = truck[1] - deck;
	const mast = new THREE.CylinderGeometry(mr * 0.55, mr, mh, 12, 1);
	mast.translate(x0, deck + mh / 2, o.z);
	p.push(piece(mast, '#5a3b26', { grad: 0.2 }));
	for (const sx of [1, -1]) {
		const cheek = new THREE.BoxGeometry(mr * 0.9, Math.min(1.5, mh * 0.12), mr * 2.6);
		cheek.translate(x0 + sx * mr * 1.5, deck + Math.min(1.5, mh * 0.12) / 2, o.z);
		p.push(piece(cheek, '#4a3020', { grad: 0.15 }));
	}
	p.push(piece(rod(mr * 0.3, [x0 - mr * 2.2, deck + Math.min(1.5, mh * 0.12) * 0.7, o.z], [x0 + mr * 2.2, deck + Math.min(1.5, mh * 0.12) * 0.7, o.z], 6), '#2e2118', { grad: 0 }));
	for (const t of [0.3, 0.55, 0.8]) p.push(piece(new THREE.TorusGeometry(mr * (1 - 0.45 * t) + 0.012, 0.016, 5, 14).rotateX(Math.PI / 2).translate(x0, deck + mh * t, o.z), '#2e2118', { grad: 0 }));
	p.push(piece(blob(mr * 0.8, mr * 0.6, mr * 0.8, x0, truck[1] + mr * 0.3, o.z, 8), '#4a3020', { grad: 0 }));
	p.push(piece(rod(0.014, [x0, truck[1], o.z + mr], [x0, deck + 0.5, o.z + 0.4], 3), '#8a7350', { grad: 0 }));
	for (const k of [0.08, 0.98]) p.push(piece(rod(0.012, [x0, top - o.height * 0.04, o.z], pt(0, k, 1), 3), '#8a7350', { grad: 0 }));
}

/** A kingdom banner hanging off a pole: the cloth waves in the shader. */
function banner(p: Parts, x: number, y: number, z: number, h: number, color: string, o: { w?: number; ht?: number } = {}): void {
	const w = o.w ?? h * 0.42;
	const ht = o.ht ?? h * 0.3;
	p.push(piece(rod(Math.max(0.025, h * 0.012), [x, y, z], [x, y + h, z], 5), '#4a3020', { grad: 0 }));
	if (FINE) p.push(piece(blob(0.06, 0.09, 0.06, x, y + h + 0.06, z, 7), GILT, { grad: 0 }));
	const g = new THREE.PlaneGeometry(w, ht, FINE ? 14 : 6, FINE ? 6 : 2);
	g.rotateY(Math.PI / 2);
	g.translate(x, y + h - ht / 2 - h * 0.02, z - w / 2);
	p.push(piece(g, color, { part: PART.flag, pivot: [x, y, z], grad: 0.1 }));
}

/** A pennant streamer (narrow vertical sail) at a masthead. */
function pennant(p: Parts, x: number, y: number, z: number, len: number, color: string): void {
	const g = new THREE.PlaneGeometry(len, len * 0.18, FINE ? 14 : 6, 1);
	g.rotateY(Math.PI / 2);
	g.translate(x, y, z - len / 2);
	p.push(piece(g, color, { part: PART.flag, pivot: [x, y, z], grad: 0 }));
}

/**
 * Oars out of both sides. In a fleet each sweeps about its oarlock in the shader; on a ship shown
 * alone each is a part of its own, drawn about its thole: a loom with a grip inboard, a leather where
 * it bears, and a long narrow blade. `port` cuts an oar port in the side for it.
 */
function oars(p: Parts, h: HullSpec, n: number, from: number, to: number, reach: number, y?: number, port = false): void {
	if (MAP) return;
	for (let i = 0; i < n; i++) {
		const u = from + ((to - from) * (i + 0.5)) / n;
		const z = -h.L / 2 + h.L * u;
		const b = (h.B / 2) * width(h, u);
		const yl = y ?? sheer(h, u) - h.bulwark * 0.3;
		for (const s of [1, -1] as const) {
			if (!MOVING) {
				const g = rod(0.045, [s * b, yl, z], [s * (b + reach), -0.15, z - 0.4], 4);
				const blade = blob(0.03, 0.06, 0.32, s * (b + reach * 0.96), -0.1, z - 0.4, 5);
				p.push(piece(g, '#7a5236', { part: s > 0 ? PART.oar : PART.oarR, pivot: [s * b, yl, z], grad: 0 }));
				p.push(piece(blade, '#7a5236', { part: s > 0 ? PART.oar : PART.oarR, pivot: [s * b, yl, z], grad: 0 }));
				continue;
			}
			const tip = new THREE.Vector3(s * reach, -(yl + 0.2), -0.4);
			const len = tip.length();
			const dir = tip.clone().normalize();
			const at = (k: number): V3 => [dir.x * k, dir.y * k, dir.z * k];
			const parts: Parts = [];
			parts.push(piece(rod(0.04, at(-1.1), at(len * 0.74), 7), '#8a6038', { grad: 0 }));
			parts.push(piece(rod(0.05, at(-1.1), at(-0.78), 7), '#5a3b26', { grad: 0 }));
			parts.push(piece(rod(0.052, at(-0.14), at(0.14), 7), '#3a2a1e', { grad: 0 }));
			// the blade: long and narrow, edge to the water, a rib down its middle
			const bl = len * 0.3;
			const blade = new THREE.BoxGeometry(0.03, 0.17, bl);
			blade.translate(0, 0, bl / 2);
			blade.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir));
			blade.translate(...at(len * 0.72));
			parts.push(piece(blade, '#7a5236', { grad: 0 }));
			MOVING.oars.push({ pivot: [s * b, yl, z], side: s, geo: merge(parts) });
			if (port) {
				// the port it works through, framed
				const q = sidePt(h, u, 0, s);
				const hole = new THREE.BoxGeometry(0.05, 0.34, 0.42);
				hole.translate(s * (b + 0.03), yl, z);
				p.push(piece(hole, '#120b07', { grad: 0 }));
				for (const dy of [0.2, -0.2]) p.push(piece(new THREE.BoxGeometry(0.08, 0.06, 0.56).translate(s * (b + 0.05), yl + dy, z), '#2e2118', { grad: 0 }));
				void q;
			} else {
				// the thole pin it bears on
				p.push(piece(rod(0.03, [s * b, yl - 0.05, z + 0.09], [s * b, yl + 0.22, z + 0.09], 5), '#2e2118', { grad: 0 }));
			}
		}
	}
}

/** Crew: baked into the hull at true size in a fleet; on a ship shown alone each is a figure of their own. */
function crew(p: Parts, list: [Role, Dress, number, number, number, number?, string?][]): void {
	if (MAP) return;
	for (const [role, dress, x, y, z, yaw, cloth] of list) {
		if (MOVING) {
			MOVING.crew.push({ role, dress, x, y, z, yaw: yaw ?? 0, cloth });
			continue;
		}
		const g = figureGeometry(role, dress, { still: true, cloth });
		g.rotateY(yaw ?? 0);
		g.translate(x, y, z);
		p.push(g);
	}
}

/** Shrouds from a masthead to both rails. */
function shrouds(p: Parts, z: number, top: number, b: number, deck: number): void {
	// a junk's or a hanseon's mast stands in its partners without standing rigging: shown alone, it has none
	if (FINE || MAP) return;
	for (const s of [1, -1]) p.push(piece(rod(0.025, [0, top, z], [s * b, deck + 0.4, z - top * 0.12], 3), '#3a2a1e', { grad: 0 }));
}

/* ------------------------------------------------------------------ the boats */

type BoatDef = { parts: Parts; L: number; B: number; draft: number; bob: number; walk?: WalkSpec };

const TANG_FORT: FortLook = { wall: '#6b4630', trim: '#7a1a14', dark: '#2a1a10', floor: '#7a5a3e' };
const TANG_HALL: HallLook = { post: '#7a1a14', lintel: '#2a4a3e', panel: '#6b4630', lattice: '#1e130c', tile: '#3e4248', rafter: '#7a1a14', ridge: 'plain', over: 0.8 };
const GOGURYEO_HALL: HallLook = { post: '#6e1612', lintel: '#1f1a18', panel: '#8a5a36', lattice: '#1e130c', tile: '#4a4440', rafter: '#6e1612', ridge: 'chimi', over: 0.8 };
const SILLA_HALL: HallLook = { post: '#8a5a30', lintel: '#24477f', panel: '#b08458', lattice: '#3a2a1e', tile: '#6c6a64', rafter: '#8a5a30', ridge: 'plain', over: 0.6 };
const BAEKJE_HALL: HallLook = { post: '#a3231e', lintel: '#2f6a58', panel: '#c99a52', lattice: '#3a2418', tile: '#5e6066', rafter: '#2f6a58', ridge: 'chimi', veranda: 0.4, over: 0.95 };

/** One boat's merged parts; river craft carry folk in the site's own dress. */
function buildBoat(kind: BoatKind, dress: Dress): BoatDef {
	const p: Parts = [];
	if (kind === 'tangTower') {
		// the louchuan: by far the greatest hull on the sea, three fighting storeys over a broad barge
		const L = 54;
		const B = 13;
		const h: HullSpec = { L, B, D: 4.4, draft: 2.6, sheerBow: 1.6, sheerStern: 1.2, bowW: 0.78, sternW: 0.86, bowRake: 3, sternRake: 2, bulwark: 1.2, strake: 0.46, deck: '#7a5a3e', rail: '#7a1a14', lacquer: true, paint: strakes('#5e3e28', '#3e2818', { L, strake: 0.46, band: ['#7a1a14', 4.05] }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		const d = deckAt(h, 0.45);
		// three storeys of castle (樓三重), each set in from the one below, so every deck has its walk and its parapet
		const y1 = fortStorey(p, 9.6, 28, 3.2, 0, d, -1, TANG_FORT);
		const y2 = fortStorey(p, 7.6, 21, 2.7, 0, y1, -2.5, TANG_FORT);
		const y3 = fortStorey(p, 5.6, 14, 2.5, 0, y2, -4, TANG_FORT);
		ladder(p, 3.2, d, y1, 13.6, 1.3);
		ladder(p, -2.4, y1, y2, 8.6, 1.1);
		ladder(p, 1.8, y2, y3, 3.6, 1);
		// on the top deck: the commander's hall under tile, the drum, and the stone-thrower with its pile
		pavilion(p, 3.4, 4, 2.3, 0, y3, -8.2, TANG_HALL);
		drum(p, 0, y3, -4.6);
		trebuchet(p, 0, y3, 0.2);
		parapet(p, h, '#5a3a24', 0.05, 0.95);
		fit(p, h, { wood: '#4a3020', wales: [0.25, 0.7, 1.2, 1.7], masts: [20, -21.5], jars: 2, tiller: 6 });
		hatch(p, 0, deckAt(h, 0.8), 16.4, 2.2, 2.6);
		oars(p, h, 18, 0.14, 0.84, 7.5, 2.5, true);
		sail(p, { z: 20, foot: deckAt(h, 0.87) + 2.2, height: 19, width: 10, color: '#a8321f', battens: 10, peak: 1.4, trim: 0.25, deck: deckAt(h, 0.87) });
		sail(p, { z: 26, foot: deckAt(h, 0.98) + 1.6, height: 10, width: 3.6, fore: 0.15, color: '#a8321f', battens: 6, peak: 0.5, trim: 0.2, deck: deckAt(h, 0.98) });
		sail(p, { z: -21.5, foot: deckAt(h, 0.1) + 2, height: 11, width: 6.5, color: '#a8321f', battens: 7, peak: 0.8, trim: 0.35, deck: deckAt(h, 0.1) });
		shrouds(p, 20, deckAt(h, 0.87) + 21, 5, deckAt(h, 0.87));
		// flags on every storey (樹旗幟)
		for (const [w, dd, y, z] of [[9.6, 28, y1, -1], [7.6, 21, y2, -2.5], [5.6, 14, y3, -4]] as const)
			for (const sx of [1, -1]) for (const sz of [1, -1]) banner(p, sx * (w / 2 - 0.1), y + 0.6, z + sz * (dd / 2 - 0.1), 3.6, '#d8452b');
		if (FINE) for (let i = 0; i < 5; i++) for (const sx of [1, -1]) banner(p, sx * 3.7, y2 + 0.6, -10 + i * 3.6, 2.8, i % 2 ? '#e2bd4e' : '#d8452b');
		banner(p, 0, deckAt(h, 0.97) + 0.5, 25.4, 5, '#d8452b');
		crew(p, [
			...ring('archer', 'tang', 9.6, 28, 0, y1, -1, FINE ? 14 : 2),
			...ring('guard', 'tang', 7.6, 21, 0, y2, -2.5, FINE ? 10 : 2),
			...ring('archer', 'tang', 5.6, 14, 0, y3, -4, FINE ? 6 : 1),
			['official', 'tang', 0, y3, -5.6, 0],
			['guard', 'tang', 0.8, y3, 2.4, 3.1],
			['guard', 'tang', -0.8, y3, 2.6, 3.1],
			['man', 'tang', 1.2, deckAt(h, 0.82), 17, 0.4],
			['guard', 'tang', 0, deckAt(h, 0.95), 24, 0]
		]);
		return { parts: p, L, B, draft: 2.6, bob: 0.04, walk: { from: 0.13, to: 0.82, inset: 0.9, hands: 10, dress: 'tang', role: 'guard' } };
	}
	if (kind === 'tang') {
		// the fighting ship (鬥艦): a parapet on the bulwark with the oars under it, and inboard a fighting deck with a parapet of its own
		const L = 32;
		const B = 8;
		const h: HullSpec = { L, B, D: 3.1, draft: 1.7, sheerBow: 1.2, sheerStern: 1.4, bowW: 0.6, sternW: 0.8, bowRake: 2, sternRake: 1.4, bulwark: 1.1, deck: '#7a5a3e', rail: '#7a1a14', lacquer: true, paint: strakes('#5e3e28', '#3e2818', { L, band: ['#7a1a14', 2.8] }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		const d = deckAt(h, 0.4);
		const y1 = fortStorey(p, 4.8, 11, 2.2, 0, d, -5, TANG_FORT);
		ladder(p, 1.4, d, y1, 0.9, 1);
		drum(p, 0, y1, -7);
		pavilion(p, 2.8, 2.6, 1.9, 0, deckAt(h, 0.07), -13.4, TANG_HALL);
		parapet(p, h, '#5a3a24', 0.06, 0.94);
		fit(p, h, { wood: '#4a3020', wales: [0.25, 0.7, 1.3], masts: [6.2, 12], tiller: 4 });
		hatch(p, 0, deckAt(h, 0.63), 3.2, 1.6, 1.8);
		oars(p, h, 10, 0.2, 0.8, 5, undefined, false);
		sail(p, { z: 6.2, foot: deckAt(h, 0.69) + 1.6, height: 14, width: 8, color: '#a8321f', battens: 8, peak: 1, deck: deckAt(h, 0.69) });
		sail(p, { z: 12, foot: deckAt(h, 0.87) + 1.3, height: 9.5, width: 5, color: '#a8321f', battens: 6, peak: 0.7, trim: 0.36, deck: deckAt(h, 0.87) });
		shrouds(p, 6.2, deckAt(h, 0.69) + 16, 3.6, deckAt(h, 0.69));
		for (const sx of [1, -1]) for (const sz of [1, -1]) banner(p, sx * 2.3, y1 + 0.6, -5 + sz * 5.4, 3.4, '#d8452b');
		banner(p, 0, deckAt(h, 0.97) + 0.4, 15, 3.6, '#d8452b');
		crew(p, [
			...ring('archer', 'tang', 4.8, 11, 0, y1, -5, FINE ? 8 : 2),
			['official', 'tang', 0, y1, -3.4, 0],
			['man', 'tang', 0.8, deckAt(h, 0.7), 7.6, 0.5],
			['guard', 'tang', 0, deckAt(h, 0.94), 14, 0]
		]);
		return { parts: p, L, B, draft: 1.7, bob: 0.05, walk: { from: 0.13, to: 0.9, inset: 0.86, hands: 6, dress: 'tang', role: 'guard' } };
	}
	if (kind === 'goguryeo') {
		const L = 25;
		const B = 6;
		// the sides sweep up high to a tall stern and a raked bow over a deck that climbs far less
		const h: HullSpec = { L, B, D: 2.6, draft: 1.3, sheerBow: 1.7, sheerStern: 2.9, deckRise: 0.4, bowW: 0.48, sternW: 0.8, bowRake: 2, sternRake: 1.7, bulwark: 0.95, deck: '#8e6a44', rail: '#7a1a14', lacquer: true, paint: strakes('#7a4e2e', '#4e301c', { L, band: ['#2a2420', 2.35] }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		// one storey of castle at the stern, no more: a hall of dark red posts under grey tile, on a raised after deck
		const d = poop(p, h, 4, 5.2, -8.8, '#5a3820');
		pavilion(p, 4, 5.2, 2.3, 0, d, -8.8, GOGURYEO_HALL);
		shields(p, h, ['#7a1a14', '#2a2420'], 0.3, 0.8);
		drum(p, 0, deckAt(h, 0.36), -3.6);
		hands(p, h, 'goguryeo', 'archer', [0.38, 0.46, 0.62, 0.68, 0.76, 0.84], 0.7);
		fit(p, h, { wood: '#5a3820', wales: [0.15, 0.95], masts: [0.8, 7.5] });
		hatch(p, 0, deckAt(h, 0.67), 4.2, 1.4, 1.5);
		oars(p, h, 10, 0.34, 0.84, 4.2);
		sail(p, { z: 0.8, foot: deckAt(h, 0.53) + 1.2, height: 10.5, width: 7, color: MAT.goguryeo, batten: MAT.batten, mat: true, battens: 12, peak: 1, deck: deckAt(h, 0.53) });
		sail(p, { z: 7.5, foot: deckAt(h, 0.8) + 1.1, height: 7.5, width: 5.2, color: MAT.goguryeo, batten: MAT.batten, mat: true, battens: 9, peak: 0.7, trim: 0.36, deck: deckAt(h, 0.8) });
		shrouds(p, 0.8, deckAt(h, 0.53) + 12.5, 2.8, deckAt(h, 0.53));
		banner(p, 1.5, sheer(h, 0.02), -12.2, 5.2, '#C30000');
		banner(p, -1.5, sheer(h, 0.02), -12.2, 4.6, '#C30000');
		if (FINE) pennant(p, 0, deckAt(h, 0.53) + 12.4, 0.8, 3.4, '#C30000');
		crew(p, [
			['guard', 'goguryeo', 2.3, deckAt(h, 0.45), -1.5, 1.57],
			['guard', 'goguryeo', -2.3, deckAt(h, 0.5), 0, -1.57],
			['man', 'goguryeo', 0.6, deckAt(h, 0.7), 5, 0.3],
			['guard', 'goguryeo', 0, deckAt(h, 0.92), 9.6, 0]
		]);
		return { parts: p, L, B, draft: 1.3, bob: 0.06, walk: { from: 0.4, to: 0.9, inset: 0.45, hands: 3, dress: 'goguryeo', role: 'guard' } };
	}
	if (kind === 'silla') {
		const L = 20;
		const B = 5;
		// oiled dark timber, the sides swept up to a high stern; the blue rail is Silla's one colour
		const h: HullSpec = { L, B, D: 2.2, draft: 1.1, sheerBow: 1.4, sheerStern: 2.3, deckRise: 0.45, bowW: 0.5, sternW: 0.72, bowRake: 1.7, sternRake: 1.4, bulwark: 0.8, deck: '#a08058', rail: '#24477f', lacquer: true, paint: strakes('#6e4b2e', '#4a3220', { L, band: ['#5e4630', 1.95] }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		pavilion(p, 3, 3.6, 1.75, 0, poop(p, h, 3, 3.6, -3.4, '#6a4a2c'), -3.4, SILLA_HALL);
		fit(p, h, { wood: '#6a4a2c', masts: [3.4, -7.6] });
		// Silla's ships went to Tang as much for trade as for war: cargo on the deck forward of the mast
		cargo(p, 0, deckAt(h, 0.76), 4.6, 3, 3);
		hands(p, h, 'silla', 'man', [0.62, 0.74, 0.86]);
		if (FINE) pennant(p, 0, deckAt(h, 0.67) + 10.2, 3.4, 2.6, '#2A5FB8');
		sail(p, { z: 3.4, foot: deckAt(h, 0.67) + 1.2, height: 8.6, width: 6.4, color: MAT.silla, batten: MAT.batten, mat: true, battens: 11, peak: 0.3, fore: 0.45, deck: deckAt(h, 0.67) });
		sail(p, { z: -7.6, foot: deckAt(h, 0.12) + 1, height: 5.8, width: 4.2, color: MAT.silla, batten: MAT.batten, mat: true, battens: 7, peak: 0.3, fore: 0.45, trim: 0.4, deck: deckAt(h, 0.12) });
		banner(p, 0, sheer(h, 0.02), -10.2, 3.4, '#2A5FB8');
		crew(p, [
			['man', 'silla', 1.6, deckAt(h, 0.55), 1, 1.57],
			['guard', 'silla', 0, deckAt(h, 0.06), -8.9, 3.1],
			['man', 'silla', 0.4, deckAt(h, 0.92), 8.4, 0]
		]);
		return { parts: p, L, B, draft: 1.1, bob: 0.07, walk: { from: 0.52, to: 0.9, inset: 0.5, hands: 2, dress: 'silla' } };
	}
	if (kind === 'baekje') {
		// the great ship of the sea lanes, the finest afloat: longer than any other Samhan hull, and still half a Tang tower ship
		const L = 28;
		const B = 6.8;
		// a deep hull, the sides swept up to the highest stern of the Samhan's, in warm oiled timber under the vermilion band
		const h: HullSpec = { L, B, D: 2.6, draft: 1.3, sheerBow: 2.4, sheerStern: 3.1, deckRise: 0.4, bowW: 0.42, sternW: 0.86, bowRake: 2.8, sternRake: 1.9, bulwark: 0.9, deck: '#b88f5a', rail: '#7a1a14', lacquer: true, paint: strakes('#9a6a38', '#6e4824', { L, band: ['#8e2a1c', 2.4] }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		fit(p, h, { wood: '#6e4824', wales: [0.2, 1.1], masts: [4, 10.5], jars: 2, tiller: 4 });
		const ds = poop(p, h, 4.6, 6, -10, '#6e4824');
		// the stern pavilion: one storey, the finest on the sea. Red posts and green lintels under grey tile,
		// gilt chimi on its ridge, a veranda with a lotus-bud balustrade, lotus lanterns at the eaves
		pavilion(p, 4.6, 6, 2.6, 0, ds, -10, BAEKJE_HALL);
		if (FINE) {
			of('silk', () => {
				for (const sx of [1, -1])
					for (const sz of [1, -1]) {
						p.push(piece(rod(0.01, [sx * 3.1, ds + 3, -10 + sz * 3.8], [sx * 3.1, ds + 2.5, -10 + sz * 3.8], 3), GILT, { grad: 0 }));
						p.push(piece(lathe([[0.001, 0], [0.16, 0.06], [0.22, 0.2], [0.16, 0.36], [0.05, 0.42], [0.001, 0.42]], 10).translate(sx * 3.1, ds + 2.1, -10 + sz * 3.8), '#f3b8c4', { grad: 0.2 }));
					}
			});
			// gilt posts and a red rail all along the waist, lotus roundels down the vermilion band
			of('lacquer', () => railPosts(p, h, 0.3, 0.86, 0.85));
			for (let i = 0; i < 12; i++) {
				const u = 0.22 + (0.64 * (i + 0.5)) / 12;
				for (const sx of [1, -1]) lotus(p, sidePt(h, u, 0.32, sx), sx, 0.26);
			}
			// the phoenix on a carved stem post above the upswept bow
			const by = sheer(h, 1);
			const bz = L / 2 + h.bowRake * 0.85;
			of('lacquer', () => p.push(piece(rod(0.14, [0, by - 0.8, bz - 0.4], [0, by + 0.9, bz], 10), '#8e2a1c', { grad: 0.1 })));
			for (const t of [0.2, 0.55, 0.9]) {
				const ring = new THREE.TorusGeometry(0.16, 0.035, 6, 16);
				ring.rotateX(Math.PI / 2 - 0.23);
				ring.translate(0, by - 0.8 + 1.7 * t, bz - 0.4 + 0.4 * t);
				p.push(piece(ring, GILT, { grad: 0 }));
			}
			phoenix(p, 0, by + 0.9, bz, 1.6);
			// a gilt parasol over the envoys' dais forward of the pavilion
			const dd = deckAt(h, 0.36);
			of('lacquer', () => block(p, 3, 0.3, 2.6, 0, dd, -3.9, '#8e2a1c'));
			MOVING?.floors.push({ x0: -1.5, x1: 1.5, z0: -5.2, z1: -2.6, y: dd + 0.3 });
			parasol(p, 0, dd + 0.3, -3.9, 1.5, '#e2bd4e');
			hatch(p, 0, deckAt(h, 0.78), 7.6, 1.5, 1.6);
		}
		oars(p, h, FINE ? 9 : 0, 0.36, 0.8, 4.2);
		sail(p, { z: 4, foot: deckAt(h, 0.64) + 1.3, height: 13, width: 9.5, color: MAT.baekje, batten: MAT.batten, mat: true, battens: 15, peak: 1.1, deck: deckAt(h, 0.64) });
		sail(p, { z: 10.5, foot: deckAt(h, 0.87) + 1.1, height: 8, width: 5.6, color: MAT.baekje, batten: MAT.batten, mat: true, battens: 9, peak: 0.7, trim: 0.36, deck: deckAt(h, 0.87) });
		sail(p, { z: 13, foot: deckAt(h, 0.96) + 0.9, height: 5.2, width: 1.9, color: '#e2bd4e', battens: 4, fore: 0.1, trim: 0.1, billow: 0.1, deck: deckAt(h, 0.96) });
		pennant(p, 0, deckAt(h, 0.64) + 15, 4, 5, '#e2bd4e');
		pennant(p, 0, deckAt(h, 0.87) + 9.8, 10.5, 3.6, '#e2bd4e');
		banner(p, 1.3, sheer(h, 0), -15, 6.4, '#d9b13a');
		banner(p, -1.3, sheer(h, 0), -15, 6.4, '#d9b13a');
		crew(p, [
			['man', 'baekje', 2.4, deckAt(h, 0.6), 2.8, 1.57],
			['man', 'baekje', 1.8, deckAt(h, 0.74), 6.8, 1.2],
			['man', 'baekje', -1.6, deckAt(h, 0.84), 9.4, -1.6],
			['guard', 'baekje', 2.7, deckAt(h, 0.42), -2.2, 1.57],
			['guard', 'baekje', -2.7, deckAt(h, 0.42), -2.2, -1.57],
			['official', 'baekje', 0.5, deckAt(h, 0.36) + 0.3, -3.9, 0.2],
			['man', 'baekje', 0.4, deckAt(h, 0.95), 12.4, 0]
		]);
		return { parts: p, L, B, draft: 1.3, bob: 0.06, walk: { from: 0.44, to: 0.9, inset: 0.55, hands: 4, dress: 'baekje' } };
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
			strake: 0.5,
			lacquer: true,
			deck: '#c9a476',
			rail: '#b3262e',
			paint: strakes('#efe9de', '#d9d0c0', { L: 15, band: ['#b3262e', 0.9], strake: 0.5, bottom: '#3a2a22' })
		};
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		// a low hut of boards at the stern, its roof of bark shingle
		block(p, 2, 1.2, 2.2, 0, deckAt(h, 0.12), -5.3, '#8a5a3a');
		tiledRoof(p, 2.8, 3, 0.7, 0, deckAt(h, 0.12) + 1.2, -5.3, { tile: '#6a4a30', stuff: 'wood' });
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
		const h : HullSpec = { L: 10, B: 2.8, D: 1.15, draft: 0.7, sheerBow: 0.9, sheerStern: 0.8, deckRise: 0.5, bowW: 0.45, sternW: 0.72, bowRake: 1, sternRake: 0.7, bulwark: 0.55, strake: 0.36, deck: '#a8865a', rail: '#5a3c24', paint: strakes('#8a6238', '#5e4028', { L: 10, strake: 0.36 }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		sail(p, { z: 0.8, foot: deckAt(h, 0.56) + 0.7, height: 5, width: 3.6, color: MAT.tamla, batten: MAT.batten, mat: true, battens: 7, peak: 0.5, fore: 0.25, deck: deckAt(h, 0.56) });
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
		return { parts: p, L: 10, B: 2.8, draft: 0.7, bob: 0.11, walk: { from: 0.3, to: 0.8, inset: 0.4, hands: 1, dress: 'tamla' } };
	}
	if (kind === 'ayuta') {
		// An Indian sea-going ship of the first century (docs/brain/world/ships.md): double-ended, two masts under
		// tall oblong red sails, a vaulted cabin aft, the white parasol over the princess. The Blender model
		// (scripts/blender/ayuta-ship.py) is the ship seen close. This is the same ship from afar, and the deck
		// its crew stand on: the model's deck is this one's (D, bulwark and the two sheers), and the model keeps
		// the round the hands walk clear, so change the two together.
		const h: HullSpec = { L: 18, B: 4.4, D: 1.9, draft: 1, sheerBow: 1.5, sheerStern: 1.6, bowW: 0.2, sternW: 0.2, bowRake: 0.6, sternRake: 0.6, bulwark: 0.8, strake: 0.5, deck: '#8a5a3a', rail: '#d4a640', paint: strakes('#6b4426', '#4e3019', { L: 18, strake: 0.5, band: ['#a8261c', 1.3], bottom: '#b9b4a2' }) };
		hull(p, h);
		if (MOVING) MOVING.hull = h;
		fit(p, h, { wood: '#4a2c18', masts: [1.26, 5.22] });
		// her seat amidships: a low dais (0.27 m, as the model's), the white parasol of a royal person over it
		const dc = deckAt(h, 0.4);
		const cz = -1.9;
		of('lacquer', () => block(p, 2.4, 0.27, 2.2, 0, dc, -1.8, '#8a1d18'));
		of('silk', () => parasol(p, 0, dc + 0.27, cz - 0.7, 1.4, '#ece6d8'));
		crew(p, [['woman', 'gaya', 0, dc + 0.27, cz, 0, '#c0302a']]);
		// the cabin aft: red posts under a barrel vault with horseshoe gables
		const cy = deckAt(h, 0.157) + 0.06;
		of('lacquer', () => block(p, 2.2, 1.55, 2.8, 0, cy, -4.77, windows('#7a1a16', '#3a120e', cy, 1.55)));
		const vault = new THREE.CylinderGeometry(1.4, 1.4, 3.5, 14, 1, false, -Math.PI / 2, Math.PI);
		vault.rotateX(-Math.PI / 2);
		vault.scale(1, 0.8, 1);
		vault.translate(0, cy + 1.6, -4.77);
		p.push(piece(vault, '#8a6a34', { grad: 0.3 }));
		// the gilt makara at the stem, the scroll at the stern, the red flag (茜旗) under it
		p.push(piece(rod(0.14, [0, sheer(h, 1) - 0.4, 9.4], [0, sheer(h, 1) + 1.6, 10], 6), GILT, { grad: 0 }));
		p.push(piece(blob(0.24, 0.26, 0.5, 0, sheer(h, 1) + 1.8, 10.3, 8), GILT, { grad: 0 }));
		p.push(piece(rod(0.13, [0, sheer(h, 0) - 0.4, -9.4], [0, sheer(h, 0) + 1.4, -9.5], 6), GILT, { grad: 0 }));
		p.push(piece(blob(0.12, 0.42, 0.42, 0, sheer(h, 0) + 1.6, -9.2, 8), GILT, { grad: 0 }));
		banner(p, 0, sheer(h, 0.03), -8.2, 3.6, '#c01818');
		if (FINE) {
			// lotus medallions down the sheer strakes
			for (let i = 0; i < 9; i++) {
				const u = 0.24 + (0.52 * (i + 0.5)) / 9;
				for (const sx of [1, -1]) lotus(p, sidePt(h, u, 0.4, sx), sx, 0.17);
			}
		}
		// a hand at the main mast, a lookout in the bows, a helmsman at the steering oars
		hands(p, h, 'gaya', 'man', [0.62, 0.95]);
		hands(p, h, 'gaya', 'man', [0.1], 0.45);
		// two masts (the Satavahana ship coins), each a tall oblong sail on a yard, set square with the wind astern
		sail(p, { z: 1.26, foot: deckAt(h, 0.57) + 2.1, height: 6.9, width: 5.4, fore: 0.5, color: '#b01e1e', batten: '#5e3a20', battens: 1, billow: 0.5, trim: -1.4 });
		sail(p, { z: 5.22, foot: deckAt(h, 0.79) + 2.1, height: 5, width: 3.9, fore: 0.5, color: '#b01e1e', batten: '#5e3a20', battens: 1, billow: 0.4, trim: -1.4 });
		return { parts: p, L: 18, B: 4.4, draft: 1, bob: 0.08, walk: { from: 0.5, to: 0.84, inset: 0.6, hands: 2, dress: 'gaya' } };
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
	// teu: the Jeju log raft (테우), as the island still builds it. Nine logs of Korean fir side by side, thick
	// ends aft, drawn together and swept up at the bow; three yokes (멍에) pegged across; the raised fishing
	// bench (상자리) aft, where the net is worked; tholes (뇌좃) for the sculling oar; a mat sail on a short mast
	const logs = 9;
	const r = 0.14;
	const LOG = ['#7a5a38', '#8a6a44', '#6e5032'];
	for (let i = 0; i < logs; i++) {
		const x = (i - (logs - 1) / 2) * r * 2;
		// the logs taper from butt to top: the thick butts make the stern, the tops gather into the bow
		const rr = r * (0.92 + ((i * 7) % 3) * 0.05);
		p.push(piece(rod(rr, [x, 0.06, -2.5], [x * 0.92, 0.06, 1.2], 7), LOG[i % 3], { grad: 0.2 }));
		p.push(piece(rod(rr * 0.88, [x * 0.92, 0.06, 1.2], [x * 0.62, 0.62, 2.7], 7), LOG[i % 3], { grad: 0.2 }));
	}
	const W = logs * r;
	for (const z of [-2.1, -0.6, 0.9]) p.push(piece(rod(0.075, [-W - 0.12, 0.26, z], [W + 0.12, 0.26, z], 6), '#5a3c24', { grad: 0.1 }));
	if (FINE) {
		// the fishing bench: four legs and a slatted top a man's knee high, over the after logs
		const bz = -1.55;
		for (const sx of [1, -1]) for (const sz of [1, -1]) p.push(piece(rod(0.05, [sx * 0.6, 0.28, bz + sz * 0.42], [sx * 0.6, 0.86, bz + sz * 0.42], 5), '#6a4a2c', { grad: 0 }));
		for (let k = 0; k < 6; k++) {
			const slat = new THREE.BoxGeometry(1.4, 0.05, 0.14);
			slat.translate(0, 0.88, bz - 0.4 + k * 0.16);
			p.push(piece(slat, '#a0805a', { grad: 0 }));
		}
		// tholes at the stern for the long sculling oar, and the oar itself trailing
		for (const sx of [1, -1]) p.push(piece(rod(0.035, [sx * 0.3, 0.26, -2.35], [sx * 0.3, 0.6, -2.35], 4), '#5a3c24', { grad: 0 }));
		p.push(piece(rod(0.045, [0.25, 0.95, -1.3], [0.55, -0.25, -4.3], 5), '#7a5236', { grad: 0 }));
		p.push(piece(blob(0.04, 0.2, 0.5, 0.56, -0.3, -4.4, 6), '#7a5236', { grad: 0 }));
		// the divers' gourd floats (테왁) and a coil of net on the bench
		for (let i = 0; i < 3; i++) p.push(piece(blob(0.17, 0.15, 0.17, -0.9 + i * 0.12, 0.42, 0.2 + i * 0.36, 8), '#e2bc6a', { grad: 0 }));
		p.push(piece(blob(0.42, 0.14, 0.32, 0.1, 0.98, bz, 8), '#8a7a5a', { grad: 0.2 }));
	}
	sail(p, { z: 0.35, foot: 0.85, height: 3, width: 2, color: MAT.tamla, batten: MAT.batten, mat: true, battens: 5, peak: 0.2, fore: 0.4, billow: 0.12 });
	crew(p, [
		['man', 'tamla', 0.4, 0.9, -1.6, 0.4, '#e8dfcb'],
		['man', 'tamla', -0.4, 0.3, 0.6, -2.2, '#ddd0b4']
	]);
	return { parts: p, L: 5.2, B: 2.6, draft: 0.2, bob: 0.14 };
}

/* ------------------------------------------------------------------ one ship, on its own */

/**
 * The working parts of a ship shown alone, for whatever drives it (the hall's clock today, a game's
 * helm tomorrow). Set `rowing`, `furl` and `helm` and call `tick`; the parts ease to them. Everything
 * is in the ship's own axes: z fore and aft (the bow at +z), x to starboard, y 0 the waterline.
 */
export type ShipRig = {
	/** The ship's own frame: add what sails with it (a figure, a cargo) here. */
	body: THREE.Group;
	/** One pivot per oar, at its thole; starboard and port by turns from the stern. */
	oars: THREE.Object3D[];
	/** One per mast, from the first raised. */
	sails: { cloth: THREE.Mesh; spars: THREE.Mesh; set(furl: number): void }[];
	/** Turns about the rudder post. */
	rudder: THREE.Object3D | null;
	/** The hands who stand their posts, and those who walk the deck. */
	crew: THREE.Mesh[];
	walkers: THREE.Mesh[];
	/** 0 oars at rest, 1 pulling. */
	rowing: number;
	/** 0 every sail hoisted, 1 every sail down on its boom. */
	furl: number;
	/** The rudder's angle in radians, + to starboard. */
	helm: number;
	/** The height underfoot at a place on board: the main deck, or a storey's deck or a dais over it. */
	deckY(x: number, z: number): number;
	/** The main deck a figure can walk, as length fractions, and how far out from the middle line (a share of the half-beam). */
	walk: { from: number; to: number; inset: number } | null;
	length: number;
	beam: number;
	tick(t: number): void;
};

export type ShipState = { furl: { value: number } };

/**
 * One ship as a hall piece: the fleets' hull, built fine and in its real stuffs (timber, lacquer, tile,
 * gilt, silk, matting: a mesh each), with every working part a part of its own. Its keel sits at y 0,
 * or its waterline when `afloat`; its length lies along x. `u` drives the flags; the rest is the rig's
 * (`group.userData.rig`), which the model ticks itself whenever it is drawn.
 */
/** The ships baked in Blender (scripts/blender/manifest/vehicles.json), by kind. */
const SHIP_GLB: Partial<Record<BoatKind, string>> = {
	goguryeo: '/models/vehicles/goguryeo-ship.glb',
	baekje: '/models/vehicles/baekje-ship.glb',
	silla: '/models/vehicles/silla-ship.glb',
	tang: '/models/vehicles/tang-ship.glb',
	tangTower: '/models/vehicles/tang-tower.glb',
	ayuta: '/models/vehicles/ayuta-ship.glb',
	yamato: '/models/vehicles/yamato-ship.glb'
};

export function boatModel(kind: BoatKind, dress: Dress, u: RigUniforms, o: { row?: boolean; afloat?: boolean; state?: ShipState } = {}): THREE.Group {
	FINE = true;
	const moving: Moving = { oars: [], sails: [], crew: [], rudder: null, hull: null, floors: [] };
	MOVING = moving;
	let def: BoatDef;
	try {
		def = buildBoat(kind, dress);
	} finally {
		FINE = false;
		MOVING = null;
	}
	const g = new THREE.Group();
	g.name = `ship-${kind}`;
	const body = new THREE.Group();
	body.name = 'ship-body';
	// the fleets sail along z; a hall's rows run along x
	body.rotation.y = Math.PI / 2;
	g.add(body);

	// the hull and all that is fast to it: one mesh per stuff
	const byStuff = new Map<ShipStuff, Parts>();
	for (const part of def.parts) {
		const stuff = (part.userData.stuff as ShipStuff | undefined) ?? 'wood';
		const list = byStuff.get(stuff);
		if (list) list.push(part);
		else byStuff.set(stuff, [part]);
	}
	const mats = new Map<ShipStuff, THREE.MeshStandardMaterial>();
	const mat = (stuff: ShipStuff) => {
		let m = mats.get(stuff);
		if (!m) mats.set(stuff, (m = shipMaterial(u, stuff)));
		return m;
	};
	const mesh = (geo: THREE.BufferGeometry, stuff: ShipStuff, name: string) => {
		const m = new THREE.Mesh(geo, mat(stuff));
		m.name = name;
		m.castShadow = true;
		m.receiveShadow = true;
		return m;
	};
	let minY = 0;
	let first: THREE.Mesh | null = null;
	for (const [stuff, parts] of byStuff) {
		const m = mesh(merge(parts), stuff, `hull-${stuff}`);
		m.geometry.computeBoundingBox();
		minY = Math.min(minY, (m.geometry.boundingBox as THREE.Box3).min.y);
		body.add(m);
		first ??= m;
	}

	// the oars, each on a pivot at its thole
	const oars: THREE.Object3D[] = [];
	const sides: number[] = [];
	for (const oar of moving.oars) {
		const pivot = new THREE.Object3D();
		pivot.name = `oar-${oars.length}`;
		pivot.position.set(...oar.pivot);
		pivot.rotation.order = 'YZX';
		pivot.add(mesh(oar.geo, 'wood', 'oar'));
		body.add(pivot);
		oars.push(pivot);
		sides.push(oar.side);
	}

	// the sails: cloth and spars, each lowering between its two shapes
	const sails = moving.sails.map((sp, i) => {
		const cloth = mesh(sp.cloth, 'cloth', `sail-${i}`);
		const spars = mesh(sp.spars, 'wood', `sail-${i}-spars`);
		body.add(cloth, spars);
		const tracks = [sp.cloth, sp.spars].map((geo) => ({ geo, up: (geo.getAttribute('position').array as Float32Array).slice(), down: geo.getAttribute('aDown').array as Float32Array }));
		return {
			cloth,
			spars,
			set(furl: number) {
				const f = Math.min(1, Math.max(0, furl));
				// the yard comes down evenly; the cloth folds late, as the battens meet
				for (const { geo, up, down } of tracks) {
					const pos = geo.getAttribute('position') as THREE.BufferAttribute;
					const arr = pos.array as Float32Array;
					for (let k = 0; k < arr.length; k++) arr[k] = up[k] + (down[k] - up[k]) * f;
					pos.needsUpdate = true;
					geo.computeBoundingSphere();
				}
				sp.cloth.computeVertexNormals();
			}
		};
	});

	// the rudder on its post
	let rudder: THREE.Object3D | null = null;
	if (moving.rudder) {
		const post = new THREE.Object3D();
		post.position.set(...moving.rudder.pivot);
		post.rotation.x = moving.rudder.rake;
		rudder = new THREE.Object3D();
		rudder.name = 'rudder';
		rudder.add(mesh(moving.rudder.geo, 'wood', 'rudder-blade'));
		post.add(rudder);
		body.add(post);
	}

	// the crew: living figures, each their own; some stand their posts, some walk the deck
	const folkMat = rigMaterial(u, 'ship-crew', { figure: true });
	const hullSpec = moving.hull;
	const deckY = (x: number, z: number): number => {
		let y = hullSpec ? deckAt(hullSpec, Math.min(1, Math.max(0, (z + hullSpec.L / 2) / hullSpec.L))) : 0;
		for (const f of moving.floors) if (x >= f.x0 && x <= f.x1 && z >= f.z0 && z <= f.z1 && f.y > y) y = f.y;
		return y;
	};
	const figure = (role: Role, who: Dress, cloth: string | undefined, gait: number, cadence: number, seed: number) => {
		const geo = figureGeometry(role, who, { variant: seed });
		const n = geo.getAttribute('position').count;
		const folk = new Float32Array(n * 4);
		const tint = new Float32Array(n * 3);
		const c = col(cloth ?? commonCloth(who));
		for (let i = 0; i < n; i++) {
			folk.set([seed * 1.7, gait, cadence, (seed * 0.37) % 1], i * 4);
			tint.set([c.r, c.g, c.b], i * 3);
		}
		geo.setAttribute('aFolk', new THREE.BufferAttribute(folk, 4));
		geo.setAttribute('aCloth', new THREE.BufferAttribute(tint, 3));
		const m = new THREE.Mesh(geo, folkMat);
		m.castShadow = true;
		body.add(m);
		return m;
	};
	const crew = moving.crew.map((c, i) => {
		const m = figure(c.role, c.dress, c.cloth, 0, 0, i + 1);
		m.name = `crew-${i}`;
		m.position.set(c.x, c.y, c.z);
		m.rotation.y = c.yaw;
		return m;
	});
	const SPEED = 0.75;
	const walk = def.walk && hullSpec ? def.walk : null;
	const walkers: THREE.Mesh[] = [];
	// the round a hand walks: up the starboard side, across the bow, down the port side, across the stern
	const lap = (() => {
		if (!walk || !hullSpec) return null;
		const h = hullSpec;
		const run = (walk.to - walk.from) * h.L;
		const half = (uu: number) => (h.B / 2) * width(h, uu) * walk.inset;
		const fore = half(walk.to) * 2;
		const aft = half(walk.from) * 2;
		const total = run * 2 + fore + aft;
		return {
			total,
			at(s: number, out: THREE.Vector3): number {
				let d = ((s % total) + total) % total;
				if (d < run) {
					const uu = walk.from + (d / run) * (walk.to - walk.from);
					out.set(half(uu), 0, -h.L / 2 + h.L * uu);
					return 0;
				}
				d -= run;
				if (d < fore) {
					out.set(half(walk.to) - d, 0, -h.L / 2 + h.L * walk.to);
					return -Math.PI / 2;
				}
				d -= fore;
				if (d < run) {
					const uu = walk.to - (d / run) * (walk.to - walk.from);
					out.set(-half(uu), 0, -h.L / 2 + h.L * uu);
					return Math.PI;
				}
				d -= run;
				out.set(-half(walk.from) + d, 0, -h.L / 2 + h.L * walk.from);
				return Math.PI / 2;
			}
		};
	})();
	if (walk && lap) for (let i = 0; i < walk.hands; i++) walkers.push(figure(walk.role ?? 'man', walk.dress, undefined, 1, (Math.PI * 2 * SPEED) / 1.25, 40 + i));

	// set down on its bottom; afloat, its waterline (the hull's own y 0) is the group's origin
	body.position.y = o.afloat ? 0 : -minY;

	const spot = new THREE.Vector3();
	let last = -1;
	let rowNow = o.row ? 1 : 0;
	let furlNow = o.state?.furl.value ?? 0;
	let furlSet = -1;
	const rig: ShipRig = {
		body,
		oars,
		sails,
		rudder,
		crew,
		walkers,
		rowing: o.row ? 1 : 0,
		furl: furlNow,
		helm: 0,
		deckY,
		walk: walk ? { from: walk.from, to: walk.to, inset: walk.inset } : null,
		length: def.L,
		beam: def.B,
		tick(t) {
			if (t === last) return;
			const dt = last < 0 ? 0 : Math.min(0.1, Math.max(0, t - last));
			last = t;
			if (o.state) rig.furl = o.state.furl.value;
			rowNow += (rig.rowing - rowNow) * Math.min(1, dt * 1.5);
			const step = Math.sign(rig.furl - furlNow) * Math.min(Math.abs(rig.furl - furlNow), dt * 0.3);
			furlNow += step;
			if (Math.abs(furlNow - furlSet) > 0.002) {
				furlSet = furlNow;
				for (const s of sails) s.set(furlNow);
			}
			// the stroke: the blade swings aft in the water, lifts, and comes forward in the air
			const ph = t * 1.7;
			for (let i = 0; i < oars.length; i++) {
				const s = sides[i];
				oars[i].rotation.y = s * Math.sin(ph) * 0.36 * rowNow;
				oars[i].rotation.z = s * (0.2 * (1 - rowNow) + Math.max(0, Math.cos(ph)) * 0.13 * rowNow);
			}
			if (rudder) rudder.rotation.y = rig.helm + Math.sin(t * 0.5) * 0.06;
			if (lap)
				for (let i = 0; i < walkers.length; i++) {
					const yaw = lap.at(t * SPEED + (i / walkers.length) * lap.total, spot);
					walkers[i].position.set(spot.x, deckY(spot.x, spot.z), spot.z);
					walkers[i].rotation.y = yaw;
				}
		}
	};
	rig.tick(0);
	for (const s of sails) s.set(furlNow);
	furlSet = furlNow;
	// the model keeps its own time: whenever it is drawn, its parts move to the rig's clock
	if (first) first.onBeforeRender = () => rig.tick(u.time.value);
	// the Blender hull, where one is baked: hull, deck, rig and fittings in the code body's own frame; the
	// code's crew and oars stay, and the rig's clock moves to the model once the code hull is hidden
	const glb = SHIP_GLB[kind];
	if (glb)
		swapGlb(g, glb, {
			into: body,
			replaces: (m) => /^(hull-|sail-|rudder-blade)/.test(m.name),
			done: (model) => {
				let tick: THREE.Mesh | null = null;
				model.traverse((m) => (tick ??= (m as THREE.Mesh).isMesh ? (m as THREE.Mesh) : null));
				if (tick) (tick as THREE.Mesh).onBeforeRender = () => rig.tick(u.time.value);
			}
		});
	g.userData.draft = def.draft;
	g.userData.rig = rig;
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

/** Who sails a map ship: the kingdoms and courts of the sea roads (`ROUTE_TRAFFIC`'s crews). */
export type MapShipKind = 'baekje' | 'silla' | 'goguryeo' | 'yamato' | 'tang';

/**
 * A ship for the 3D map's sea roads: the hall's own hull, houses and battened sails for that kingdom,
 * simplified (no crew, oars, rigging lines or small fittings). Bow to +x, waterline at y 0, in metres.
 * `body` keeps the hall's colours; `sails` is the cloth alone in white, for the sender's colour per
 * instance. `L` is the ship's length.
 */
export function mapShipGeometry(kind: MapShipKind): { body: THREE.BufferGeometry; sails: THREE.BufferGeometry; L: number } {
	MAP = true;
	let def: BoatDef;
	try {
		def = buildBoat(kind, kind === 'tang' ? 'tang' : kind);
	} finally {
		MAP = false;
	}
	const small = def.L * 0.03;
	const body: Parts = [];
	const sails: Parts = [];
	for (const part of def.parts) {
		part.computeBoundingBox();
		const bb = part.boundingBox as THREE.Box3;
		const big = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
		if (big < small) {
			part.dispose();
			continue;
		}
		for (const name of Object.keys(part.attributes)) if (name !== 'position' && name !== 'normal' && name !== 'color') part.deleteAttribute(name);
		if (part.userData.sail) {
			// the cloth in white, keeping its light-to-shade fall, so the per-ship colour reads true
			const c = part.getAttribute('color') as THREE.BufferAttribute;
			let top = 0;
			for (let i = 0; i < c.count; i++) top = Math.max(top, c.getX(i), c.getY(i), c.getZ(i));
			for (let i = 0; i < c.count; i++) {
				const v = Math.max(c.getX(i), c.getY(i), c.getZ(i)) / (top || 1);
				c.setXYZ(i, v, v, v);
			}
			sails.push(part);
		} else body.push(part);
	}
	const out = (parts: Parts) => {
		const g = merge(parts);
		// the fleets sail along z; the map's ships along x
		g.rotateY(Math.PI / 2);
		return g;
	};
	return { body: out(body), sails: out(sails), L: def.L };
}
