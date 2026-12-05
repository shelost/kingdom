import * as THREE from 'three';

/**
 * Things that hang, and what they may not pass through.
 *
 * Each hanging thing is a chain of bones with a point at the far end of every bone. A point is
 * carried by its own momentum, pulled toward where it would rest, pulled down by its weight and
 * pushed by the wind; then it is held to what it must obey, in this order of importance:
 *
 *   - the body: rounded rods (capsules) that ride the skeleton's bones, which no point may enter;
 *   - the cloth beside it: points of one sheet keep their distance from their neighbours, so a
 *     skirt moves as a skirt and not as separate ribbons;
 *   - the layer under it: whatever lies over a sheet stays outside that sheet (see `Ring`);
 *   - its own length.
 *
 * The bone is then turned to point at its point. A layer is given by which bodies a chain is told
 * to keep out of and how much room it leaves: the trousers' fullness is in the leg rods, the robe's
 * skirt keeps out of the legs, the goreum keeps out of the skirt.
 *
 * As he stands, everything lies where it was cut to lie, whatever the rods say: a rod never reaches
 * further toward a point than that point's own rest leaves room for.
 */

export type Body = {
	/** The bones its two ends ride, and where on each (in the bone's own space). */
	a: THREE.Object3D;
	b: THREE.Object3D;
	la: THREE.Vector3;
	lb: THREE.Vector3;
	/** Its radius at each end. */
	ra: number;
	rb: number;
	wa: THREE.Vector3;
	wb: THREE.Vector3;
	/** It is outside the clothes (a hand, something carried): cloth it presses on gives way inward, not outward. */
	outer?: boolean;
};

/** A rod between two places on the skeleton. `at` is a place in the space the bones stand in, as he stands. */
export function body(a: THREE.Object3D, atA: THREE.Vector3Tuple, ra: number, b: THREE.Object3D = a, atB: THREE.Vector3Tuple = atA, rb = ra): Body {
	a.updateWorldMatrix(true, false);
	b.updateWorldMatrix(true, false);
	return {
		a,
		b,
		la: a.worldToLocal(new THREE.Vector3(...atA)),
		lb: b.worldToLocal(new THREE.Vector3(...atB)),
		ra,
		rb,
		wa: new THREE.Vector3(),
		wb: new THREE.Vector3()
	};
}

export type LinkSpec = {
	bone: THREE.Bone;
	/** The far end of the bone, in the bone's own space, at rest. */
	tip: THREE.Vector3;
	/** How hard it returns to rest. */
	stiff: number;
	/** How much of its speed it loses each step (0..1). */
	drag: number;
	/** How heavily it hangs. */
	weight: number;
	/** How much wind it catches. */
	sail: number;
	/** How much room it keeps from a body: half its own thickness and the air under it. */
	room?: number;
	/** The bodies it may not enter. */
	keepOut?: Body[];
	/**
	 * For cloth that goes round the body: what it goes round. A body that reaches it then moves it
	 * straight out from that frame's upright axis, never round to the body's far side, so a leg that
	 * swings fast still carries the skirt in front of it.
	 */
	outFrom?: THREE.Object3D;
	/** A sheet it lies over, and by how much. */
	over?: { ring: Ring; by: number };
};

type Link = LinkSpec & {
	rest: THREE.Quaternion;
	axis: THREE.Vector3;
	length: number;
	cur: THREE.Vector3;
	prev: THREE.Vector3;
	phase: number;
	parent: Link | null;
	/** For each body, how near its axis the point and the bone's middle may come. */
	reach: Float32Array;
	reachMid: Float32Array;
	overBy: number;
};

/** Two points of one sheet, side by side, and how far apart they were cut. */
type Seam = { a: Link; b: Link; rest: number };

const origin = new THREE.Vector3();
const restDir = new THREE.Vector3();
const next = new THREE.Vector3();
const to = new THREE.Vector3();
const mid = new THREE.Vector3();
const push = new THREE.Vector3();
const m = new THREE.Matrix4();
const mr = new THREE.Matrix4();
const q = new THREE.Quaternion();
const scale = new THREE.Vector3();
const seg = new THREE.Vector3();
const out = new THREE.Vector3();
const up = new THREE.Vector3();

/** The level direction from a frame's upright axis out to `p`, left in `out`. */
function outward(frame: THREE.Object3D, p: THREE.Vector3): void {
	const e = frame.matrixWorld.elements;
	up.set(e[4], e[5], e[6]).normalize();
	out.set(p.x - e[12], p.y - e[13], p.z - e[14]);
	out.addScaledVector(up, -out.dot(up));
	if (out.lengthSq() < 1e-10) out.set(e[8], e[9], e[10]);
	out.normalize();
}

/** How far along `out` a point must go to be `want` from the place on a body's axis that `push` points from. */
function exit(d: number, want: number): number {
	const b = push.dot(out);
	return -b + Math.sqrt(Math.max(0, b * b - (d * d - want * want)));
}

/** How far `p` is from a body's axis, and the body's radius there; `push` is left pointing from the axis to `p`. */
function gap(c: Body, p: THREE.Vector3): [number, number] {
	seg.subVectors(c.wb, c.wa);
	const l2 = seg.lengthSq();
	const t = l2 > 1e-10 ? Math.min(1, Math.max(0, push.subVectors(p, c.wa).dot(seg) / l2)) : 0;
	push.copy(c.wa).addScaledVector(seg, t).sub(p).negate();
	return [push.length(), c.ra + (c.rb - c.ra) * t];
}

/**
 * A closed sheet hanging round the body, as columns of points: what lies over it asks where the
 * sheet is at a bearing and a height and is kept outside it.
 */
export class Ring {
	/** columns[k][j]: column k, row j from the top; the first row is where the column is hung. */
	private columns: THREE.Vector3[][] = [];
	private angles: number[] = [];
	private heights: number[] = [];
	private local = new THREE.Matrix4();
	private world = new THREE.Matrix4();
	private pts: THREE.Vector3[][] = [];

	/** `frame` is what the sheet hangs round: bearings are taken about its upright axis. */
	constructor(private frame: THREE.Object3D) {}

	/** Add a column: live points in the world, top to bottom. Columns go round in order of bearing. */
	add(points: THREE.Vector3[]): void {
		this.columns.push(points);
		this.pts.push(points.map(() => new THREE.Vector3()));
	}

	/** Note where the sheet is now. Call at rest once, to fix the bearings and heights, and then every step. */
	read(first = false): void {
		this.frame.updateWorldMatrix(true, false);
		this.world.copy(this.frame.matrixWorld);
		this.local.copy(this.world).invert();
		this.columns.forEach((col, k) => col.forEach((p, j) => this.pts[k][j].copy(p).applyMatrix4(this.local)));
		if (first) {
			this.angles = this.pts.map((col) => Math.atan2(col[0].x, col[0].z));
			this.heights = this.pts[0].map((p) => p.y);
		}
	}

	/** How far out the sheet is at the bearing and height of `p` (a point in the frame's space). */
	private radius(p: THREE.Vector3): number {
		const n = this.angles.length;
		const th = Math.atan2(p.x, p.z);
		// the column at or before this bearing
		let k = n - 1;
		for (let i = 0; i < n; i++) if (this.angles[i] <= th) k = i;
		if (th < this.angles[0]) k = n - 1;
		const k1 = (k + 1) % n;
		let span = this.angles[k1] - this.angles[k];
		if (span <= 0) span += Math.PI * 2;
		let off = th - this.angles[k];
		if (off < 0) off += Math.PI * 2;
		const u = Math.min(1, off / span);
		const h = this.heights;
		let j = 0;
		while (j < h.length - 2 && p.y < h[j + 1]) j++;
		const v = Math.min(1, Math.max(0, (h[j] - p.y) / (h[j] - h[j + 1])));
		const r = (c: number, row: number) => Math.hypot(this.pts[c][row].x, this.pts[c][row].z);
		const top = r(k, j) + (r(k1, j) - r(k, j)) * u;
		const low = r(k, j + 1) + (r(k1, j + 1) - r(k, j + 1)) * u;
		return top + (low - top) * v;
	}

	/** How far outside the sheet a point in the world is (negative: inside it). */
	clear(world: THREE.Vector3): number {
		to.copy(world).applyMatrix4(this.local);
		return Math.hypot(to.x, to.z) - this.radius(to);
	}

	/** Move a point in the world out until it is `by` outside the sheet. */
	keep(world: THREE.Vector3, by: number): void {
		to.copy(world).applyMatrix4(this.local);
		const r = Math.hypot(to.x, to.z);
		const want = this.radius(to) + by;
		if (r >= want || r < 1e-5) return;
		to.x *= want / r;
		to.z *= want / r;
		world.copy(to).applyMatrix4(this.world);
	}
}

export class Hangings {
	private list: Link[];
	private seams: Seam[] = [];
	private bodies: Body[];
	private rings: Ring[] = [];
	private by = new Map<THREE.Object3D, Link>();

	/**
	 * Parents must come before their children, and a sheet before whatever lies over it. `seams`
	 * names pairs of bones whose points belong side by side in one sheet.
	 */
	constructor(specs: LinkSpec[], seams: [THREE.Bone, THREE.Bone][] = []) {
		const by = this.by;
		this.list = specs.map((s, i) => {
			const link: Link = {
				...s,
				rest: s.bone.quaternion.clone(),
				axis: s.tip.clone().normalize(),
				length: s.tip.length(),
				cur: new THREE.Vector3(),
				prev: new THREE.Vector3(),
				phase: i * 1.7,
				parent: by.get(s.bone.parent as THREE.Object3D) ?? null,
				reach: new Float32Array(s.keepOut?.length ?? 0),
				reachMid: new Float32Array(s.keepOut?.length ?? 0),
				overBy: 0
			};
			by.set(s.bone, link);
			return link;
		});
		this.bodies = [...new Set(specs.flatMap((s) => s.keepOut ?? []))];
		this.settle();
		this.seams = seams.map(([a, b]) => {
			const la = by.get(a) as Link;
			const lb = by.get(b) as Link;
			return { a: la, b: lb, rest: la.cur.distanceTo(lb.cur) };
		});
		// as he stands, everything already lies where it should: no body reaches past that
		this.place();
		for (const s of this.list) {
			this.middle(s);
			(s.keepOut ?? []).forEach((c, k) => {
				const room = s.room ?? 0.01;
				const [d, r] = gap(c, s.cur);
				s.reach[k] = Math.min(1, (d - 0.001) / (r + room));
				const [dm, rm] = gap(c, mid);
				s.reachMid[k] = Math.min(1, (dm - 0.001) / (rm + room));
			});
		}
	}

	/** The live points at the ends of these bones, for a `Ring` to read. */
	points(bones: THREE.Bone[]): THREE.Vector3[] {
		return bones.map((b) => (this.by.get(b) as Link).cur);
	}

	/** Name the sheets other things lie over, once their columns are added, as he stands. */
	lay(rings: Ring[]): void {
		this.rings = rings;
		for (const ring of rings) ring.read(true);
		for (const s of this.list) if (s.over) s.overBy = Math.min(s.over.by, s.over.ring.clear(s.cur) - 0.0005);
	}

	/** The point where a link's bone begins, in the world. */
	private root(s: Link, out: THREE.Vector3): THREE.Vector3 {
		return out.copy(s.bone.position).applyMatrix4((s.bone.parent as THREE.Object3D).matrixWorld);
	}

	private middle(s: Link): THREE.Vector3 {
		return mid.copy(this.root(s, origin)).add(s.cur).multiplyScalar(0.5);
	}

	private place(): void {
		for (const c of this.bodies) {
			c.wa.copy(c.la).applyMatrix4(c.a.matrixWorld);
			c.wb.copy(c.lb).applyMatrix4(c.b.matrixWorld);
		}
	}

	/** Put every point where it rests, with no speed. */
	settle(): void {
		for (const s of this.list) {
			s.bone.quaternion.copy(s.rest);
			s.bone.updateWorldMatrix(true, false);
			s.cur.copy(s.tip).applyMatrix4(s.bone.matrixWorld);
			s.prev.copy(s.cur);
		}
	}

	/** One step. `wind` is in the world; `t` only stirs each link a little differently. */
	update(dt: number, wind: THREE.Vector3, t: number): void {
		const h = Math.min(dt, 1 / 30);
		if (h <= 0) return;
		this.place();
		for (const ring of this.rings) ring.read();
		// what each point was doing, less what the air takes, plus the pulls on it
		for (const s of this.list) {
			const parent = s.bone.parent as THREE.Object3D;
			parent.matrixWorld.decompose(to, q, scale);
			restDir.copy(s.axis).applyQuaternion(s.rest).applyQuaternion(q);
			const gust = 1 + 0.35 * Math.sin(t * (2.1 + (s.phase % 1.3)) + s.phase);
			to.subVectors(s.cur, s.prev).multiplyScalar(1 - s.drag);
			// a sudden move of the whole figure is a cut, not a wind: nothing is flung by it
			if (to.lengthSq() > 0.09) to.set(0, 0, 0);
			next.copy(s.cur)
				.add(to)
				.addScaledVector(restDir, s.stiff * h)
				.addScaledVector(wind, s.sail * gust * h);
			next.y -= s.weight * h;
			s.prev.copy(s.cur);
			s.cur.copy(next);
		}
		// hold them to what they must obey, a few times round so each rule hears the others
		for (let pass = 0; pass < 4; pass++) {
			for (const seam of this.seams) {
				to.subVectors(seam.b.cur, seam.a.cur);
				const d = to.length();
				// cloth folds but does not stretch
				const want = d > seam.rest * 1.06 ? seam.rest * 1.06 : d < seam.rest * 0.55 ? seam.rest * 0.55 : d;
				if (want !== d && d > 1e-6) {
					const k = (0.5 * (d - want)) / d;
					seam.a.cur.addScaledVector(to, k);
					seam.b.cur.addScaledVector(to, -k);
				}
				// the cloth between the two is cloth too: where its middle is inside a body, both are carried out
				const sa = seam.a;
				if (sa.outFrom && sa.keepOut) {
					const room = sa.room ?? 0.01;
					for (let k = 0; k < sa.keepOut.length; k++) {
						const c = sa.keepOut[k];
						if (c.outer) continue;
						mid.copy(sa.cur).add(seam.b.cur).multiplyScalar(0.5);
						const [dm, rm] = gap(c, mid);
						const want = (rm + room) * Math.min(sa.reach[k], seam.b.reach[k]);
						if (dm >= want) continue;
						outward(sa.outFrom, mid);
						const far = exit(dm, want);
						sa.cur.addScaledVector(out, far);
						seam.b.cur.addScaledVector(out, far);
					}
				}
			}
			for (const s of this.list) {
				if (s.parent) origin.copy(s.parent.cur);
				else this.root(s, origin);
				const len = s.length;
				s.cur.sub(origin).normalize().multiplyScalar(len).add(origin);
				this.collideFrom(s);
				if (s.over) s.over.ring.keep(s.cur, s.overBy);
			}
			if (pass === 0) for (const ring of this.rings) ring.read();
		}
		// turn each bone from its rest toward its point; a child's bone starts where its parent's now ends
		for (const s of this.list) {
			const parent = s.bone.parent as THREE.Object3D;
			mr.makeRotationFromQuaternion(s.rest);
			m.multiplyMatrices(parent.matrixWorld, mr.setPosition(s.bone.position)).invert();
			to.copy(s.cur).applyMatrix4(m).normalize();
			s.bone.quaternion.setFromUnitVectors(s.axis, to).premultiply(s.rest);
			s.bone.updateMatrix();
			s.bone.matrixWorld.multiplyMatrices(parent.matrixWorld, s.bone.matrix);
			// the point is where the bone really ends
			s.cur.copy(s.tip).applyMatrix4(s.bone.matrixWorld);
			for (const c of this.bodies) {
				if (c.a === s.bone) c.wa.copy(c.la).applyMatrix4(c.a.matrixWorld);
				if (c.b === s.bone) c.wb.copy(c.lb).applyMatrix4(c.b.matrixWorld);
			}
		}
	}

	/** Keep a link's point, and the middle of its bone, out of the bodies it must respect. */
	private collideFrom(s: Link): void {
		const list = s.keepOut;
		if (!list) return;
		const room = s.room ?? 0.01;
		for (let k = 0; k < list.length; k++) {
			const c = list[k];
			let [d, r] = gap(c, s.cur);
			let want = (r + room) * s.reach[k];
			if (d < want) {
				if (s.outFrom && !c.outer) {
					outward(s.outFrom, s.cur);
					s.cur.addScaledVector(out, exit(d, want));
				} else if (d > 1e-6) s.cur.addScaledVector(push, (want - d) / d);
			}
			// the bone between is cloth too: if its middle is inside, the far end is carried out twice as far
			if (s.parent) mid.copy(s.parent.cur);
			else this.root(s, mid);
			mid.add(s.cur).multiplyScalar(0.5);
			[d, r] = gap(c, mid);
			want = (r + room) * s.reachMid[k];
			if (d < want) {
				if (s.outFrom && !c.outer) {
					outward(s.outFrom, mid);
					s.cur.addScaledVector(out, 2 * exit(d, want));
				} else if (d > 1e-6) s.cur.addScaledVector(push, (2 * (want - d)) / d);
			}
		}
	}

	/** The worst any point is inside a body it should keep out of, in metres (0 when none is): for checking. */
	worst(): number {
		let w = 0;
		for (const s of this.list)
			(s.keepOut ?? []).forEach((c, k) => {
				const [d, r] = gap(c, s.cur);
				w = Math.max(w, (r + (s.room ?? 0.01)) * s.reach[k] - d);
			});
		return w;
	}
}
