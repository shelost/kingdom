import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { cloth, plateMetal, trimMetal, type PlateLook } from './attireCloth';
import { plate, rod, sheet, stamp, turned, Forge, type Spot } from './helmKit';
import type { ArmPath, R2 } from './attireShape';

/**
 * The armourer's bench for the hall of people: a coat of lamellae in which every plate is its own
 * piece of metal lapped over its neighbour, the standing neck guard (경갑), the shoulder guard and
 * the splinted guards of forearm and shin. The helmets are built the same way in `relicHelms.ts`,
 * with the same kit.
 */

/** A place on what the armour lies on: `a` across it, `v` along it, `d` metres off it. */
export type Surf = (a: number, v: number, d: number) => THREE.Vector3;

/** Round the trunk or a leg: `a` in radians from the front toward the left hand, `v` a height. */
export function onRing(R: (y: number) => R2): Surf {
	const seen = new Map<number, R2>();
	return (a, y, d) => {
		let r = seen.get(y);
		if (!r) {
			if (seen.size > 256) seen.clear();
			seen.set(y, (r = R(y)));
		}
		return new THREE.Vector3((r.cx ?? 0) + (r.rx + d) * Math.sin(a), y, (r.cz ?? 0) + (r.rz + d) * Math.cos(a));
	};
}

/**
 * Round an arm: `a` in radians from the arm's outer side, forward positive; `v` the way along the arm
 * (0 the shoulder, 1 the wrist). `s` is +1 for the left arm.
 */
export function onArm(path: ArmPath, s: number, r: (t: number) => number): Surf {
	const seen = new Map<number, { c: THREE.Vector3; L: THREE.Vector3; B: THREE.Vector3; r: number }>();
	const X = new THREE.Vector3(s, 0, 0);
	const UP = new THREE.Vector3(0, 1, 0);
	return (a, t, d) => {
		let f = seen.get(t);
		if (!f) {
			if (seen.size > 256) seen.clear();
			const T = path.tan(t);
			// the outer side is away from the body; for an arm held straight out sideways it is the upper side
			const ref = Math.abs(T.dot(X)) > 0.92 ? UP : X;
			const L = ref.clone().addScaledVector(T, -T.dot(ref)).normalize();
			const B = new THREE.Vector3().crossVectors(T, L).multiplyScalar(s).normalize();
			seen.set(t, (f = { c: path.at(t), L, B, r: r(t) }));
		}
		const rr = f.r + d;
		return f.c
			.clone()
			.addScaledVector(f.L, Math.cos(a) * rr)
			.addScaledVector(f.B, Math.sin(a) * rr);
	};
}

/** Where to cut a span of a surface so the pieces are all one width: `count + 1` places from `a0` to `a1`. */
function evenly(S: Surf, v: number, a0: number, a1: number, count: number): number[] {
	const N = 72;
	const len = [0];
	let prev = S(a0, v, 0);
	for (let i = 1; i <= N; i++) {
		const p = S(a0 + ((a1 - a0) * i) / N, v, 0);
		len.push(len[i - 1] + p.distanceTo(prev));
		prev = p;
	}
	const out = [a0];
	let k = 1;
	for (let i = 1; i < count; i++) {
		const want = (len[N] * i) / count;
		while (k < N && len[k] < want) k++;
		const f = (want - len[k - 1]) / Math.max(1e-9, len[k] - len[k - 1]);
		out.push(a0 + ((a1 - a0) * (k - 1 + f)) / N);
	}
	out.push(a1);
	return out;
}

function lengthOf(S: Surf, v: number, a0: number, a1: number): number {
	let l = 0;
	let prev = S(a0, v, 0);
	for (let i = 1; i <= 48; i++) {
		const p = S(a0 + ((a1 - a0) * i) / 48, v, 0);
		l += p.distanceTo(prev);
		prev = p;
	}
	return l;
}

type RowOpts = {
	/** How far a plate's middle stands above its edges: every plate is bowed a little across. */
	bow?: number;
	/** How far one edge stands over the neighbour it laps. */
	lap?: number;
	/** How much wider a plate is than its place in the row: what lies under its neighbour. */
	over?: number;
	/** The plate's thickness, shown round its head. */
	th?: number;
	/** A long plate's own curve from head (0) to foot (1), in metres off the line between them. */
	curve?: (k: number) => number;
};

const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _n = new THREE.Vector3();

/**
 * Lamellae by the hundred, written straight into one buffer (a coat has too many to make a geometry
 * apiece). A plate is round at the head and square at the foot (上圓下方), bowed across, and has an
 * edge: the head and its shoulders are walled, so a row seen side-on is a row of plates, not a line.
 * UVs give each plate the whole tile, head at the top.
 */
export class Mail {
	private pos: number[] = [];
	private nor: number[] = [];
	private uv: number[] = [];
	private idx: number[] = [];
	count = 0;

	/** One row. `cuts` are the plates' places across; `v0` is the head's line and `v1` the foot's; `d0` and `d1` how far each stands off the surface. */
	row(S: Surf, cuts: number[], v0: number, v1: number, d0: number, d1: number, o: RowOpts = {}): void {
		const bow = o.bow ?? 0.0014;
		const lap = o.lap ?? 0.0011;
		const over = 1 + (o.over ?? 0.2);
		const th = o.th ?? 0.0017;
		const lv = o.curve ? [0, 0.07, 0.2, 0.47, 0.74, 1] : [0, 0.08, 0.22, 1];
		const wd = [0.5, 0.85, 1, 1, 1, 1];
		const nL = lv.length;
		// which way round the surface runs: seen from outside, is `a` to the right?
		const am = (cuts[0] + cuts[cuts.length - 1]) / 2;
		const vm = (v0 + v1) / 2;
		const P0 = S(am, vm, 0);
		const out = S(am, vm, 0.01).sub(P0);
		const R = S(am + (cuts[1] - cuts[0]) * 0.2, vm, 0).sub(P0);
		const U = S(am, v0, 0).sub(S(am, v1, 0));
		const hand = _n.crossVectors(R, U).dot(out) >= 0 ? 1 : -1;
		const P: THREE.Vector3[] = [];
		const Nf: THREE.Vector3[] = [];
		for (let i = 0; i < cuts.length - 1; i++) {
			const ac = (cuts[i] + cuts[i + 1]) / 2;
			const half = ((cuts[i + 1] - cuts[i]) / 2) * over;
			P.length = 0;
			Nf.length = 0;
			for (let j = 0; j < nL; j++)
				for (let c = -1; c <= 1; c++) {
					const k = lv[j];
					P.push(S(ac + c * half * wd[j], v0 + (v1 - v0) * k, d0 + (d1 - d0) * k + (o.curve ? o.curve(k) : 0) + bow * (1 - c * c) + lap * c * hand));
				}
			const base = this.pos.length / 3;
			for (let j = 0; j < nL; j++)
				for (let c = 0; c < 3; c++) {
					const q = j * 3 + c;
					_a.subVectors(P[j * 3 + Math.min(2, c + 1)], P[j * 3 + Math.max(0, c - 1)]);
					_b.subVectors(P[Math.min(nL - 1, j + 1) * 3 + c], P[Math.max(0, j - 1) * 3 + c]);
					const n = new THREE.Vector3().crossVectors(_b, _a).multiplyScalar(hand);
					if (n.lengthSq() < 1e-16) n.copy(out);
					n.normalize();
					Nf.push(n);
					this.pos.push(P[q].x, P[q].y, P[q].z);
					this.nor.push(n.x, n.y, n.z);
					this.uv.push(c / 2, 1 - lv[j]);
				}
			for (let j = 0; j < nL - 1; j++)
				for (let c = 0; c < 2; c++) {
					const tl = base + j * 3 + c;
					const bl = tl + 3;
					if (hand > 0) this.idx.push(tl, bl, bl + 1, tl, bl + 1, tl + 1);
					else this.idx.push(tl, bl + 1, bl, tl, tl + 1, bl + 1);
				}
			// the edge: up one shoulder, over the head and down the other
			const ring = [6, 3, 0, 1, 2, 5, 8];
			const wb = this.pos.length / 3;
			for (let k = 0; k < ring.length; k++) {
				const p = P[ring[k]];
				const nf = Nf[ring[k]];
				_a.subVectors(P[ring[Math.min(ring.length - 1, k + 1)]], P[ring[Math.max(0, k - 1)]]);
				_n.crossVectors(_a, nf).multiplyScalar(-hand).normalize();
				const u = (ring[k] % 3) / 2;
				const v = 1 - lv[Math.floor(ring[k] / 3)];
				this.pos.push(p.x, p.y, p.z, p.x - nf.x * th, p.y - nf.y * th, p.z - nf.z * th);
				this.nor.push(_n.x, _n.y, _n.z, _n.x, _n.y, _n.z);
				this.uv.push(u, v, u, v);
			}
			for (let k = 0; k < ring.length - 1; k++) {
				const f0 = wb + k * 2;
				const b0 = f0 + 1;
				const f1 = f0 + 2;
				const b1 = f0 + 3;
				if (hand > 0) this.idx.push(f0, f1, b0, f1, b1, b0);
				else this.idx.push(f0, b0, f1, f1, b0, b1);
			}
			this.count++;
		}
	}

	/** A row cut into plates about `pitch` wide (or into `count` of them), all one width. */
	rowOn(S: Surf, a0: number, a1: number, v0: number, v1: number, d0: number, d1: number, pitch: number, o: RowOpts & { count?: number } = {}): void {
		const vm = (v0 + v1) / 2;
		const count = o.count ?? Math.max(3, Math.round(lengthOf(S, vm, a0, a1) / pitch));
		this.row(S, evenly(S, vm, a0, a1, count), v0, v1, d0, d1, o);
	}

	/**
	 * Rows from `vTop` to `vBot`, each hanging outside the foot of the row above so the round heads are
	 * what shows. Every row has the same number of plates, so they stand in columns as laced plates do.
	 */
	rows(S: Surf, a0: number, a1: number, vTop: number, vBot: number, rowH: number, pitch: number, o: RowOpts & { head?: number; foot?: number } = {}): void {
		const span = vBot - vTop;
		const n = Math.max(1, Math.round((Math.abs(span) - rowH * 0.2) / (rowH * 0.8)));
		const h = span / (n * 0.8 + 0.2);
		const count = Math.max(3, Math.round(lengthOf(S, vTop + span / 2, a0, a1) / pitch));
		for (let i = 0; i < n; i++) {
			const v = vTop + i * h * 0.8;
			this.rowOn(S, a0, a1, v, v + h, o.head ?? 0.008, o.foot ?? -0.001, pitch, { ...o, count });
		}
	}

	mesh(mat: THREE.Material): THREE.Mesh | null {
		if (!this.idx.length) return null;
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
		g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
		g.setIndex(this.idx);
		const mesh = new THREE.Mesh(g, mat);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		return mesh;
	}
}

/** UV repeats to a metre on forged plate. */
const UVK = 3.2;
const TAU = Math.PI * 2;

/** Which way a piece of plate faces at a place on a surface. */
const outOf = (S: Surf, a: number, v: number): THREE.Vector3 => S(a, v, 0.01).sub(S(a, v, 0)).normalize();

/**
 * Splints (굉갑, 경갑): long strips side by side round a forearm or a shin, each bowed across and
 * lapped on the next, laced round in three places and bound in cloth at both ends.
 */
export function splintGuard(F: Forge, m: RelicMats, S: Surf, n: number, v0: number, v1: number, look: PlateLook, cord: string, o: { d?: number; a0?: number; a1?: number } = {}): void {
	const metal = plateMetal(m, look);
	const lace = cloth(m, cord, { rough: 0.7 });
	const edge = cloth(m, cord);
	const d = o.d ?? 0;
	const a0 = o.a0 ?? 0;
	const a1 = o.a1 ?? TAU;
	const closed = a1 - a0 > TAU - 0.01;
	const cuts = evenly(S, (v0 + v1) / 2, a0, a1, n);
	const len = Math.abs(S(a0, v0, 0).distanceTo(S(a0, v1, 0)));
	for (let i = 0; i < n; i++) {
		const w = cuts[i + 1] - cuts[i];
		const fn = (u: number, v: number) => S(cuts[i] + w * (-0.09 + 1.18 * u), v0 + (v1 - v0) * v, d + 0.0005 + 0.002 * (1 - Math.pow(2 * u - 1, 2)) + (u - 0.5) * 0.002);
		const face = outOf(S, cuts[i] + w / 2, (v0 + v1) / 2);
		F.add(metal, plate(fn, 2, 6, 0.0018, { facing: face, uv: [0.03 * UVK, len * UVK] }));
	}
	const ring = (v: number, lift: number): THREE.Vector3[] => Array.from({ length: closed ? 28 : 29 }, (_, i) => S(a0 + ((a1 - a0) * i) / 28, v0 + (v1 - v0) * v, d + lift));
	for (const v of [0.14, 0.5, 0.86]) F.add(lace, rod(ring(v, 0.0046), 0.0017, { radial: 4, closed }));
	for (const v of [0, 1]) {
		const k = v ? 1 : -1;
		const fn = (u: number, w: number) => S(a0 + (a1 - a0) * u, v0 + (v1 - v0) * (v + k * (0.01 - w * 0.045)), d + 0.0066);
		F.add(edge, plate(fn, 28, 1, 0.004, { closeU: closed, facing: outOf(S, (a0 + a1) / 2, v0 + (v1 - v0) * v) }));
	}
}

export type NeckGuard = {
	/** Where it stands on the shoulders, and the middle of the neck there, front to back. */
	foot: number;
	cz: number;
	/** The chin's height: the rim comes down to it at the throat. */
	chin: number;
	/** Rising behind the head to the top of the ear; under a helmet with its own nape guard it stops at the jaw. */
	tall: boolean;
	look: PlateLook;
	cord: string;
};

/**
 * 경갑, the neck guard: long upright plates riveted edge over edge into a trumpet that stands on the
 * shoulders, opens outward as it rises, is highest behind the head and is open at the throat, where
 * it ties. The excavated ones (Bokcheon-dong, Okjeon, Jjoksaem) are this shape; the Goguryeo murals
 * show it worn. Lined in cloth, with a padded roll at the foot where it rests on the shoulders.
 */
export function neckGuard(m: RelicMats, o: NeckGuard): THREE.Group {
	const F = new Forge();
	const metal = plateMetal(m, o.look);
	const trim = trimMetal(m, o.look);
	const lining = cloth(m, o.cord);
	const back = o.chin + (o.tall ? 0.128 : 0.04);
	const front = o.chin + (o.tall ? 0.012 : 0.008);
	const r0 = 0.089;
	const r1 = o.tall ? 0.164 : 0.124;
	/** Half the opening at the throat, at a height: it widens to the rim. */
	const open = (v: number) => (o.tall ? 0.3 + 0.24 * v : 0.3 + 0.18 * v);
	/** `q` runs round from one edge of the opening (0) by the back of the neck (0.5) to the other (1). */
	const C = (q: number, v: number, d: number): THREE.Vector3 => {
		const a = open(v) + q * (TAU - 2 * open(v));
		const s = 1 - Math.abs(2 * q - 1);
		const top = front + (back - front) * Math.sin(Math.min(1, s * 2.1) * Math.PI * 0.5);
		const y = o.foot + v * (top - o.foot);
		const h = (y - o.foot) / (back - o.foot);
		const r = r0 + (r1 - r0) * (0.26 * h + 0.74 * h * h);
		return new THREE.Vector3(Math.sin(a) * (r + d), y, o.cz + Math.cos(a) * (r * 0.97 + d));
	};
	const facing = (p: THREE.Vector3) => new THREE.Vector3(p.x, 0.02, p.z - o.cz);
	const n = o.tall ? 23 : 19;
	const rivets: Spot[] = [];
	for (let i = 0; i < n; i++) {
		// every other plate lies over its neighbours' edges and is riveted down through them
		const upper = i % 2 === 1;
		const q0 = i / n;
		const w = 1 / n;
		const ov = upper ? 0.2 : 0.06;
		const fn = (u: number, v: number) => C(THREE.MathUtils.clamp(q0 + w * (-ov + (1 + 2 * ov) * u), 0, 1), v, (upper ? 0.0023 : 0) + 0.0013 * (1 - Math.pow(2 * u - 1, 2)));
		F.add(metal, plate(fn, 2, 8, 0.002, { facing, uv: [0.03 * UVK, 0.16 * UVK] }));
		if (upper)
			for (const u of [0.12, 0.88])
				for (const v of [0.1, 0.5, 0.9]) {
					const p = fn(u, v);
					const nn = _n.subVectors(fn(u, v), C(THREE.MathUtils.clamp(q0 + w * (-ov + (1 + 2 * ov) * u), 0, 1), v, -0.01)).normalize();
					rivets.push({ p, n: nn.clone() });
				}
	}
	F.add(trim, stamp('dome', rivets, [0.0026, 0.0017, 0.0026]));
	// the rolled rim: up one edge of the opening, round the top and down the other
	const rim: THREE.Vector3[] = [];
	for (let i = 0; i <= 8; i++) rim.push(C(0, i / 8, 0.0012));
	for (let i = 1; i < 72; i++) rim.push(C(i / 72, 1, 0.0012));
	for (let i = 8; i >= 0; i--) rim.push(C(1, i / 8, 0.0012));
	F.add(trim, rod(rim, 0.0031, { radial: 6 }));
	// the lining, and the padded roll it turns over at the foot
	F.add(lining, sheet((u, v) => C(u, v, -0.0062), 92, 8, { facing: (p) => new THREE.Vector3(-p.x, 0.02, -(p.z - o.cz)) }));
	F.add(
		lining,
		rod(
			Array.from({ length: 49 }, (_, i) => C(i / 48, 0, 0.003).setY(o.foot - 0.002)),
			0.0085,
			{ radial: 8, flat: 0.8 }
		)
	);
	// it ties across the throat
	const tie = cloth(m, o.cord, { rough: 0.7 });
	for (const v of o.tall ? [0.1, 0.34] : [0.2]) {
		const l = C(0, v, 0.004);
		const r = C(1, v, 0.004);
		const mid = l.clone().lerp(r, 0.5);
		mid.z += 0.012;
		mid.y -= 0.004;
		F.add(tie, rod([l, l.clone().lerp(mid, 0.5).setZ(l.z + 0.009), mid, r.clone().lerp(mid, 0.5).setZ(r.z + 0.009), r], 0.0021, { radial: 5 }));
		F.add(tie, stamp('ball', [{ p: mid, n: new THREE.Vector3(0, 0, 1) }], [0.0052, 0.004, 0.0046]));
	}
	return F.build('neck-guard');
}

export type ShoulderGuard = {
	look: PlateLook;
	cord: string;
	/** The arm's own half-thickness along it. */
	arm: (t: number) => number;
	/** How far down the arm the rows come (0 the shoulder, 1 the wrist). */
	to?: number;
	/** Stood further off the arm, as Tang's are. */
	broad?: number;
	/** An officer's: a boss on the cop. */
	boss?: boolean;
	/** How far off the arm the guard stands. */
	ease?: number;
	/** How high the robe lies over the point of the shoulder: the cop stands clear of it. */
	over?: number;
};

/**
 * The shoulder guard (견갑·상박갑): a cupped plate over the point of the shoulder with a rolled rim, and
 * rows of lamellae hung from it to above the elbow. It is open on the side against the body.
 */
export function shoulderGuard(m: RelicMats, M: Mail, path: ArmPath, s: number, o: ShoulderGuard): THREE.Group {
	const F = new Forge();
	const metal = plateMetal(m, o.look);
	const trim = trimMetal(m, o.look);
	const edge = cloth(m, o.cord);
	const ease = o.ease ?? 0.016;
	const to = o.to ?? 0.44;
	const r0 = Math.max(0.074, o.arm(0.02) + ease, o.arm(0.14) + ease) + (o.broad ?? 0);
	const ARC = 2.2;
	const S0 = onArm(path, s, () => 1);
	const up = path.tan(0).multiplyScalar(-1);
	const L = S0(0, 0, 0).sub(path.at(0)).normalize();
	const B = S0(Math.PI / 2, 0, 0).sub(path.at(0)).normalize();
	const rivets: Spot[] = [];

	/* ---- the cop: a low cap over the point of the shoulder, leaning in to the neck, closed over the top and open below on the side against the body */
	const tCop = 0.05;
	const c0 = path.at(tCop).addScaledVector(L, -0.008);
	const axis = up.clone().addScaledVector(L, -0.22).normalize();
	const Rc = r0 + 0.012;
	const Hc = Math.max(0.05, o.arm(0) + 0.008, ((o.over ?? 0) + 0.02 - c0.y) / Math.max(0.5, axis.y));
	const dome = (u: number, v: number): THREE.Vector3 => {
		const reach = Math.PI + (ARC + 0.05 - Math.PI) * Math.min(1, v * 1.6);
		const ph = -reach + 2 * reach * u;
		const th = 0.03 + v * (Math.PI / 2 - 0.03);
		// flatter than a ball on top, and let down a little at the rim
		// toward the neck it does not come down again: it lies on the shoulder as a tongue, under the strap that holds it
		const w = THREE.MathUtils.smoothstep(-Math.cos(ph), 0.5, 1);
		const rr = Math.pow(Math.sin(th), 0.5) * Rc * (1 - 0.3 * w);
		const fall = Math.cos(th) * Hc - Math.max(0, v - 0.8) * 0.06;
		return c0
			.clone()
			.addScaledVector(axis, fall + (Hc * (1 + 0.1 * v) - fall) * w)
			.addScaledVector(L, Math.cos(ph) * rr)
			.addScaledVector(B, Math.sin(ph) * rr);
	};
	const away = (p: THREE.Vector3) => p.clone().sub(c0).addScaledVector(axis, 0.02);
	F.add(metal, plate(dome, 26, 9, 0.0022, { facing: away, uv: [0.4 * UVK, 0.12 * UVK] }));
	F.add(trim, rod(Array.from({ length: 45 }, (_, i) => dome(i / 44, 1).add(away(dome(i / 44, 1)).normalize().multiplyScalar(0.001))), 0.0027, { radial: 6 }));
	for (let i = 0; i < 9; i++) {
		const p = dome(0.06 + (0.88 * i) / 8, 0.84);
		rivets.push({ p, n: away(p).normalize() });
	}
	if (o.boss) {
		const at = dome(0.5, 0.56);
		F.add(
			trim,
			turned(
				[
					[0.027, 0],
					[0.027, 0.0026],
					[0.0235, 0.004],
					[0.021, 0.004],
					[0.018, 0.0066],
					[0.011, 0.0108],
					[0.005, 0.0128],
					[0.0003, 0.0132]
				],
				{ at, axis: away(at).normalize(), seg: 24 }
			)
		);
	}

	/* ---- an officer's has two broad lames under the cop, each bowed and rimmed, before the lamellae begin */
	let t0 = tCop - 0.012;
	if (o.boss) {
		const hl = 0.085;
		for (let k = 0; k < 2; k++) {
			const rk = r0 + 0.004 - k * 0.002;
			const S = onArm(path, s, () => rk);
			const ta = tCop - 0.012 + k * hl * 0.82;
			const fn = (u: number, v: number) => S(-ARC + 2 * ARC * u, ta + v * hl, 0.006 - 0.004 * v + 0.006 * Math.sin(Math.PI * Math.min(1, v * 1.15)) + 0.004 * v * v);
			F.add(metal, plate(fn, 26, 6, 0.0022, { facing: outOf(S, 0, ta + hl / 2), uv: [0.4 * UVK, 0.05 * UVK] }));
			F.add(trim, rod(Array.from({ length: 41 }, (_, i) => fn(i / 40, 1).add(outOf(S, -ARC + (2 * ARC * i) / 40, ta + hl).multiplyScalar(0.001))), 0.0025, { radial: 6 }));
			for (const u of [0.035, 0.5, 0.965]) {
				const p = fn(u, 0.3);
				rivets.push({ p, n: outOf(S, -ARC + 2 * ARC * u, ta + hl * 0.3) });
			}
		}
		t0 = tCop - 0.012 + 2 * hl * 0.82 - 0.012;
	}
	F.add(trim, stamp('dome', rivets, [0.0027, 0.0018, 0.0027]));

	/* ---- rows of lamellae from there to above the elbow */
	const rowH = 0.112;
	const n = Math.max(1, Math.round((to - t0 - rowH * 0.2) / (rowH * 0.8)));
	const h = (to - t0) / (n * 0.8 + 0.2);
	let last: Surf = onArm(path, s, () => r0);
	let count = 0;
	for (let k = 0; k < n; k++) {
		const rk = r0 - k * 0.003;
		const S = onArm(path, s, () => rk);
		const v = t0 + k * h * 0.8;
		if (!count) count = Math.max(5, Math.round(lengthOf(S, v, -ARC, ARC) / 0.027));
		M.rowOn(S, -ARC, ARC, v, v + h, 0.006, -0.002, 0.027, { count });
		last = S;
	}
	// the binding along the foot of the last row
	const fb = (u: number, v: number) => last(-ARC + 2 * ARC * u, to + 0.006 - v * 0.03, 0.001);
	F.add(edge, plate(fb, 20, 1, 0.003, { facing: outOf(last, 0, to) }));
	return F.build('shoulder-guard');
}

/** A square plate with a rolled rim and a boss, riveted where a shoulder strap meets the breast. */
export function strapPlate(F: Forge, m: RelicMats, S: Surf, a: number, y: number, look: PlateLook, size = 0.046): void {
	const metal = plateMetal(m, look);
	const trim = trimMetal(m, look);
	const here = S(a, y, 0);
	const next = S(a + 0.01, y, 0);
	const k = (0.01 / Math.max(1e-6, here.distanceTo(next))) * size;
	const fn = (u: number, v: number) => S(a + (u - 0.5) * k, y + (0.5 - v) * size, 0.0115 + 0.0026 * (1 - Math.pow(2 * u - 1, 2)) * (1 - Math.pow(2 * v - 1, 2)));
	const face = outOf(S, a, y);
	F.add(metal, plate(fn, 4, 4, 0.0022, { facing: face, uv: [size * UVK, size * UVK] }));
	const loop: THREE.Vector3[] = [];
	for (const [u0, v0, u1, v1] of [
		[0, 0, 1, 0],
		[1, 0, 1, 1],
		[1, 1, 0, 1],
		[0, 1, 0, 0]
	])
		for (let i = 0; i < 4; i++) loop.push(fn(u0 + ((u1 - u0) * i) / 4, v0 + ((v1 - v0) * i) / 4).addScaledVector(face, 0.0008));
	F.add(trim, rod(loop, 0.0024, { radial: 5, closed: true }));
	const spots: Spot[] = [];
	for (const u of [0.16, 0.84]) for (const v of [0.16, 0.84]) spots.push({ p: fn(u, v), n: face });
	F.add(trim, stamp('dome', spots, [0.0026, 0.0017, 0.0026]));
	F.add(
		trim,
		turned(
			[
				[0.011, 0],
				[0.011, 0.002],
				[0.008, 0.005],
				[0.003, 0.0066],
				[0.0002, 0.0068]
			],
			{ at: fn(0.5, 0.5), axis: face, seg: 16 }
		)
	);
}

/**
 * The plate cuirass (종장판갑): long upright strips riveted edge over edge into a rigid shell that
 * opens down the front, with a rim plate riveted across at the top and at the hem (도련판).
 */
export function plateCuirass(F: Forge, m: RelicMats, S: Surf, yTop: number, yBot: number, look: PlateLook, strips = 15): void {
	const metal = plateMetal(m, look);
	const trim = trimMetal(m, look);
	const GAP = 0.03;
	const cuts = evenly(S, (yTop + yBot) / 2, GAP, TAU - GAP, strips);
	const rivets: Spot[] = [];
	// the top is cut down under each arm
	const top = (a: number) => yTop - 0.1 * Math.pow(Math.abs(Math.sin(a)), 6);
	for (let i = 0; i < strips; i++) {
		// every other strip lies over its neighbours' edges and is riveted down through them
		const upper = i % 2 === 1;
		const w = cuts[i + 1] - cuts[i];
		const ov = upper ? 0.13 : 0.03;
		const fn = (u: number, v: number) => {
			const a = THREE.MathUtils.clamp(cuts[i] + w * (-ov + (1 + 2 * ov) * u), GAP, TAU - GAP);
			return S(a, top(a) - v * (top(a) - yBot), (upper ? 0.0026 : 0) + 0.0016 * (1 - Math.pow(2 * u - 1, 2)));
		};
		const H = top(cuts[i] + w / 2) - yBot;
		const face = outOf(S, cuts[i] + w / 2, yBot + H / 2);
		F.add(metal, plate(fn, 3, 14, 0.0024, { facing: face, uv: [0.07 * UVK, H * UVK] }));
		if (upper)
			for (const u of [0.09, 0.91])
				for (let k = 0; k < 9; k++) {
					const v = 0.1 + (0.8 * k) / 8;
					rivets.push({ p: fn(u, v), n: outOf(S, cuts[i] + w * u, yBot + (1 - v) * H) });
				}
	}
	// the rim plates, riveted across
	for (const [hi, lo, count, atTop] of [
		[0.006, -0.03, 30, 1],
		[0.04, -0.004, 30, 0]
	]) {
		const fn = (u: number, v: number) => {
			const a = GAP + (TAU - 2 * GAP) * u;
			const y = atTop ? top(a) : yBot;
			return S(a, y + hi + (lo - hi) * v, 0.0052 + 0.0012 * Math.sin(Math.PI * v));
		};
		F.add(metal, plate(fn, 72, 2, 0.0024, { facing: outOf(S, Math.PI, yBot + 0.1), uv: [3 * UVK, 0.04 * UVK] }));
		for (let k = 0; k < count; k++) {
			const u = (k + 0.5) / count;
			const a = GAP + (TAU - 2 * GAP) * u;
			rivets.push({ p: fn(u, 0.5), n: outOf(S, a, atTop ? top(a) : yBot) });
		}
	}
	F.add(trim, stamp('dome', rivets, [0.0031, 0.002, 0.0031]));
	// the right front plate laps the left: its edge, down the opening
	F.add(metal, rod(Array.from({ length: 15 }, (_, i) => S(GAP * 0.4, yTop - (i / 14) * (yTop - yBot), 0.004)), 0.0052, { radial: 6, flat: 0.5 }));
}

/** A plate standing off the shoulders behind the neck or beside it (후경판·측경판): a piece of a ring, rimmed along its top. */
export function standPlate(F: Forge, m: RelicMats, R: (y: number) => R2, a0: number, a1: number, y0: number, y1: number, look: PlateLook): void {
	const S = onRing(R);
	const fn = (u: number, v: number) => S(a0 + (a1 - a0) * u, y0 + (y1 - y0) * v, 0);
	const face = outOf(S, (a0 + a1) / 2, (y0 + y1) / 2);
	F.add(plateMetal(m, look), plate(fn, 14, 6, 0.0024, { facing: face, uv: [0.3 * UVK, 0.16 * UVK] }));
	const edge: THREE.Vector3[] = [];
	for (let i = 0; i <= 6; i++) edge.push(fn(0, i / 6));
	for (let i = 1; i < 14; i++) edge.push(fn(i / 14, 1));
	for (let i = 6; i >= 0; i--) edge.push(fn(1, i / 6));
	F.add(plateMetal(m, look), rod(edge, 0.003, { radial: 6 }));
}
