/*
 * /ithaca: a life-size model of Ithaca, New York, to move through. One unit is one metre.
 *
 * The data is a web-sized copy of a Blender model, baked by scripts/export_web.py in the ithaca repo into
 * static/ithaca/ (see docs/brain/world/ithaca.md). Everything here is measured except where it says otherwise:
 * ground from the USGS 1 m survey, colour from New York State's aerial photographs, roofs and trees from lidar.
 * Wall colours and windows are a reading.
 *
 * Axes: +x east, +y up (metres above Z0, the lake's level), -z north. The origin is McGraw Tower.
 */
import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type Place = { name: string; x: number; y: number; z: number };
type TileInfo = { tier: number; n: number; off: number; t0: number; tn: number; bld?: number };
type Manifest = {
	x0: number;
	y0: number;
	x1: number;
	y1: number;
	ox: number;
	oy: number;
	z0: number;
	tile: number;
	cols: number;
	rows: number;
	tiles: Record<string, TileInfo>;
	places: Place[];
	tower: { x: number; y: number; z: number; w: number; ang: number; h: number };
};
type Tile = TileInfo & {
	key: string;
	tx: number;
	ty: number;
	col: number;
	row: number;
	cx: number;
	cz: number;
	ground: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
	tex: 'atlas' | 'loading' | 'full';
	px: number;
	bldState: 'none' | 'wait' | 'loading' | 'done';
	trees: THREE.InstancedMesh[];
	lod: number;
	dist: number;
};
export type Status = { ready: boolean; buildings: number; buildingsTotal: number; trees: number; elev: number; mode: 'fly' | 'walk'; locked: boolean };
export type Options = { base: string; labels: HTMLElement; status: (s: Status) => void };

const TEX_PX = [256, 512, 1024];
const EYE = 1.7;
const BODY = 0.45;
const DOWN = new THREE.Vector3(0, -1, 0);
const D2R = Math.PI / 180;
const LIN = new Float32Array(256).map((_, i) => Math.pow(i / 255, 2.2));
const smooth = (a: number, b: number, x: number) => {
	const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
	return t * t * (3 - 2 * t);
};

/** Where the sun stands over Ithaca at a clock hour (daylight time) on a day of the year: elevation and compass bearing, radians. */
export function sunAngles(hour: number, day = 172, lat = 42.444, lon = -76.5, tz = -4) {
	const decl = 23.44 * D2R * Math.sin((2 * Math.PI * (284 + day)) / 365);
	const b = (2 * Math.PI * (day - 81)) / 364;
	const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
	const solar = hour + (lon - 15 * tz) / 15 + eot / 60;
	const ha = 15 * (solar - 12) * D2R;
	const la = lat * D2R;
	const el = Math.asin(Math.sin(la) * Math.sin(decl) + Math.cos(la) * Math.cos(decl) * Math.cos(ha));
	const az = Math.atan2(-Math.sin(ha), Math.tan(decl) * Math.cos(la) - Math.sin(la) * Math.cos(ha));
	return { el, az: (az + 2 * Math.PI) % (2 * Math.PI) };
}

export class IthacaWorld {
	private renderer: THREE.WebGLRenderer;
	private scene = new THREE.Scene();
	private camera = new THREE.PerspectiveCamera(55, 1, 1, 80000);
	private controls: MapControls;
	private sun = new THREE.DirectionalLight(0xffffff, 3);
	private hemi = new THREE.HemisphereLight(0xbfd6ff, 0x6b6a55, 1.2);
	private sky!: THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial>;
	private man!: Manifest;
	private heights!: Uint16Array;
	private tiles: Tile[] = [];
	private grid: Tile[] = [];
	private atlas!: THREE.Texture;
	private roofMat = new THREE.MeshLambertMaterial({ vertexColors: true });
	private wallMat = new THREE.MeshLambertMaterial({ vertexColors: true });
	private night = { value: 0 };
	private treeMat = new THREE.MeshLambertMaterial({ vertexColors: true });
	private treeGeo: { leaf: THREE.BufferGeometry[]; pine: THREE.BufferGeometry[] } = { leaf: [], pine: [] };
	private treesGroup = new THREE.Group();
	private buildings = new THREE.Group();
	private keys = new Set<string>();
	private clock = new THREE.Clock();
	private raf = 0;
	private dead = false;
	private mode: 'fly' | 'walk' = 'fly';
	private yaw = 0;
	private pitch = 0;
	private walkY = 0;
	private locked = false;
	private dragging: { id: number; x: number; y: number } | null = null;
	private forward = false;
	private flight: { from: THREE.Vector3; to: THREE.Vector3; dir: THREE.Vector3; d0: number; d1: number; t: number } | null = null;
	private loadingTex = 0;
	private loadingBld = 0;
	private bldDone = 0;
	private bldTotal = 0;
	private treeCount = 0;
	private texBudget = 0;
	private texCap = 70e6;
	private lastStream = 0;
	private lastStatus = 0;
	private ready = false;
	private hour = 15;
	private shadows = true;
	private labelEls: { el: HTMLElement; p: THREE.Vector3 }[] = [];
	private names = true;
	private ro: ResizeObserver;
	private off: (() => void)[] = [];
	private loader = new THREE.TextureLoader();
	/** Where buildings stand, a bit a square metre, kept by 500 m tile and filled as each tile's roofs arrive. */
	private solid = new Map<number, Uint8Array>();
	private decks?: THREE.Mesh;
	private ray = new THREE.Raycaster();

	constructor(
		private canvas: HTMLCanvasElement,
		private opt: Options
	) {
		this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
		this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
		this.renderer.shadowMap.enabled = true;
		this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
		this.scene.fog = new THREE.Fog(0xb9d3ea, 5000, 45000);
		this.scene.add(this.hemi, this.sun, this.sun.target, this.treesGroup, this.buildings);
		const coarse = matchMedia('(pointer: coarse)').matches;
		this.shadows = !coarse;
		if (coarse) this.texCap = 28e6;
		this.sun.castShadow = this.shadows;
		this.sun.shadow.mapSize.set(coarse ? 2048 : 4096, coarse ? 2048 : 4096);
		const sc = this.sun.shadow.camera;
		sc.left = sc.bottom = -520;
		sc.right = sc.top = 520;
		sc.near = 200;
		sc.far = 6000;
		this.sun.shadow.bias = -0.0004;
		this.sun.shadow.normalBias = 0.8;

		this.controls = new MapControls(this.camera, canvas);
		this.controls.enableDamping = true;
		this.controls.dampingFactor = 0.12;
		this.controls.screenSpacePanning = false;
		this.controls.zoomToCursor = true;
		this.controls.minDistance = 8;
		this.controls.maxDistance = 26000;
		this.controls.maxPolarAngle = 88.5 * D2R;
		this.controls.addEventListener('start', () => (this.flight = null));

		this.windows();
		this.makeSky();
		this.makeTreeShapes();

		this.ro = new ResizeObserver(() => this.resize());
		this.ro.observe(canvas.parentElement ?? canvas);
		this.resize();
		this.listen();
	}

	/* ------------------------------------------------------------------ loading */

	async load() {
		const base = this.opt.base;
		const [man, terrain, atlas] = await Promise.all([
			fetch(`${base}/manifest.json`).then((r) => r.json() as Promise<Manifest>),
			fetch(`${base}/terrain.bin`).then((r) => r.arrayBuffer()),
			this.loader.loadAsync(`${base}/tex/atlas.jpg`)
		]);
		if (this.dead) return;
		this.man = man;
		this.heights = new Uint16Array(terrain);
		atlas.colorSpace = THREE.SRGBColorSpace;
		atlas.generateMipmaps = false;
		atlas.minFilter = THREE.LinearFilter;
		this.atlas = atlas;
		this.makeGround();
		this.makePlaces();
		this.makeTower();

		const quad = man.places.find((p) => p.name === 'Arts Quad') ?? man.places[0];
		const t = this.at(quad);
		this.controls.target.copy(t);
		this.camera.position.set(t.x - 520, t.y + 330, t.z + 420);
		this.setHour(this.hour);
		for (const tile of this.tiles)
			if (tile.bld) {
				tile.bldState = 'wait';
				this.bldTotal++;
			}
		this.ready = true;
		this.clock.start();
		const frame = () => {
			if (this.dead) return;
			this.raf = requestAnimationFrame(frame);
			this.tick();
		};
		this.raf = requestAnimationFrame(frame);

		this.stream(this.controls.target, 330);
		void this.loadWater();
		void this.loadBridges();
		void this.loadTrees();
	}

	/** A place in the manifest (east, north, up) as a point in the scene. */
	private at(p: { x: number; y: number; z?: number }) {
		return new THREE.Vector3(p.x, this.groundAt(p.x, -p.y), -p.y);
	}

	/** Ground height at a scene point, metres above Z0. */
	groundAt(x: number, z: number) {
		const m = this.man;
		const e = x + m.ox - m.x0;
		const n = -z + m.oy - m.y0;
		const col = Math.min(m.cols - 1, Math.max(0, Math.floor(e / m.tile)));
		const row = Math.min(m.rows - 1, Math.max(0, Math.floor(n / m.tile)));
		const t = this.grid[row * m.cols + col];
		const s = m.tile / (t.n - 1);
		const fx = Math.min(t.n - 1.0001, Math.max(0, (e - col * m.tile) / s));
		const fy = Math.min(t.n - 1.0001, Math.max(0, (n - row * m.tile) / s));
		const i = Math.floor(fx);
		const j = Math.floor(fy);
		const a = fx - i;
		const b = fy - j;
		const h = this.heights;
		const o = t.off + j * t.n + i;
		return (h[o] * (1 - a) * (1 - b) + h[o + 1] * a * (1 - b) + h[o + t.n] * (1 - a) * b + h[o + t.n + 1] * a * b) * 0.01;
	}

	private makeGround() {
		const m = this.man;
		const group = new THREE.Group();
		// every tile's heights first, so a tile's edge can read its neighbour's ground for its slope
		for (const [key, info] of Object.entries(m.tiles)) {
			const [tx, ty] = key.split('_').map(Number);
			this.grid[((ty - m.y0) / m.tile) * m.cols + (tx - m.x0) / m.tile] = info as Tile;
		}
		for (const [key, info] of Object.entries(m.tiles)) {
			const [tx, ty] = key.split('_').map(Number);
			const col = (tx - m.x0) / m.tile;
			const row = (ty - m.y0) / m.tile;
			const n = info.n;
			const s = m.tile / (n - 1);
			const x0 = tx - m.ox;
			const z0 = -(ty - m.oy);
			const skirt = 4 * n;
			const pos = new Float32Array((n * n + skirt * 2) * 3);
			const nor = new Float32Array(pos.length);
			const uv = new Float32Array((n * n + skirt * 2) * 2);
			const hAt = (i: number, j: number) =>
				i >= 0 && j >= 0 && i < n && j < n ? this.heights[info.off + j * n + i] * 0.01 : this.groundAt(x0 + i * s, z0 - j * s);
			for (let j = 0; j < n; j++)
				for (let i = 0; i < n; i++) {
					const k = j * n + i;
					pos[k * 3] = x0 + i * s;
					pos[k * 3 + 1] = this.heights[info.off + k] * 0.01;
					pos[k * 3 + 2] = z0 - j * s;
					uv[k * 2] = i / (n - 1);
					uv[k * 2 + 1] = j / (n - 1);
				}
			const idx: number[] = [];
			for (let j = 0; j < n - 1; j++)
				for (let i = 0; i < n - 1; i++) {
					const a = j * n + i;
					idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n);
				}
			// a skirt round the edge hides the step where a fine tile meets a coarse one
			let k = n * n;
			const drop = info.tier === 2 ? 6 : 18;
			const edge = (list: number[]) => {
				const start = k;
				for (const v of list) {
					for (let d = 0; d < 2; d++) {
						pos[k * 3] = pos[v * 3];
						pos[k * 3 + 1] = pos[v * 3 + 1] - d * drop;
						pos[k * 3 + 2] = pos[v * 3 + 2];
						uv[k * 2] = uv[v * 2];
						uv[k * 2 + 1] = uv[v * 2 + 1];
						k++;
					}
				}
				for (let q = 0; q < list.length - 1; q++) {
					const a = start + q * 2;
					idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
				}
			};
			const line = (f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));
			edge(line((i) => i));
			edge(line((i) => (n - 1) * n + i));
			edge(line((i) => i * n));
			edge(line((i) => i * n + n - 1));
			for (let j = 0; j < n; j++)
				for (let i = 0; i < n; i++) {
					const de = (hAt(i + 1, j) - hAt(i - 1, j)) / (2 * s);
					const dn = (hAt(i, j + 1) - hAt(i, j - 1)) / (2 * s);
					const l = Math.hypot(de, 1, dn);
					const q = (j * n + i) * 3;
					nor[q] = -de / l;
					nor[q + 1] = 1 / l;
					nor[q + 2] = dn / l;
				}
			for (let q = n * n; q < n * n + skirt * 2; q++) nor[q * 3 + 1] = 1;
			const geo = new THREE.BufferGeometry();
			geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
			geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
			geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
			geo.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
			geo.computeBoundingSphere();
			const mat = new THREE.MeshLambertMaterial({ map: this.atlasFor(col, row), side: THREE.DoubleSide });
			const ground = new THREE.Mesh(geo, mat);
			ground.receiveShadow = true;
			ground.matrixAutoUpdate = false;
			group.add(ground);
			const tile: Tile = {
				...info,
				key,
				tx,
				ty,
				col,
				row,
				cx: x0 + m.tile / 2,
				cz: z0 - m.tile / 2,
				ground,
				tex: 'atlas',
				px: TEX_PX[info.tier],
				bldState: 'none',
				trees: [],
				lod: -1,
				dist: 0
			};
			this.tiles.push(tile);
			this.grid[row * m.cols + col] = tile;
		}
		this.scene.add(group);
	}

	private atlasFor(col: number, row: number) {
		const t = this.atlas.clone();
		t.repeat.set(1 / this.man.cols, 1 / this.man.rows);
		t.offset.set(col / this.man.cols, row / this.man.rows);
		return t;
	}

	private async loadWater() {
		const buf = await fetch(`${this.opt.base}/water.bin`).then((r) => r.arrayBuffer());
		if (this.dead) return;
		const [nv, ni] = new Uint32Array(buf, 0, 2);
		const v = new Float32Array(buf, 8, nv * 3);
		const pos = new Float32Array(nv * 3);
		for (let i = 0; i < nv; i++) {
			pos[i * 3] = v[i * 3];
			pos[i * 3 + 1] = v[i * 3 + 2] + 0.5;
			pos[i * 3 + 2] = -v[i * 3 + 1];
		}
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		geo.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, 8 + nv * 12, ni), 1));
		geo.computeVertexNormals();
		const water = new THREE.Mesh(geo, new THREE.MeshPhongMaterial({ color: 0x21505f, specular: 0x8fa6b8, shininess: 90, transparent: true, opacity: 0.93 }));
		water.receiveShadow = true;
		this.scene.add(water);
	}

	private async loadBridges() {
		const buf = await fetch(`${this.opt.base}/bridges.bin`).then((r) => r.arrayBuffer());
		if (this.dead) return;
		const nq = new Uint32Array(buf, 0, 2)[0];
		const v = new Float32Array(buf, 8, nq * 12);
		const c = new Uint8Array(buf, 8 + nq * 48, nq * 12);
		const pos = new Float32Array(nq * 12);
		const col = new Float32Array(nq * 12);
		const idx = new Uint32Array(nq * 6);
		for (let i = 0; i < nq * 4; i++) {
			pos[i * 3] = v[i * 3];
			pos[i * 3 + 1] = v[i * 3 + 2];
			pos[i * 3 + 2] = -v[i * 3 + 1];
			for (let k = 0; k < 3; k++) col[i * 3 + k] = LIN[c[i * 3 + k]];
		}
		for (let q = 0; q < nq; q++) idx.set([q * 4, q * 4 + 1, q * 4 + 2, q * 4, q * 4 + 2, q * 4 + 3], q * 6);
		const geo = new THREE.BufferGeometry();
		geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
		geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
		geo.setIndex(new THREE.BufferAttribute(idx, 1));
		geo.computeVertexNormals();
		const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
		mesh.castShadow = mesh.receiveShadow = true;
		geo.computeBoundingSphere();
		geo.computeBoundingBox();
		this.scene.add(mesh);
		this.decks = mesh;
	}

	/* ------------------------------------------------------------------ trees */

	private makeTreeShapes() {
		const paint = (g: THREE.BufferGeometry, r: number, gr: number, b: number) => {
			const n = g.getAttribute('position').count;
			const c = new Float32Array(n * 3);
			for (let i = 0; i < n; i++) c.set([r, gr, b], i * 3);
			g.setAttribute('color', new THREE.BufferAttribute(c, 3));
			g.deleteAttribute('uv');
			return g.index ? g.toNonIndexed() : g;
		};
		const lump = (g: THREE.BufferGeometry, amount: number) => {
			const p = g.getAttribute('position');
			for (let i = 0; i < p.count; i++) {
				const x = p.getX(i);
				const y = p.getY(i);
				const z = p.getZ(i);
				const k = 1 + amount * Math.sin(x * 5.1 + y * 3.3) * Math.cos(z * 4.7 - y * 2.1);
				p.setXYZ(i, x * k, y * k, z * k);
			}
			g.computeVertexNormals();
			return g;
		};
		const trunk = (r: number, h: number) => paint(new THREE.CylinderGeometry(r * 0.8, r, h, 5, 1, true).translate(0, h / 2, 0), 0.5, 0.36, 0.24);
		// broadleaf: near (crown and trunk), middle, far
		const crown = (detail: number, lo: number) =>
			paint(lump(new THREE.IcosahedronGeometry(1, detail), detail ? 0.16 : 0).scale(1, (1 - lo) / 2, 1).translate(0, (1 + lo) / 2, 0), 1, 1, 1);
		this.treeGeo.leaf = [mergeGeometries([crown(1, 0.26), trunk(0.07, 0.4)])!, crown(0, 0.14), paint(new THREE.OctahedronGeometry(1, 0).scale(1, 0.46, 1).translate(0, 0.54, 0), 1, 1, 1)];
		const cone = (sides: number) => paint(new THREE.ConeGeometry(0.6, 0.9, sides, 1).translate(0, 0.55, 0), 1, 1, 1);
		this.treeGeo.pine = [mergeGeometries([cone(7), trunk(0.06, 0.2)])!, cone(5), cone(4)];
	}

	private async loadTrees() {
		const buf = await fetch(`${this.opt.base}/trees.bin`).then((r) => r.arrayBuffer());
		if (this.dead) return;
		const dv = new DataView(buf);
		const m = this.man;
		const mat = new THREE.Matrix4();
		const q = new THREE.Quaternion();
		const up = new THREE.Vector3(0, 1, 0);
		const p = new THREE.Vector3();
		const s = new THREE.Vector3();
		const col = new THREE.Color();
		const order = [...this.tiles].sort((a, b) => a.dist - b.dist);
		let i = 0;
		const some = () => {
			if (this.dead) return;
			const until = performance.now() + 10;
			while (i < order.length && performance.now() < until) {
				const tile = order[i++];
				if (!tile.tn) continue;
				const kinds = [0, 0];
				for (let k = 0; k < tile.tn; k++) kinds[dv.getUint8((tile.t0 + k) * 6 + 5) >> 7]++;
				const meshes = [0, 1].map((kind) => {
					if (!kinds[kind]) return null;
					const mesh = new THREE.InstancedMesh((kind ? this.treeGeo.pine : this.treeGeo.leaf)[2], this.treeMat, kinds[kind]);
					mesh.userData.kind = kind;
					mesh.matrixAutoUpdate = false;
					return mesh;
				});
				const at = [0, 0];
				for (let k = 0; k < tile.tn; k++) {
					const o = (tile.t0 + k) * 6;
					const x = tile.tx - m.ox + (dv.getUint16(o, true) / 65535) * m.tile;
					const z = -(tile.ty - m.oy + (dv.getUint16(o + 2, true) / 65535) * m.tile);
					const h = dv.getUint8(o + 4) * 0.25;
					const rk = dv.getUint8(o + 5);
					const kind = rk >> 7;
					const r = (rk & 127) * 0.1;
					const rnd = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1;
					p.set(x, this.groundAt(x, z) - 0.2, z);
					q.setFromAxisAngle(up, rnd * 6.283);
					s.set(r, h, r);
					mat.compose(p, q, s);
					const mesh = meshes[kind]!;
					mesh.setMatrixAt(at[kind], mat);
					if (kind) col.setHSL(0.36 + rnd * 0.03, 0.3, 0.17 + rnd * 0.04);
					else col.setHSL(0.25 + rnd * 0.07, 0.34 + rnd * 0.08, 0.2 + ((rnd * 7) % 1) * 0.07);
					mesh.setColorAt(at[kind]++, col);
				}
				for (const mesh of meshes) {
					if (!mesh) continue;
					mesh.computeBoundingSphere();
					mesh.receiveShadow = true;
					tile.trees.push(mesh);
					this.treesGroup.add(mesh);
				}
				tile.lod = -1;
				this.treeCount += tile.tn;
			}
			if (i < order.length) setTimeout(some, 0);
		};
		some();
	}

	/* ------------------------------------------------------------------ buildings */

	/* ------------------------------------------------------------------ what stops a walker */

	/** Mark the ground under one roof triangle as built on (scene x and z). */
	private stamp(ax: number, az: number, bx: number, bz: number, cx: number, cz: number) {
		const m = this.man;
		const e = (x: number) => x + m.ox - m.x0;
		const n = (z: number) => -z + m.oy - m.y0;
		const x1 = e(ax), y1 = n(az), x2 = e(bx), y2 = n(bz), x3 = e(cx), y3 = n(cz);
		const i0 = Math.max(0, Math.floor(Math.min(x1, x2, x3)));
		const i1 = Math.min(m.cols * m.tile - 1, Math.floor(Math.max(x1, x2, x3)));
		const j0 = Math.max(0, Math.floor(Math.min(y1, y2, y3)));
		const j1 = Math.min(m.rows * m.tile - 1, Math.floor(Math.max(y1, y2, y3)));
		const area = (x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1);
		if (Math.abs(area) < 1e-6) return;
		for (let j = j0; j <= j1; j++)
			for (let i = i0; i <= i1; i++) {
				const px = i + 0.5;
				const py = j + 0.5;
				const a = ((x2 - x1) * (py - y1) - (y2 - y1) * (px - x1)) / area;
				const b = ((x3 - x2) * (py - y2) - (y3 - y2) * (px - x2)) / area;
				const c = ((x1 - x3) * (py - y3) - (y1 - y3) * (px - x3)) / area;
				if (a < -0.02 || b < -0.02 || c < -0.02) continue;
				const key = Math.floor(j / m.tile) * m.cols + Math.floor(i / m.tile);
				let bits = this.solid.get(key);
				if (!bits) this.solid.set(key, (bits = new Uint8Array((m.tile * m.tile) >> 3)));
				const at = (j % m.tile) * m.tile + (i % m.tile);
				bits[at >> 3] |= 1 << (at & 7);
			}
	}

	/** Is this point of the ground under a building? */
	solidAt(x: number, z: number) {
		const m = this.man;
		const i = Math.floor(x + m.ox - m.x0);
		const j = Math.floor(-z + m.oy - m.y0);
		if (i < 0 || j < 0 || i >= m.cols * m.tile || j >= m.rows * m.tile) return false;
		const bits = this.solid.get(Math.floor(j / m.tile) * m.cols + Math.floor(i / m.tile));
		if (!bits) return false;
		const at = (j % m.tile) * m.tile + (i % m.tile);
		return (bits[at >> 3] & (1 << (at & 7))) !== 0;
	}

	/** Would a walker (a body 0.45 m round) touch a wall standing here? */
	private touches(x: number, z: number) {
		if (this.solidAt(x, z)) return true;
		for (let a = 0; a < 8; a++) if (this.solidAt(x + Math.cos(a * 0.7854) * BODY, z + Math.sin(a * 0.7854) * BODY)) return true;
		return false;
	}

	/** One short step on foot: stopped by walls, sliding along them. Someone set down inside a building may walk out. */
	private step(dx: number, dz: number) {
		const p = this.camera.position;
		if (this.solidAt(p.x, p.z) || !this.touches(p.x + dx, p.z + dz)) {
			p.x += dx;
			p.z += dz;
		} else if (dx && !this.touches(p.x + dx, p.z)) p.x += dx;
		else if (dz && !this.touches(p.x, p.z + dz)) p.z += dz;
	}

	/** The nearest open ground to a point (a named place is often the middle of a building). */
	private openNear(x: number, z: number) {
		if (!this.touches(x, z)) return { x, z };
		for (let r = 1.5; r < 140; r += 1.5)
			for (let a = 0; a < 24; a++) {
				const px = x + Math.cos(a * 0.2618) * r;
				const pz = z + Math.sin(a * 0.2618) * r;
				if (!this.touches(px, pz)) return { x: px, z: pz };
			}
		return { x, z };
	}

	/** What a walker stands on: the ground, or a bridge deck when one is at their feet (not one far overhead). */
	private footing(x: number, z: number, from: number) {
		const g = this.groundAt(x, z);
		if (!this.decks) return g;
		this.ray.set(new THREE.Vector3(x, from + 2.2, z), DOWN);
		this.ray.far = 6;
		const hit = this.ray.intersectObject(this.decks, false)[0];
		return hit && hit.point.y > g ? hit.point.y : g;
	}

	/** Walls carry their own measure (metres along the wall from its middle, metres up, the wall's length, its top),
	    and the shader cuts rows of windows from it. At night some are lit. The pattern is a reading, not the real windows. */
	private windows() {
		this.wallMat.onBeforeCompile = (sh) => {
			sh.uniforms.uNight = this.night;
			sh.vertexShader = sh.vertexShader
				.replace('#include <common>', '#include <common>\nattribute vec4 wall;\nvarying vec4 vWall;')
				.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = wall;');
			sh.fragmentShader = sh.fragmentShader
				.replace('#include <common>', '#include <common>\nvarying vec4 vWall;\nuniform float uNight;\nfloat winMask = 0.0;\nfloat winLit = 0.0;')
				.replace(
					'#include <color_fragment>',
					`#include <color_fragment>
					{
						float wu = vWall.x, wv = vWall.y, wl = vWall.z, wtop = vWall.w;
						float fu = fract(wu / 2.8 + 0.5);
						float fv = fract(wv / 3.2);
						float isWall = step(0.01, wl);
						float w = step(abs(fu - 0.5), 0.2) * step(abs(wu), wl * 0.5 - 0.9) * step(0.30, fv) * step(fv, 0.72) * step(wv, wtop - 0.7) * step(0.2, wv) * isWall;
						float fade = 1.0 - smoothstep(0.12, 0.45, fwidth(wu / 2.8));
						winMask = w * fade;
						float cell = floor(wu / 2.8 + 0.5) * 7.13 + floor(wv / 3.2) * 3.71 + wl * 1.37;
						winLit = step(0.6, fract(sin(cell) * 43758.5453)) * uNight * winMask;
						diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.03, 0.045, 0.06), winMask);
						diffuseColor.rgb *= mix(1.0, 0.9, (1.0 - fade) * isWall);
					}`
				)
				.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += winLit * vec3(1.0, 0.7, 0.36);');
		};
	}

	private async loadBuildings(tile: Tile) {
		tile.bldState = 'loading';
		this.loadingBld++;
		try {
			const buf = await fetch(`${this.opt.base}/bld/${tile.key}.bin`).then((r) => r.arrayBuffer());
			if (this.dead) return;
			const [ro, ri, wo, wi] = new Uint32Array(buf, 0, 4);
			let p = 16;
			const pad = () => (p += (4 - (p % 4)) % 4);
			const x0 = tile.tx - this.man.ox;
			const z0 = -(tile.ty - this.man.oy);
			const place = (n: number) => {
				const src = new Int16Array(buf, p, n * 3);
				p += n * 6;
				pad();
				const out = new Float32Array(n * 3);
				for (let i = 0; i < n; i++) {
					out[i * 3] = x0 + src[i * 3] * 0.02;
					out[i * 3 + 1] = src[i * 3 + 2] * 0.02;
					out[i * 3 + 2] = z0 - src[i * 3 + 1] * 0.02;
				}
				return out;
			};
			const colour = (n: number, gain: number) => {
				const src = new Uint8Array(buf, p, n * 3);
				p += n * 3;
				pad();
				const out = new Float32Array(n * 3);
				for (let i = 0; i < n * 3; i++) out[i] = Math.min(1, LIN[src[i]] * gain);
				return out;
			};
			const index = (nv: number, n: number) => {
				const out = nv < 65536 ? new Uint16Array(buf.slice(p, p + n * 2)) : new Uint32Array(buf.slice(p, p + n * 4));
				p += n * (nv < 65536 ? 2 : 4);
				pad();
				return out;
			};
			const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
				geo.computeVertexNormals();
				geo.computeBoundingSphere();
				const mesh = new THREE.Mesh(geo, mat);
				mesh.castShadow = mesh.receiveShadow = true;
				mesh.matrixAutoUpdate = false;
				this.buildings.add(mesh);
			};
			if (ro) {
				const geo = new THREE.BufferGeometry();
				const pos = place(ro);
				geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
				geo.setAttribute('color', new THREE.BufferAttribute(colour(ro, 1.12), 3));
				const tri = index(ro, ri);
				geo.setIndex(new THREE.BufferAttribute(tri, 1));
				add(geo, this.roofMat);
				for (let i = 0; i < ri; i += 3) {
					const a = tri[i] * 3;
					const b = tri[i + 1] * 3;
					const c = tri[i + 2] * 3;
					this.stamp(pos[a], pos[a + 2], pos[b], pos[b + 2], pos[c], pos[c + 2]);
				}
			}
			if (wo) {
				const geo = new THREE.BufferGeometry();
				geo.setAttribute('position', new THREE.BufferAttribute(place(wo), 3));
				geo.setAttribute('color', new THREE.BufferAttribute(colour(wo, 1.25), 3));
				const src = new Int16Array(buf, p, wo * 4);
				p += wo * 8;
				const wall = new Float32Array(wo * 4);
				for (let i = 0; i < wo * 4; i++) wall[i] = src[i] * 0.05;
				geo.setAttribute('wall', new THREE.BufferAttribute(wall, 4));
				geo.setIndex(new THREE.BufferAttribute(index(wo, wi), 1));
				add(geo, this.wallMat);
			}
			tile.bldState = 'done';
			this.bldDone++;
		} catch {
			tile.bldState = 'wait';
		} finally {
			this.loadingBld--;
		}
	}

	/** McGraw Tower, by hand: 173 ft (52.7 m). The lidar's own version came out a blunt cone. Proportions are read from photographs. */
	private makeTower() {
		const t = this.man.tower;
		const g = new THREE.Group();
		const w = t.w;
		const stone = new THREE.MeshLambertMaterial({ color: 0x9a968c });
		const dark = new THREE.MeshLambertMaterial({ color: 0x16161a });
		const dial = new THREE.MeshLambertMaterial({ color: 0xe9e6da });
		const roof = new THREE.MeshLambertMaterial({ color: 0x7b6659 });
		const box = (sx: number, sy: number, sz: number, y: number, mat: THREE.Material, x = 0, z = 0) => {
			const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
			mesh.position.set(x, y + sy / 2, z);
			g.add(mesh);
		};
		box(w, 37.5, w, 0, stone);
		box(w + 0.5, 3, w + 0.5, 0, stone);
		box(w + 0.6, 0.6, w + 0.6, 36.9, stone);
		box(w - 1, 4.8, w - 1, 37.5, dark);
		for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.9, 4.8, 0.9, 37.5, stone, sx * (w / 2 - 0.45), sz * (w / 2 - 0.45));
		for (const k of [-1, 1]) {
			const o = (k * (w - 1.8)) / 6;
			box(0.44, 4.8, w, 37.5, stone, o, 0);
			box(w, 4.8, 0.44, 37.5, stone, 0, o);
		}
		box(w + 0.9, 0.7, w + 0.9, 42.3, stone);
		const cap = new THREE.Mesh(new THREE.ConeGeometry((w / 2 + 0.35) * Math.SQRT2, t.h - 43, 4), roof);
		cap.rotation.y = Math.PI / 4;
		cap.position.y = (43 + t.h) / 2;
		g.add(cap);
		for (let a = 0; a < 4; a++) {
			const face = new THREE.Mesh(new THREE.CircleGeometry(1.75, 28), dial);
			face.position.set(Math.sin((a * Math.PI) / 2) * (w / 2 + 0.06), 33.6, Math.cos((a * Math.PI) / 2) * (w / 2 + 0.06));
			face.rotation.y = (a * Math.PI) / 2;
			g.add(face);
		}
		g.traverse((o) => (o.castShadow = o.receiveShadow = true));
		g.position.set(t.x, t.z, -t.y);
		g.rotation.y = t.ang;
		this.scene.add(g);
		const corner = (sx: number, sz: number) => new THREE.Vector3((sx * w) / 2, 0, (sz * w) / 2).applyAxisAngle(new THREE.Vector3(0, 1, 0), t.ang).add(g.position);
		const [a, b, c, d] = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
		this.stamp(a.x, a.z, b.x, b.z, c.x, c.z);
		this.stamp(a.x, a.z, c.x, c.z, d.x, d.z);
	}

	/* ------------------------------------------------------------------ sky and sun */

	private makeSky() {
		this.sky = new THREE.Mesh(
			new THREE.SphereGeometry(60000, 32, 16),
			new THREE.ShaderMaterial({
				side: THREE.BackSide,
				depthWrite: false,
				fog: false,
				uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, glow: { value: new THREE.Color() } },
				vertexShader: 'varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
				fragmentShader: `varying vec3 d; uniform vec3 top; uniform vec3 low; uniform vec3 sunDir; uniform vec3 glow;
					void main(){
						vec3 n = normalize(d);
						float h = clamp(n.y, 0.0, 1.0);
						vec3 c = mix(low, top, pow(h, 0.45));
						float s = max(dot(n, sunDir), 0.0);
						c += glow * (pow(s, 900.0) * 3.0 + pow(s, 24.0) * 0.28);
						gl_FragColor = vec4(c, 1.0);
						#include <colorspace_fragment>
					}`
			})
		);
		this.sky.renderOrder = -10;
		this.sky.frustumCulled = false;
		this.scene.add(this.sky);
	}

	/** The clock, 0 to 24, on a midsummer day. */
	setHour(hour: number) {
		this.hour = hour;
		const { el, az } = sunAngles(hour);
		const deg = el / D2R;
		const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
		const day = smooth(-4, 12, deg);
		const dusk = smooth(-8, 2, deg) * (1 - smooth(4, 18, deg));
		const top = new THREE.Color(0x05070f).lerp(new THREE.Color(0x3a74c4), day).lerp(new THREE.Color(0x35486f), dusk * 0.6);
		const low = new THREE.Color(0x0c1220).lerp(new THREE.Color(0xbcd4ea), day).lerp(new THREE.Color(0xf0a868), dusk * 0.85);
		const u = this.sky.material.uniforms;
		u.top.value.copy(top);
		u.low.value.copy(low);
		u.sunDir.value.copy(dir);
		u.glow.value.set(0xfff0d0).lerp(new THREE.Color(0xff9a50), dusk).multiplyScalar(smooth(-3, 1, deg));
		(this.scene.fog as THREE.Fog).color.copy(low);
		this.sun.color.set(0xfff6e6).lerp(new THREE.Color(0xff9d5c), dusk);
		this.sun.intensity = 3.1 * smooth(-1.5, 14, deg);
		this.sun.userData.dir = dir.y > 0.03 ? dir : new THREE.Vector3(dir.x, 0.03, dir.z).normalize();
		this.hemi.intensity = 0.16 + 1.15 * smooth(-7, 12, deg);
		this.hemi.color.copy(top).lerp(new THREE.Color(0xffffff), 0.45);
		this.hemi.groundColor.set(0x6b6a55).multiplyScalar(0.4 + 0.6 * day);
		this.night.value = 1 - smooth(-6, 3, deg);
		this.sun.castShadow = this.shadows && deg > 1;
	}

	setShadows(on: boolean) {
		this.shadows = on;
		this.setHour(this.hour);
	}
	setTrees(on: boolean) {
		this.treesGroup.visible = on;
	}
	setNames(on: boolean) {
		this.names = on;
	}

	/* ------------------------------------------------------------------ places */

	private makePlaces() {
		for (const place of this.man.places) {
			const el = document.createElement('button');
			el.type = 'button';
			el.className = 'ith-label';
			el.textContent = place.name;
			el.addEventListener('click', () => this.goTo(place.name));
			this.opt.labels.appendChild(el);
			const p = this.at(place);
			p.y += 34;
			this.labelEls.push({ el, p });
		}
	}

	places() {
		return this.man?.places.map((p) => p.name) ?? [];
	}

	/** Travel to a named place: a glide when flying (or at once, if asked), a step when walking. */
	goTo(name: string, atOnce = false) {
		const place = this.man.places.find((p) => p.name.toLowerCase() === name.toLowerCase());
		if (!place) return;
		const to = this.at(place);
		if (this.mode === 'walk') {
			const open = this.openNear(to.x, to.z);
			this.walkY = this.groundAt(open.x, open.z);
			this.camera.position.set(open.x, this.walkY + EYE, open.z);
			if (open.x !== to.x || open.z !== to.z) this.yaw = Math.atan2(-(to.x - open.x), -(to.z - open.z));
			return;
		}
		const dir = this.camera.position.clone().sub(this.controls.target);
		const d0 = dir.length();
		dir.normalize();
		if (dir.y < 0.42) dir.setY(0.42).normalize();
		if (atOnce) {
			this.flight = null;
			this.controls.target.copy(to);
			this.camera.position.copy(to).addScaledVector(dir, 420);
			return;
		}
		this.flight = { from: this.controls.target.clone(), to, dir, d0, d1: 420, t: 0 };
	}

	/* ------------------------------------------------------------------ moving */

	setMode(mode: 'fly' | 'walk') {
		if (mode === this.mode || !this.ready) return;
		this.flight = null;
		if (mode === 'walk') {
			const t = this.controls.target;
			const look = t.clone().sub(this.camera.position);
			this.yaw = Math.atan2(-look.x, -look.z);
			this.pitch = 0;
			const open = this.openNear(t.x, t.z);
			this.walkY = this.groundAt(open.x, open.z);
			this.camera.position.set(open.x, this.walkY + EYE, open.z);
			this.controls.enabled = false;
		} else {
			if (document.pointerLockElement === this.canvas) document.exitPointerLock();
			const p = this.camera.position;
			const ahead = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
			const t = p.clone().addScaledVector(ahead, 60);
			t.y = this.groundAt(t.x, t.z);
			this.controls.target.copy(t);
			this.camera.position.set(p.x - ahead.x * 90, t.y + 95, p.z - ahead.z * 90);
			this.controls.enabled = true;
		}
		this.mode = mode;
	}

	/** Touch screens have no keys: hold to walk forward. */
	setForward(on: boolean) {
		this.forward = on;
	}

	private listen() {
		const on = (t: EventTarget, type: string, f: (e: never) => void, o?: AddEventListenerOptions) => {
			t.addEventListener(type, f as EventListener, o);
			this.off.push(() => t.removeEventListener(type, f as EventListener, o));
		};
		const typing = (e: KeyboardEvent) => {
			const el = e.target as HTMLElement | null;
			return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
		};
		on(window, 'keydown', (e: KeyboardEvent) => {
			if (typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
			const k = e.key.toLowerCase();
			if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'shift', ' '].includes(k)) {
				this.keys.add(k);
				this.flight = null;
				if (k.startsWith('arrow') || k === ' ') e.preventDefault();
			}
		});
		on(window, 'keyup', (e: KeyboardEvent) => this.keys.delete(e.key.toLowerCase()));
		on(window, 'blur', () => this.keys.clear());
		on(document, 'pointerlockchange', () => (this.locked = document.pointerLockElement === this.canvas));
		on(this.canvas, 'click', () => {
			if (this.mode === 'walk' && !this.locked && matchMedia('(pointer: fine)').matches) this.canvas.requestPointerLock?.();
		});
		const turn = (dx: number, dy: number, k: number) => {
			this.yaw -= dx * k;
			this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - dy * k));
		};
		on(document, 'mousemove', (e: MouseEvent) => {
			if (this.mode === 'walk' && this.locked) turn(e.movementX, e.movementY, 0.0022);
		});
		on(this.canvas, 'pointerdown', (e: PointerEvent) => {
			if (this.mode === 'walk' && !this.locked) this.dragging = { id: e.pointerId, x: e.clientX, y: e.clientY };
		});
		on(window, 'pointermove', (e: PointerEvent) => {
			const d = this.dragging;
			if (!d || d.id !== e.pointerId || this.mode !== 'walk') return;
			turn(-(e.clientX - d.x), -(e.clientY - d.y), 0.005);
			d.x = e.clientX;
			d.y = e.clientY;
		});
		on(window, 'pointerup', () => (this.dragging = null));
		on(window, 'pointercancel', () => (this.dragging = null));
	}

	private resize() {
		const box = (this.canvas.parentElement ?? this.canvas).getBoundingClientRect();
		const w = Math.max(1, Math.round(box.width));
		const h = Math.max(1, Math.round(box.height));
		this.renderer.setSize(w, h, false);
		this.camera.aspect = w / h;
		this.camera.updateProjectionMatrix();
	}

	private tick() {
		const dt = Math.min(0.1, this.clock.getDelta());
		const cam = this.camera;
		const k = this.keys;
		const fwd = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0) + (this.forward ? 1 : 0);
		const side = (k.has('d') || k.has('arrowright') ? 1 : 0) - (k.has('a') || k.has('arrowleft') ? 1 : 0);
		const spin = (k.has('e') ? 1 : 0) - (k.has('q') ? 1 : 0);
		let focus: THREE.Vector3;

		if (this.mode === 'walk') {
			this.yaw -= spin * dt * 1.4;
			const speed = (k.has('shift') ? 28 : 5.5) * dt;
			const sin = Math.sin(this.yaw);
			const cos = Math.cos(this.yaw);
			const dx = (-sin * fwd + cos * side) * speed;
			const dz = (-cos * fwd - sin * side) * speed;
			const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.3));
			for (let i = 0; i < steps; i++) this.step(dx / steps, dz / steps);
			const m = this.man;
			cam.position.x = Math.max(m.x0 - m.ox + 5, Math.min(m.x1 - m.ox - 5, cam.position.x));
			cam.position.z = Math.max(-(m.y1 - m.oy) + 5, Math.min(-(m.y0 - m.oy) - 5, cam.position.z));
			const g = this.footing(cam.position.x, cam.position.z, this.walkY);
			this.walkY += (g - this.walkY) * Math.min(1, dt * 12);
			cam.position.y = this.walkY + EYE;
			cam.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
			focus = cam.position;
		} else {
			const t = this.controls.target;
			const f = this.flight;
			if (f) {
				f.t = Math.min(1, f.t + dt / 1.5);
				const e = f.t * f.t * (3 - 2 * f.t);
				t.lerpVectors(f.from, f.to, e);
				const d = f.d0 + (f.d1 - f.d0) * e + Math.sin(e * Math.PI) * Math.min(1500, f.from.distanceTo(f.to) * 0.25);
				cam.position.copy(t).addScaledVector(f.dir, d);
				if (f.t >= 1) this.flight = null;
			} else if (fwd || side || spin) {
				const dist = cam.position.distanceTo(t);
				const look = t.clone().sub(cam.position).setY(0).normalize();
				const right = new THREE.Vector3(-look.z, 0, look.x);
				const step = Math.max(12, dist * 0.9) * (k.has('shift') ? 3 : 1) * dt;
				const move = look.multiplyScalar(fwd * step).addScaledVector(right, side * step);
				t.add(move);
				cam.position.add(move);
				if (spin) {
					const a = -spin * dt * 1.2;
					const o = cam.position.clone().sub(t).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
					cam.position.copy(t).add(o);
				}
			}
			this.controls.update();
			// the point you turn about rides the ground, and the camera never goes under it
			const lift = this.groundAt(t.x, t.z) - t.y;
			t.y += lift;
			cam.position.y += lift;
			const floor = this.groundAt(cam.position.x, cam.position.z) + 2;
			if (cam.position.y < floor) cam.position.y = floor;
			cam.lookAt(t);
			focus = t;
		}

		const above = cam.position.y - this.groundAt(cam.position.x, cam.position.z);
		cam.near = Math.min(40, Math.max(0.2, above * 0.04));
		cam.far = 80000;
		cam.updateProjectionMatrix();
		this.sky.position.copy(cam.position);
		const reach = this.mode === 'walk' ? 180 : Math.min(900, Math.max(160, cam.position.distanceTo(focus) * 0.9));
		const sc = this.sun.shadow.camera;
		if (Math.abs(sc.right - reach) > reach * 0.15) {
			sc.left = sc.bottom = -reach;
			sc.right = sc.top = reach;
			sc.updateProjectionMatrix();
		}
		this.sun.target.position.copy(focus);
		this.sun.position.copy(focus).addScaledVector(this.sun.userData.dir as THREE.Vector3, 3000);

		const now = performance.now();
		if (now - this.lastStream > 200) {
			this.lastStream = now;
			this.stream(focus, above);
		}
		this.placeLabels();
		this.renderer.render(this.scene, cam);
		if (now - this.lastStatus > 250) {
			this.lastStatus = now;
			this.opt.status({
				ready: this.ready,
				buildings: this.bldDone,
				buildingsTotal: this.bldTotal,
				trees: this.treeCount,
				elev: Math.round(this.groundAt(focus.x, focus.z) + this.man.z0),
				mode: this.mode,
				locked: this.locked
			});
		}
	}

	/** What to fetch and what to show finer, by distance from where you are looking. */
	private stream(focus: THREE.Vector3, above: number) {
		const cam = this.camera.position;
		for (const t of this.tiles) t.dist = Math.min(Math.hypot(t.cx - focus.x, t.cz - focus.z), Math.hypot(t.cx - cam.x, t.cz - cam.z));
		const near = [...this.tiles].sort((a, b) => a.dist - b.dist);
		// photographs: the full one near, the small shared one far; never more than a budget of pixels
		const reach = Math.max(1500, Math.min(9000, above * 3.2));
		for (const t of near) {
			if (this.loadingTex >= 6) break;
			if (t.tex !== 'atlas' || t.dist > reach) continue;
			if (this.texBudget + t.px * t.px > this.texCap) {
				// full: the farthest photograph gives way, if it is well beyond this one
				const far = near.findLast((o) => o.tex === 'full');
				if (!far || far.dist < t.dist * 1.6 + 400) break;
				far.ground.material.map?.dispose();
				far.ground.material.map = this.atlasFor(far.col, far.row);
				far.ground.material.needsUpdate = true;
				far.tex = 'atlas';
				this.texBudget -= far.px * far.px;
				continue;
			}
			t.tex = 'loading';
			this.loadingTex++;
			this.loader.load(
				`${this.opt.base}/tex/${t.key}.jpg`,
				(tex) => {
					this.loadingTex--;
					if (this.dead) return tex.dispose();
					tex.colorSpace = THREE.SRGBColorSpace;
					tex.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
					t.ground.material.map?.dispose();
					t.ground.material.map = tex;
					t.ground.material.needsUpdate = true;
					t.tex = 'full';
					this.texBudget += t.px * t.px;
				},
				undefined,
				() => {
					this.loadingTex--;
					t.tex = 'atlas';
				}
			);
		}
		// buildings: nearest first, until all are in
		for (const t of near) {
			if (this.loadingBld >= 4) break;
			if (t.bldState === 'wait') void this.loadBuildings(t);
		}
		// trees: a fuller shape near, a plainer one far
		for (const t of this.tiles) {
			if (!t.trees.length) continue;
			const lod = t.dist < 650 ? 0 : t.dist < 2600 ? 1 : 2;
			if (lod === t.lod) continue;
			t.lod = lod;
			for (const mesh of t.trees) {
				mesh.geometry = (mesh.userData.kind ? this.treeGeo.pine : this.treeGeo.leaf)[lod];
				mesh.castShadow = lod < 2;
			}
		}
	}

	private placeLabels() {
		const v = new THREE.Vector3();
		const w = this.canvas.clientWidth;
		const h = this.canvas.clientHeight;
		const taken: { x: number; y: number; half: number }[] = [];
		// nearest first, and a name gives way where a nearer one already stands
		const order = this.labelEls.map((l) => ({ l, d: l.p.distanceTo(this.camera.position) })).sort((a, b) => a.d - b.d);
		for (const { l, d } of order) {
			const { el, p } = l;
			v.copy(p).project(this.camera);
			let show = this.names && v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && d < (this.mode === 'walk' ? 700 : 7000);
			const x = ((v.x + 1) / 2) * w;
			const y = ((1 - v.y) / 2) * h;
			const half = (el.textContent?.length ?? 8) * 3.6 + 12;
			if (show && taken.some((t) => Math.abs(t.y - y) < 24 && Math.abs(t.x - x) < t.half + half)) show = false;
			el.style.display = show ? '' : 'none';
			if (show) {
				taken.push({ x, y, half });
				el.style.transform = `translate(-50%, -100%) translate(${x}px, ${y}px)`;
				el.style.opacity = String(d > 5000 ? 1 - (d - 5000) / 2000 : 1);
			}
		}
	}

	dispose() {
		this.dead = true;
		cancelAnimationFrame(this.raf);
		this.ro.disconnect();
		this.off.forEach((f) => f());
		this.controls.dispose();
		if (document.pointerLockElement === this.canvas) document.exitPointerLock();
		this.scene.traverse((o) => {
			const mesh = o as THREE.Mesh;
			mesh.geometry?.dispose?.();
			const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
			for (const m of mats) {
				(m as THREE.MeshLambertMaterial).map?.dispose?.();
				m.dispose();
			}
		});
		this.atlas?.dispose();
		this.labelEls.forEach(({ el }) => el.remove());
		this.renderer.dispose();
	}
}
