import * as THREE from 'three';

/**
 * A tabletop of marked places: the stations of a yut board, the points of a baduk board, the squares
 * of anything else played sitting down. It answers one question, "which place did that tap mean?",
 * and shows three things: the places a piece may go (lit), the place under the pointer (a ring), and
 * the place chosen (a steady ring).
 *
 * It knows no game. A place is an id and a point on the table; what an id means is the game's affair.
 *
 *   const table = makeTable(spots, { y: 0.02, reach: 0.12 });
 *   scene.add(table.group);
 *   // each frame
 *   const over = table.pick(input.ray(camera).ray, allowed);
 *   table.hover(over);
 *   for (const tap of input.taps) { const id = table.pick(input.ray(camera, tap.ndc).ray, allowed); … }
 *   table.light([{ id: 7 }, { id: 12, color: '#ff6a5a' }]);
 *   table.update(dt);
 */

export type Spot = {
	id: number;
	/** On the table, in the group's own space. */
	x: number;
	z: number;
	/** How far from this place a tap still means it, in metres. The table's `reach` if unset. */
	reach?: number;
	/** Radius of the ring drawn round it. The table's `size` if unset. */
	size?: number;
};

export type Mark = {
	id: number;
	color?: string;
	/** `ring` (the default) is a place to go; `dot` is a small mark on the way there. */
	kind?: 'ring' | 'dot';
};

export type TableOpts = {
	/** Height of the playing surface, in the group's own space. */
	y?: number;
	/** How far from a place a tap still means it, in metres. */
	reach?: number;
	/** Radius of the rings, in metres. */
	size?: number;
	/** Colours of the lit places, the hover ring and the chosen ring. */
	lit?: string;
	hover?: string;
	chosen?: string;
};

export type Table = {
	/** Add this to the scene (or to the board's own group): the rings live in it, and its place sets where the table is. */
	group: THREE.Group;
	readonly spots: readonly Spot[];
	spot(id: number): Spot | undefined;
	/** A place in world space, `lift` metres above the surface. */
	place(id: number, out?: THREE.Vector3, lift?: number): THREE.Vector3;
	/** Something stands on a place (a stack of pieces): taps are judged against its top, `h` metres up. */
	raise(id: number, h: number): void;
	/**
	 * The place a ray means: the one the ray passes nearest, if within its reach. `among` narrows the
	 * choice to the places that mean something now. Returns null when the ray means none of them.
	 */
	pick(ray: THREE.Ray, among?: Iterable<number> | null): number | null;
	/** Where a ray meets the surface, in world space, or null if it never does. */
	meet(ray: THREE.Ray, out?: THREE.Vector3): THREE.Vector3 | null;
	/** Light these places and put out the rest. */
	light(marks: Iterable<number | Mark>): void;
	readonly lit: ReadonlySet<number>;
	/** Ring the place under the pointer; null for none. */
	hover(id: number | null): void;
	/** Ring the place chosen; null for none. */
	choose(id: number | null, color?: string): void;
	/** Each frame: the lit places breathe. */
	update(dt: number): void;
	dispose(): void;
};

const flat = (inner: number, outer: number, segments = 48) => new THREE.RingGeometry(inner, outer, segments).rotateX(-Math.PI / 2);

export function makeTable(spots: Spot[], o: TableOpts = {}): Table {
	const y = o.y ?? 0;
	const reach = o.reach ?? 0.1;
	const size = o.size ?? 0.08;
	const byId = new Map<number, Spot>();
	for (const s of spots) byId.set(s.id, s);
	const lifted = new Map<number, number>();

	const group = new THREE.Group();
	group.name = 'table';

	// everything drawn here lies on the surface and is seen through nothing: no depth written, drawn after the board
	const glow = (color: string, opacity: number) =>
		new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });

	const ringGeo = flat(0.74, 1);
	const dotGeo = new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2);
	const ringMat = glow('#ffffff', 0.92);
	const dotMat = glow('#ffffff', 0.7);
	const cap = Math.max(1, spots.length);
	const rings = new THREE.InstancedMesh(ringGeo, ringMat, cap);
	const dots = new THREE.InstancedMesh(dotGeo, dotMat, cap);
	for (const m of [rings, dots]) {
		m.count = 0;
		m.frustumCulled = false;
		m.renderOrder = 3;
		// instance colours must exist before the first frame, or the material compiles without them
		m.setColorAt(0, new THREE.Color('#ffffff'));
		group.add(m);
	}

	const hoverRing = new THREE.Mesh(flat(0.9, 1), glow(o.hover ?? '#ffffff', 0.85));
	const chosenRing = new THREE.Mesh(flat(0.8, 1), glow(o.chosen ?? '#ffffff', 0.95));
	for (const m of [hoverRing, chosenRing]) {
		m.visible = false;
		m.renderOrder = 4;
		group.add(m);
	}

	const litColor = new THREE.Color(o.lit ?? '#ffd66b');
	type Lit = { spot: Spot; color: THREE.Color; dot: boolean };
	let lit: Lit[] = [];
	const litIds = new Set<number>();
	let pulse = 0;
	let dirty = false;

	const m4 = new THREE.Matrix4();
	const pos = new THREE.Vector3();
	const quat = new THREE.Quaternion();
	const scl = new THREE.Vector3();
	const local = new THREE.Ray();
	const inverse = new THREE.Matrix4();
	const point = new THREE.Vector3();
	const surface = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y);

	const layOut = () => {
		let r = 0;
		let d = 0;
		// rings swell a little and back; the dots keep still
		const k = 1 + Math.sin(pulse * 5) * 0.07;
		for (const l of lit) {
			const s = (l.spot.size ?? size) * (l.dot ? 1 : k * 1.18);
			pos.set(l.spot.x, y + 0.004, l.spot.z);
			scl.set(s, 1, s);
			m4.compose(pos, quat, scl);
			if (l.dot) {
				dots.setMatrixAt(d, m4);
				dots.setColorAt(d++, l.color);
			} else {
				rings.setMatrixAt(r, m4);
				rings.setColorAt(r++, l.color);
			}
		}
		rings.count = r;
		dots.count = d;
		rings.instanceMatrix.needsUpdate = true;
		dots.instanceMatrix.needsUpdate = true;
		if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
		if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
	};

	const toLocal = (ray: THREE.Ray) => {
		group.updateWorldMatrix(true, false);
		inverse.copy(group.matrixWorld).invert();
		return local.copy(ray).applyMatrix4(inverse);
	};

	const setRing = (mesh: THREE.Mesh, id: number | null, grow: number) => {
		const s = id == null ? undefined : byId.get(id);
		mesh.visible = !!s;
		if (!s) return;
		const r = (s.size ?? size) * grow;
		mesh.position.set(s.x, y + 0.006, s.z);
		mesh.scale.set(r, 1, r);
	};

	return {
		group,
		spots,
		spot: (id) => byId.get(id),
		place(id, out = new THREE.Vector3(), lift = 0) {
			const s = byId.get(id);
			out.set(s?.x ?? 0, y + lift, s?.z ?? 0);
			group.updateWorldMatrix(true, false);
			return out.applyMatrix4(group.matrixWorld);
		},
		raise(id, h) {
			if (h > 0) lifted.set(id, h);
			else lifted.delete(id);
		},
		pick(ray, among) {
			const r = toLocal(ray);
			let best: number | null = null;
			let bestD = Infinity;
			const consider = (s: Spot | undefined) => {
				if (!s) return;
				const within = s.reach ?? reach;
				// against the place on the surface, and against the top of whatever stands on it
				let d = r.distanceSqToPoint(point.set(s.x, y, s.z));
				const up = lifted.get(s.id);
				if (up) d = Math.min(d, r.distanceSqToPoint(point.set(s.x, y + up, s.z)));
				// a wide place (a tray, a hand) should not win over a small one beside it: compare by how deep inside its reach the ray passes
				const depth = Math.sqrt(d) / within;
				if (depth <= 1 && depth < bestD) {
					bestD = depth;
					best = s.id;
				}
			};
			if (among) for (const id of among) consider(byId.get(id));
			else for (const s of spots) consider(s);
			return best;
		},
		meet(ray, out = new THREE.Vector3()) {
			const hit = toLocal(ray).intersectPlane(surface, out);
			return hit ? out.applyMatrix4(group.matrixWorld) : null;
		},
		light(marks) {
			lit = [];
			litIds.clear();
			for (const m of marks) {
				const mark: Mark = typeof m === 'number' ? { id: m } : m;
				const spot = byId.get(mark.id);
				if (!spot) continue;
				lit.push({ spot, color: mark.color ? new THREE.Color(mark.color) : litColor, dot: mark.kind === 'dot' });
				if (mark.kind !== 'dot') litIds.add(mark.id);
			}
			dirty = true;
			layOut();
		},
		get lit() {
			return litIds;
		},
		hover(id) {
			setRing(hoverRing, id, 1.5);
		},
		choose(id, color) {
			if (color) (chosenRing.material as THREE.MeshBasicMaterial).color.set(color);
			setRing(chosenRing, id, 1.34);
		},
		update(dt) {
			pulse += dt;
			if (lit.length || dirty) layOut();
			dirty = false;
			const breathe = 0.78 + Math.sin(pulse * 5) * 0.16;
			ringMat.opacity = breathe;
		},
		dispose() {
			ringGeo.dispose();
			dotGeo.dispose();
			ringMat.dispose();
			dotMat.dispose();
			rings.dispose();
			dots.dispose();
			for (const m of [hoverRing, chosenRing]) {
				m.geometry.dispose();
				(m.material as THREE.Material).dispose();
			}
			group.removeFromParent();
		}
	};
}
