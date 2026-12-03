import * as THREE from 'three';
import { painted } from '../world/kit';

/**
 * The side-on kit: what a game needs to be played across the screen instead of into it. It holds no
 * game's rules: a platformer and a 2D fighter stand on the same file.
 *
 * The play plane is z = 0. `x` runs along the level (east is right), `y` is up, and the camera
 * stands off on +z, level, a little above the feet, so the top of the ground shows as a band and a
 * shadow on it tells where someone will land.
 *
 *   makeSideCamera   follows along the level with a lead the way the player faces; wheel and pinch pull back
 *   backdropLayer    a painted sheet hung far behind: depth alone makes near and far slide at different speeds
 *   buildTiles       a grid of tiles as ground with tops, cut faces and sides, and planks on posts
 *   buildHinterland  rolling land behind the ground, following its rises and falls back to the distance
 *   faceAlong        turn an actor from `makeActor` to face along the level, a little toward the camera
 *   makeBlob         a soft round shadow under the feet
 *   makeRibbon       a bright band through a few points on the plane (a cord, a trail, a rope)
 */

/* ------------------------------------------------------------------ the camera */

export type SideView = { left: number; right: number; bottom: number; top: number };

export type SideCamOpts = {
	/** Vertical field of view, in degrees. Narrow keeps the look flat. */
	fov?: number;
	/** Metres of level across the screen at rest, by the screen's shape (a tall screen shows less, so figures stay large). */
	span?: (aspect: number) => number;
	/** How far the wheel and a pinch reach, as multiples of the resting span. */
	near?: number;
	far?: number;
	/** How far ahead of the followed point it looks, the way that point faces, as a share of the span. */
	lead?: number;
	/** How high the eye stands above the feet it follows, as a share of what is seen top to bottom. */
	eye?: number;
	/** The level's edges: the view stops at them. */
	bounds?: { x0: number; x1: number; y0: number; y1: number };
};

export type SideFollow = {
	/** The way the followed point faces: 1 east, -1 west. */
	face?: number;
	/** 0..1: how much of the lead to take (none standing, all at a run). */
	lean?: number;
	/** Feet on the ground: the view only climbs and drops with ground won, not with every leap. */
	grounded?: boolean;
	/** The wheel and pinch since the last frame (`input.zoom`). */
	zoom?: number;
	/** Metres to lift the look, eased in: something overhead is worth seeing (a hook to swing from, a ledge to reach). */
	rise?: number;
};

export type SideCam = {
	/** What the wheel has asked for: 1 is the resting view. */
	zoom: number;
	/** Metres of level across the screen this frame. */
	readonly span: number;
	/** How far the camera stands off the play plane. */
	readonly dist: number;
	/** The part of the play plane on screen. */
	readonly view: SideView;
	update(dt: number, at: { x: number; y: number }, follow?: SideFollow): void;
	/** Cut straight to a place. */
	jump(at: { x: number; y: number }, face?: number): void;
};

export function makeSideCamera(camera: THREE.PerspectiveCamera, aspect: () => number, o: SideCamOpts = {}): SideCam {
	const fov = o.fov ?? 38;
	const spanFor = o.span ?? ((a: number) => Math.max(12, Math.min(21, 8 + 7.5 * a)));
	const near = o.near ?? 0.72;
	const far = o.far ?? 4.5;
	const lead = o.lead ?? 0.16;
	const eye = o.eye ?? 0.2;
	const tan = Math.tan(THREE.MathUtils.degToRad(fov) / 2);
	const view: SideView = { left: 0, right: 0, bottom: 0, top: 0 };
	let now = 1;
	let span = 20;
	let dist = 20;
	let x = 0;
	let y = 0;
	let off = 0;
	let anchor = 0;
	let rise = 0;
	let first = true;

	camera.fov = fov;
	camera.updateProjectionMatrix();

	const place = () => {
		const a = aspect();
		span = spanFor(a) * now;
		const tall = span / a;
		dist = tall / 2 / tan;
		let cx = x + off;
		let cy = y + tall * eye + rise;
		const b = o.bounds;
		if (b) {
			// never past the ends of the level, nor below its floor; a view wider than the level sits in its middle
			cx = span >= b.x1 - b.x0 ? (b.x0 + b.x1) / 2 : Math.max(b.x0 + span / 2, Math.min(b.x1 - span / 2, cx));
			cy = Math.max(b.y0 + tall / 2, cy);
			if (tall < b.y1 - b.y0) cy = Math.min(b.y1 - tall / 2, cy);
		}
		camera.position.set(cx, cy, dist);
		camera.rotation.set(0, 0, 0);
		const clip = Math.max(0.1, Math.min(2, dist * 0.02));
		if (Math.abs(camera.near - clip) > clip * 0.2) {
			camera.near = clip;
			camera.updateProjectionMatrix();
		}
		view.left = cx - span / 2;
		view.right = cx + span / 2;
		view.bottom = cy - tall / 2;
		view.top = cy + tall / 2;
	};

	const cam: SideCam = {
		zoom: 1,
		get span() {
			return span;
		},
		get dist() {
			return dist;
		},
		view,
		update(dt, at, f = {}) {
			if (f.zoom && f.zoom !== 1) cam.zoom = Math.max(near, Math.min(far, cam.zoom * f.zoom));
			now += (cam.zoom - now) * Math.min(1, dt * 8);
			const wantOff = (f.face ?? 0) * (f.lean ?? 1) * lead * spanFor(aspect()) * Math.min(1.6, now);
			if (first) {
				off = wantOff;
				anchor = y = at.y;
				first = false;
			}
			// along the level it is rigid, so nothing smears at a run; only the look-ahead eases over
			x = at.x;
			off += (wantOff - off) * Math.min(1, dt * 2.6);
			// up and down it keeps to the last ground stood on, and gives way only to a long fall or a high swing
			if (f.grounded ?? true) anchor = at.y;
			else if (at.y < anchor - 1.2) anchor = at.y + 1.2;
			else if (at.y > anchor + 4.2) anchor = at.y - 4.2;
			y += (anchor - y) * Math.min(1, dt * 5.5);
			rise += ((f.rise ?? 0) - rise) * Math.min(1, dt * 1.8);
			place();
		},
		jump(at, face = 0) {
			x = at.x;
			anchor = y = at.y;
			off = face * lead * spanFor(aspect()) * Math.min(1.6, now);
			first = false;
			place();
		}
	};
	return cam;
}

/* ------------------------------------------------------------------ painted distance */

export type LayerSpec = {
	/** Paint the sheet. Leave clear what the layers behind should show through. */
	paint(g: CanvasRenderingContext2D, w: number, h: number): void;
	/** Canvas size in pixels. */
	size?: [number, number];
	/** Metres wide and tall, where its middle is along the level, the height of its foot, and how far behind the play plane it hangs. */
	width: number;
	height: number;
	x: number;
	base: number;
	depth: number;
	/** Tile the painting this many times along its width. */
	repeat?: number;
};

/**
 * A painted sheet far behind the level. Hang two or three at different depths and the camera's own
 * travel does the rest: the near one slides fast, the far one hardly at all.
 */
export function backdropLayer(o: LayerSpec): THREE.Mesh {
	const [w, h] = o.size ?? [2048, 512];
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	o.paint(c.getContext('2d')!, w, h);
	const map = new THREE.CanvasTexture(c);
	map.colorSpace = THREE.SRGBColorSpace;
	map.wrapS = THREE.RepeatWrapping;
	map.repeat.set(o.repeat ?? 1, 1);
	map.anisotropy = 4;
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(o.width, o.height), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, fog: false, toneMapped: false }));
	mesh.position.set(o.x, o.base + o.height / 2, -o.depth);
	mesh.renderOrder = -10;
	mesh.name = 'backdrop';
	return mesh;
}

/* ------------------------------------------------------------------ tiles */

/** What a tile is, as the builder reads it. They match `physics.ts`, and any grid can answer. */
export const TILE_EMPTY = 0;
export const TILE_SOLID = 1;
export const TILE_PLANK = 2;

export type TileSkin = { top: THREE.Material; side: THREE.Material };

export type TilesOpts = {
	/** One or more looks for the ground, and which of them each column wears. */
	skins: TileSkin[];
	skin?: (cx: number) => number;
	plank: THREE.Material;
	/** How far the ground runs toward the camera and away from it, in metres. */
	front?: number;
	back?: number;
	/** Metres one tile of a texture covers. */
	grain?: number;
	/** How far below the bottom row the cut face is carried, so no view looks under the world. */
	skirt?: number;
	/** Stand planks on posts down to the ground under them. */
	posts?: boolean;
};

type Quads = { pos: number[]; nor: number[]; uv: number[]; idx: number[] };
const quads = (): Quads => ({ pos: [], nor: [], uv: [], idx: [] });

/** Four corners, counter-clockwise seen from the side the normal points to. */
function quad(q: Quads, p: number[], n: [number, number, number], uv: number[]): void {
	const i = q.pos.length / 3;
	q.pos.push(...p);
	for (let k = 0; k < 4; k++) q.nor.push(n[0], n[1], n[2]);
	q.uv.push(...uv);
	q.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
}

function meshOf(q: Quads, mat: THREE.Material, name: string): THREE.Mesh | null {
	if (!q.idx.length) return null;
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(q.pos, 3));
	g.setAttribute('normal', new THREE.Float32BufferAttribute(q.nor, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(q.uv, 2));
	g.setIndex(q.idx);
	const m = new THREE.Mesh(g, mat);
	m.name = name;
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
}

/** A box from quads, for planks and posts. */
function boxQuads(q: Quads, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, s: number): void {
	quad(q, [x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0], [0, 1, 0], [x0 / s, z1 / s, x1 / s, z1 / s, x1 / s, z0 / s, x0 / s, z0 / s]);
	quad(q, [x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1], [0, -1, 0], [x0 / s, z0 / s, x1 / s, z0 / s, x1 / s, z1 / s, x0 / s, z1 / s]);
	quad(q, [x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1], [0, 0, 1], [x0 / s, y0 / s, x1 / s, y0 / s, x1 / s, y1 / s, x0 / s, y1 / s]);
	quad(q, [x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0], [-1, 0, 0], [z0 / s, y0 / s, z1 / s, y0 / s, z1 / s, y1 / s, z0 / s, y1 / s]);
	quad(q, [x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1], [1, 0, 0], [z1 / s, y0 / s, z0 / s, y0 / s, z0 / s, y1 / s, z1 / s, y1 / s]);
}

/**
 * Turn a grid of tiles into ground: a top on every run of earth that has air above it, a cut face
 * toward the camera, sides where a neighbour stands lower, and planks as thin decks. `tile(cx, cy)`
 * answers for any cell, row 0 at the bottom.
 */
export function buildTiles(w: number, h: number, tile: (cx: number, cy: number) => number, o: TilesOpts): THREE.Group {
	const front = o.front ?? 1.2;
	const back = -(o.back ?? 5);
	const s = o.grain ?? 4;
	const skirt = o.skirt ?? 10;
	const tops = o.skins.map(quads);
	const sides = o.skins.map(quads);
	const planks = quads();
	const solid = (cx: number, cy: number) => cx >= 0 && cx < w && cy >= 0 && cy < h && tile(cx, cy) === TILE_SOLID;

	for (let cx = 0; cx < w; cx++) {
		const k = Math.max(0, Math.min(o.skins.length - 1, o.skin?.(cx) ?? 0));
		const top = tops[k];
		const side = sides[k];
		let cy = 0;
		while (cy < h) {
			if (!solid(cx, cy)) {
				cy++;
				continue;
			}
			const y0 = cy;
			while (cy < h && solid(cx, cy)) cy++;
			const y1 = cy;
			const low = y0 === 0 ? -skirt : y0;
			// the cut face toward the camera
			quad(side, [cx, low, front, cx + 1, low, front, cx + 1, y1, front, cx, y1, front], [0, 0, 1], [cx / s, low / s, (cx + 1) / s, low / s, (cx + 1) / s, y1 / s, cx / s, y1 / s]);
			// the top, and the underside of an overhang
			quad(top, [cx, y1, front, cx + 1, y1, front, cx + 1, y1, back, cx, y1, back], [0, 1, 0], [cx / s, front / s, (cx + 1) / s, front / s, (cx + 1) / s, back / s, cx / s, back / s]);
			if (y0 > 0) quad(side, [cx, y0, back, cx + 1, y0, back, cx + 1, y0, front, cx, y0, front], [0, -1, 0], [cx / s, back / s, (cx + 1) / s, back / s, (cx + 1) / s, front / s, cx / s, front / s]);
			// sides, wherever the neighbour leaves them bare
			for (const dir of [-1, 1]) {
				let a = y0;
				while (a < y1) {
					if (solid(cx + dir, a) || cx + dir < 0 || cx + dir >= w) {
						a++;
						continue;
					}
					let b = a;
					while (b < y1 && !solid(cx + dir, b)) b++;
					const lo = a === 0 ? -skirt : a;
					const x = dir < 0 ? cx : cx + 1;
					if (dir < 0) quad(side, [x, lo, back, x, lo, front, x, b, front, x, b, back], [-1, 0, 0], [back / s, lo / s, front / s, lo / s, front / s, b / s, back / s, b / s]);
					else quad(side, [x, lo, front, x, lo, back, x, b, back, x, b, front], [1, 0, 0], [front / s, lo / s, back / s, lo / s, back / s, b / s, front / s, b / s]);
					a = b;
				}
			}
		}
	}

	// planks: thin decks, run together along a row, on posts if asked
	for (let cy = 0; cy < h; cy++) {
		let cx = 0;
		while (cx < w) {
			if (tile(cx, cy) !== TILE_PLANK) {
				cx++;
				continue;
			}
			const x0 = cx;
			while (cx < w && tile(cx, cy) === TILE_PLANK) cx++;
			boxQuads(planks, x0 - 0.06, cx + 0.06, cy + 0.8, cy + 1, -1.05, 1.05, 1);
			if (o.posts) {
				for (const px of cx - x0 > 2 ? [x0 + 0.25, cx - 0.25] : [(x0 + cx) / 2]) {
					let foot = cy;
					while (foot > 0 && !solid(Math.floor(px), foot - 1) && cy - foot < 9) foot--;
					if (!solid(Math.floor(px), foot - 1) && foot > 0) continue;
					for (const pz of [-0.85, 0.85]) boxQuads(planks, px - 0.07, px + 0.07, foot, cy + 0.8, pz - 0.07, pz + 0.07, 1);
				}
			}
		}
	}

	const group = new THREE.Group();
	group.name = 'tiles';
	o.skins.forEach((skin, i) => {
		const a = meshOf(tops[i], skin.top, `top${i}`);
		const b = meshOf(sides[i], skin.side, `side${i}`);
		if (a) group.add(a);
		if (b) group.add(b);
	});
	const p = meshOf(planks, o.plank, 'planks');
	if (p) group.add(p);
	return group;
}

/** The height of the ground a column shows from above: the top of its highest earth, or `none`. */
export function columnTop(h: number, tile: (cx: number, cy: number) => number, cx: number, none = 0): number {
	for (let cy = h - 1; cy >= 0; cy--) if (tile(cx, cy) === TILE_SOLID) return cy + 1;
	return none;
}

/* ------------------------------------------------------------------ the land behind */

export type HinterOpts = {
	/** The stretch of level it lies behind. */
	x0: number;
	x1: number;
	/** The height of the ground at the play strip, by metre along the level. */
	height(x: number): number;
	/** Where it starts behind the play plane, and how far back it runs. */
	near: number;
	far: number;
	/** The height it settles to at the back. */
	base(x: number): number;
	/** Extra rise by place, in metres (hills, a ridge): it counts more the further back. */
	roll?(x: number, z: number): number;
	/** The colour of the land at a place. */
	color(x: number, z: number, y: number, out: THREE.Color): void;
	/** Metres between its points along the level, and rows from front to back. */
	step?: number;
	rows?: number;
	/** Columns either side that a height is averaged over. */
	smooth?: number;
	/** 0..1: the share of the way back over which the land keeps the strip's height (a shelf for fields and houses) before it makes for `base`. */
	hold?(x: number): number;
};

export type Hinterland = { mesh: THREE.Mesh; height(x: number, z: number): number };

/**
 * Land behind the level that follows its ground: where the path climbs, a hill stands behind it;
 * where it is cut by a river, a valley runs back. It leaves the play strip a little low, so the strip
 * always reads as the front edge of the land.
 */
export function buildHinterland(o: HinterOpts): Hinterland {
	const step = o.step ?? 1;
	const rows = o.rows ?? 14;
	const smooth = o.smooth ?? 3;
	const nx = Math.max(2, Math.round((o.x1 - o.x0) / step) + 1);
	const edge = new Float32Array(nx);
	for (let i = 0; i < nx; i++) {
		const x = o.x0 + i * step;
		let sum = 0;
		let n = 0;
		for (let k = -smooth; k <= smooth; k++) {
			sum += o.height(Math.max(o.x0, Math.min(o.x1, x + k * step)));
			n++;
		}
		// never above the strip it lies behind
		edge[i] = Math.min(o.height(x), sum / n) - 0.06;
	}
	const zAt = (j: number) => {
		const t = j / rows;
		return -(o.near + (o.far - o.near) * t * t);
	};
	const yAt = (i: number, j: number) => {
		const x = o.x0 + i * step;
		const hold = Math.min(0.9, o.hold?.(x) ?? 0);
		const t = Math.max(0, (j / rows - hold) / (1 - hold));
		const e = t * t * (3 - 2 * t);
		return edge[i] + (o.base(x) - edge[i]) * e + (o.roll ? o.roll(x, zAt(j)) * Math.min(1, t * 2.2) : 0);
	};
	const pos = new Float32Array(nx * (rows + 1) * 3);
	const col = new Float32Array(nx * (rows + 1) * 3);
	const idx: number[] = [];
	const c = new THREE.Color();
	for (let j = 0; j <= rows; j++) {
		for (let i = 0; i < nx; i++) {
			const p = (j * nx + i) * 3;
			const x = o.x0 + i * step;
			const z = zAt(j);
			const y = yAt(i, j);
			pos[p] = x;
			pos[p + 1] = y;
			pos[p + 2] = z;
			o.color(x, z, y, c);
			col[p] = c.r;
			col[p + 1] = c.g;
			col[p + 2] = c.b;
			if (j < rows && i < nx - 1) {
				const a = j * nx + i;
				idx.push(a, a + 1, a + nx + 1, a, a + nx + 1, a + nx);
			}
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('color', new THREE.BufferAttribute(col, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0 }));
	mesh.receiveShadow = true;
	mesh.name = 'hinterland';
	return {
		mesh,
		height(x, z) {
			// the row whose z this is, and the two columns either side
			const t = Math.sqrt(Math.max(0, Math.min(1, (-z - o.near) / (o.far - o.near))));
			const fj = t * rows;
			const j = Math.min(rows - 1, Math.floor(fj));
			const fi = Math.max(0, Math.min(nx - 1.001, (x - o.x0) / step));
			const i = Math.floor(fi);
			const u = fi - i;
			const v = fj - j;
			const a = yAt(i, j) * (1 - u) + yAt(i + 1, j) * u;
			const b = yAt(i, j + 1) * (1 - u) + yAt(i + 1, j + 1) * u;
			return a * (1 - v) + b * v;
		}
	};
}

/* ------------------------------------------------------------------ figures and small things */

/**
 * Turn a figure from `makeActor` (which faces +z) to face along the level, a little toward the
 * camera so its face and dress still read. Call each frame: it eases round through the camera.
 */
export function faceAlong(root: THREE.Object3D, face: number, dt: number, toCamera = 0.42, rate = 13): void {
	const want = (face >= 0 ? 1 : -1) * (Math.PI / 2 - toCamera);
	root.rotation.y += (want - root.rotation.y) * Math.min(1, dt * rate);
}

export type Blob = { mesh: THREE.Mesh; place(x: number, ground: number, height: number, z?: number): void; dispose(): void };

/** A soft round shadow that lies on the ground under whatever is above it, smaller and fainter the higher that is. */
export function makeBlob(radius = 0.55): Blob {
	const map = painted(64, (g, s) => {
		const grad = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
		grad.addColorStop(0, 'rgba(0,0,0,0.62)');
		grad.addColorStop(0.55, 'rgba(0,0,0,0.3)');
		grad.addColorStop(1, 'rgba(0,0,0,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
	});
	const mat = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
	const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat);
	mesh.renderOrder = 3;
	mesh.name = 'blob';
	return {
		mesh,
		place(x, ground, height, z = 0) {
			const k = Math.max(0, 1 - Math.max(0, height) / 9);
			mesh.visible = k > 0.02 && ground > -1e3;
			mesh.position.set(x, ground + 0.02, z);
			// wide along the level, shallow into it: seen nearly edge-on it must still read
			mesh.scale.set(radius * (0.6 + 0.4 * k), 1, radius * 1.7 * (0.6 + 0.4 * k));
			mat.opacity = 0.35 + 0.65 * k;
		},
		dispose() {
			map.dispose();
			mat.dispose();
			mesh.geometry.dispose();
			mesh.removeFromParent();
		}
	};
}

export type Ribbon = {
	mesh: THREE.Mesh;
	/** Lay it through `n` points, read from `xy` as x, y pairs. `width` in metres. */
	set(xy: ArrayLike<number>, n: number, width?: number): void;
	dispose(): void;
};

/** A bright flat band through a few points of the play plane, facing the camera: a cord, a rope, a streak. */
export function makeRibbon(max: number, color: THREE.ColorRepresentation, z = 0.35): Ribbon {
	const pos = new Float32Array(max * 2 * 3);
	const idx: number[] = [];
	for (let i = 0; i < max - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setIndex(idx);
	const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, fog: false });
	const mesh = new THREE.Mesh(g, mat);
	mesh.frustumCulled = false;
	mesh.renderOrder = 4;
	mesh.visible = false;
	mesh.name = 'ribbon';
	return {
		mesh,
		set(xy, n, width = 0.07) {
			const m = Math.min(max, n);
			mesh.visible = m >= 2;
			if (m < 2) return;
			for (let i = 0; i < max; i++) {
				const k = Math.min(i, m - 1);
				const a = Math.max(0, k - 1);
				const b = Math.min(m - 1, k + 1);
				let dx = xy[b * 2] - xy[a * 2];
				let dy = xy[b * 2 + 1] - xy[a * 2 + 1];
				const l = Math.hypot(dx, dy) || 1;
				dx /= l;
				dy /= l;
				const hw = width / 2;
				const x = xy[k * 2];
				const y = xy[k * 2 + 1];
				pos[i * 6] = x - dy * hw;
				pos[i * 6 + 1] = y + dx * hw;
				pos[i * 6 + 2] = z;
				pos[i * 6 + 3] = x + dy * hw;
				pos[i * 6 + 4] = y - dx * hw;
				pos[i * 6 + 5] = z;
			}
			g.attributes.position.needsUpdate = true;
		},
		dispose() {
			g.dispose();
			mat.dispose();
			mesh.removeFromParent();
		}
	};
}
