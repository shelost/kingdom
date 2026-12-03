import * as THREE from 'three';
import { groundMaterial, painted, rng, speckle } from '../world/kit';
import { castMats } from '../cast/kits';
import { jumongQuiver } from '$lib/stage/build/relicModels';
import { JUMP_TOP, STRETCHES, type Course, type Obstacle, type Pickup } from './run';

/**
 * The road from Buyeo to the river, as pictures: the ground, the four stretches and what stands
 * beside them, the things on the road, the grain and the quivers, and the river with its bridge of
 * turtles. Nothing here decides anything: `run.ts` has the rules and `game.ts` says what happened.
 *
 * The road runs along +z, one metre of the course to one metre of the world. A rider facing +z has
 * the world's +x on his left, so lanes (which count to his right) are mirrored: see `laneX`.
 */

export const LANE_W = 2.8;
export const ROAD_W = 10.4;
/** Where a lane coordinate (-1 left, 0, 1 right, or anything between) is in the world. */
export const laneX = (lane: number) => -lane * LANE_W;
/** Where the water begins, how wide the river is, and how high it lies. */
export const RIVER_Z = 1518;
export const RIVER_W = 48;
export const WATER_Y = -0.22;
/** The height of a turtle's back when it has risen: what a horse crossing stands on. */
export const BRIDGE_Y = 0.07;

const CHUNK = 150;
const TAU = Math.PI * 2;
const GRAINS = ['#f1ead2', '#dcb45c', '#8aa650', '#f0cf4e', '#b85a3c'];

export type Scenery = {
	group: THREE.Group;
	/** Once a frame: `d` is how far along the rider is, `t` the clock. */
	/** `d` is where the rider is; `back` is how far behind him is still drawn (more when the camera looks back). */
	update(dt: number, t: number, d: number, back?: number): void;
	/** A pickup was gathered. */
	take(p: Pickup): void;
	/** Something on the road was struck. */
	knock(o: Obstacle): void;
	/** Where a pickup hangs, in the world. */
	pickupAt(p: Pickup, out: THREE.Vector3): THREE.Vector3;
	/** The turtles: 0 none, rising to 1 as far as `reach` metres from the near bank; they sink again behind `gone`. */
	bridge(reach: number, gone: number): void;
	/** Where the nth turtle of the bridge is, for a splash; null past the last. */
	turtleAt(n: number, out: THREE.Vector3): THREE.Vector3 | null;
	readonly turtles: number;
	dispose(): void;
};

/** One of many: where it is, its colour, and (once built) which mesh and place in it are its own. */
type Item = { z: number; m: THREE.Matrix4; c?: THREE.Color; im?: THREE.InstancedMesh; i?: number };

export function buildScenery(scene: THREE.Scene, course: Course, low: boolean): Scenery {
	const group = new THREE.Group();
	group.name = 'road';
	scene.add(group);
	const own: (THREE.BufferGeometry | THREE.Material | THREE.Texture)[] = [];
	const keep = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
		own.push(x);
		return x;
	};
	const r = rng(course.seed * 7 + 3);
	const dummy = new THREE.Object3D();
	const at = (x: number, y: number, z: number, ry = 0, sx = 1, sy = sx, sz = sx, rx = 0, rz = 0): THREE.Matrix4 => {
		dummy.position.set(x, y, z);
		dummy.rotation.set(rx, ry, rz);
		dummy.scale.set(sx, sy, sz);
		dummy.updateMatrix();
		return dummy.matrix.clone();
	};
	const std = (color: string, rough = 0.9, o: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness: rough, ...o }));
	/** What stands at one place on the road and is drawn only while the rider is near it: past the haze, or far behind, it is switched off. */
	const spans: { o: THREE.Object3D; z0: number; z1: number; on: boolean }[] = [];
	const near = (o: THREE.Object3D, z0: number, z1 = z0) => {
		spans.push({ o, z0, z1, on: true });
	};
	/** Many of one thing, cut into lengths of road so what is behind the camera or lost in the haze is not drawn. */
	const many = (geo: THREE.BufferGeometry, mat: THREE.Material, list: Item[], shadow = true): THREE.InstancedMesh[] => {
		const by = new Map<number, Item[]>();
		for (const it of list) {
			const k = Math.floor(it.z / CHUNK);
			let a = by.get(k);
			if (!a) by.set(k, (a = []));
			a.push(it);
		}
		const out: THREE.InstancedMesh[] = [];
		for (const [k, items] of by) {
			const im = new THREE.InstancedMesh(geo, mat, items.length);
			near(im, k * CHUNK, (k + 1) * CHUNK);
			items.forEach((it, i) => {
				im.setMatrixAt(i, it.m);
				if (it.c) im.setColorAt(i, it.c);
				it.im = im;
				it.i = i;
			});
			im.castShadow = shadow;
			im.receiveShadow = true;
			im.instanceMatrix.needsUpdate = true;
			if (im.instanceColor) im.instanceColor.needsUpdate = true;
			im.computeBoundingSphere();
			group.add(im);
			out.push(im);
		}
		return out;
	};
	const one = (geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = group, shadow = true): THREE.Mesh => {
		const m = new THREE.Mesh(geo, mat);
		m.castShadow = shadow;
		m.receiveShadow = true;
		parent.add(m);
		return m;
	};
	const tint = (base: string, vary = 0.12) => {
		const c = new THREE.Color(base);
		const k = 1 - vary + r() * vary * 2;
		return c.multiplyScalar(k);
	};
	const [ROADS, PLAIN, PINES, BANK] = STRETCHES;
	const side = () => (r() < 0.5 ? -1 : 1);
	/** A place off the road: nearer the road more often than far from it. */
	const off = (near: number, far: number) => side() * (ROAD_W / 2 + near + r() * r() * (far - near));

	/* ---------------------------------------------------------- the ground */

	// grass as far as the haze, carried along under the rider a whole tile at a time so its grain never swims
	const TILE = 8;
	const GRASS_D = 336;
	const grassMap = () =>
		keep(
			painted(256, (g, s) => {
				// steppe grass in early summer: paler and drier than a lawn
				g.fillStyle = '#93a862';
				g.fillRect(0, 0, s, s);
				speckle(g, s, 2600, '#c6d08c', '#6c8748', 2.4, 3);
				g.strokeStyle = 'rgba(214,224,150,0.26)';
				g.lineWidth = 1;
				for (let i = 0; i < 700; i++) {
					const x = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * s;
					const y = ((Math.sin(i * 78.233) * 43758.5453) % 1) * s;
					g.beginPath();
					g.moveTo(Math.abs(x), Math.abs(y));
					g.lineTo(Math.abs(x) + ((i % 5) - 2), Math.abs(y) - 3 - (i % 4));
					g.stroke();
				}
			})
		);
	const grassOf = (w: number, d: number) => {
		const map = grassMap();
		map.repeat.set(w / TILE, d / TILE);
		const m = new THREE.Mesh(keep(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ map, roughness: 1 })));
		m.receiveShadow = true;
		return m;
	};
	const grass = grassOf(480, GRASS_D);
	group.add(grass);
	const GRASS_END = 1512;

	// the road: packed earth worn by hooves, with ragged edges the grass shows through, and a path down each lane
	const roadMap = keep(
		painted(512, (g, s) => {
			g.clearRect(0, 0, s, s);
			const edge = s * 0.055;
			g.fillStyle = '#d6c19c';
			g.fillRect(edge, 0, s - edge * 2, s);
			const thrice = (y: number, draw: (y: number) => void) => {
				draw(y);
				draw(y - s);
				draw(y + s);
			};
			const h = (i: number) => {
				const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
				return v - Math.floor(v);
			};
			for (let i = 0; i < 150; i++) {
				const left = i % 2 === 0;
				const x = (left ? edge : s - edge) + (h(i) - 0.5) * 16;
				thrice(h(i * 3) * s, (y) => {
					g.beginPath();
					g.arc(x, y, 5 + h(i * 7) * 13, 0, 7);
					g.fill();
				});
			}
			speckle(g, s, 3400, '#e6d3ae', '#7c6648', 2.6, 5);
			// the three paths: darker where hooves have gone, and the prints themselves
			for (const lane of [-1, 0, 1]) {
				const x = s / 2 + (lane * LANE_W * s) / ROAD_W;
				const grad = g.createLinearGradient(x - 46, 0, x + 46, 0);
				grad.addColorStop(0, 'rgba(96,74,48,0)');
				grad.addColorStop(0.5, 'rgba(96,74,48,0.17)');
				grad.addColorStop(1, 'rgba(96,74,48,0)');
				g.fillStyle = grad;
				g.fillRect(x - 46, 0, 92, s);
				g.fillStyle = 'rgba(70,52,34,0.26)';
				for (let i = 0; i < 26; i++) {
					const px = x + (h(i * 11 + lane * 5) - 0.5) * 44;
					thrice(h(i * 17 + lane * 3) * s, (y) => {
						g.beginPath();
						g.ellipse(px, y, 4.5, 6, 0, 0, 7);
						g.fill();
					});
				}
			}
			// stones, and pale streaks across the way that go by underfoot
			for (let i = 0; i < 46; i++) {
				g.fillStyle = h(i * 5) > 0.5 ? 'rgba(236,224,196,0.55)' : 'rgba(92,80,66,0.5)';
				const x = edge + 10 + h(i * 9) * (s - edge * 2 - 20);
				thrice(h(i * 13) * s, (y) => {
					g.beginPath();
					g.ellipse(x, y, 2.5 + h(i) * 4.5, 2 + h(i * 2) * 3, h(i * 4) * 3, 0, 7);
					g.fill();
				});
			}
			for (let i = 0; i < 7; i++) {
				g.fillStyle = i % 2 ? 'rgba(232,216,184,0.2)' : 'rgba(104,84,58,0.2)';
				thrice(h(i * 23) * s, (y) => g.fillRect(edge + 8, y, s - edge * 2 - 16, 6 + h(i * 3) * 16));
			}
		})
	);
	const ROAD_FROM = -46;
	const ROAD_TO = 1513;
	const roadLen = ROAD_TO - ROAD_FROM;
	roadMap.repeat.set(1, roadLen / ROAD_W);
	const roadGeo = keep(new THREE.PlaneGeometry(ROAD_W, roadLen, 1, Math.ceil(roadLen / 12)).rotateX(-Math.PI / 2).translate(0, 0.03, (ROAD_FROM + ROAD_TO) / 2));
	{
		// the earth changes with the country: pale by the palace, brown in the grass, dark under the pines, sand at the river
		const tones: [number, THREE.Color][] = [
			[ROADS.from - 60, new THREE.Color('#f2e6cc')],
			[ROADS.to - 30, new THREE.Color('#f2e6cc')],
			[PLAIN.from + 30, new THREE.Color('#d2b98f')],
			[PLAIN.to - 30, new THREE.Color('#d2b98f')],
			[PINES.from + 30, new THREE.Color('#a98d6c')],
			[PINES.to - 30, new THREE.Color('#a98d6c')],
			[BANK.from + 40, new THREE.Color('#efe2bf')],
			[BANK.to + 60, new THREE.Color('#f4ead0')]
		];
		const p = roadGeo.attributes.position;
		const col = new Float32Array(p.count * 3);
		const c = new THREE.Color();
		for (let i = 0; i < p.count; i++) {
			const z = p.getZ(i);
			let k = 0;
			while (k < tones.length - 2 && z > tones[k + 1][0]) k++;
			const a = tones[k];
			const b = tones[k + 1];
			c.copy(a[1]).lerp(b[1], THREE.MathUtils.clamp((z - a[0]) / (b[0] - a[0]), 0, 1));
			col[i * 3] = c.r;
			col[i * 3 + 1] = c.g;
			col[i * 3 + 2] = c.b;
		}
		roadGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
	}
	const road = one(roadGeo, keep(new THREE.MeshStandardMaterial({ map: roadMap, vertexColors: true, roughness: 1, transparent: true, depthWrite: false })), group, false);
	road.renderOrder = 1;

	// far hills that keep their distance: pale shapes above the haze, lower toward the south where the river is
	const hills = new THREE.Group();
	group.add(hills);
	{
		const geo = keep(new THREE.SphereGeometry(1, 18, 8, 0, TAU, 0, Math.PI / 2));
		const near = keep(new THREE.MeshBasicMaterial({ color: '#9f9fb6', fog: false }));
		const far = keep(new THREE.MeshBasicMaterial({ color: '#bdb8c8', fog: false }));
		const hr = rng(course.seed + 91);
		for (let i = 0; i < 16; i++) {
			const a = (i / 16) * TAU + hr() * 0.25;
			// nothing tall dead ahead: the land opens to the river
			const ahead = Math.max(0, Math.cos(a));
			const dist = 520 + hr() * 160;
			const m = new THREE.Mesh(geo, i % 2 ? near : far);
			m.position.set(Math.sin(a) * dist, -4, Math.cos(a) * dist);
			m.scale.set(150 + hr() * 150, (46 + hr() * 70) * (1 - ahead * 0.72), 110 + hr() * 90);
			m.rotation.y = hr() * 3;
			hills.add(m);
		}
	}

	/* ---------------------------------------------------------- the palace road */

	const wood = std('#6e5138', 0.85);
	const darkWood = std('#4a3626', 0.85);
	const straw = std('#c9a858', 1);
	const clay = std('#cdb590', 1);
	const white = std('#f1ece0', 0.8, { side: THREE.DoubleSide, emissive: '#8f8a80' });
	const tile = std('#4f5560', 0.7);
	{
		// the walls of Buyeo behind him, and the gate he has just come out of
		const wallZ = -44;
		const wallGeo = keep(new THREE.BoxGeometry(1, 1, 1));
		for (const s of [-1, 1]) {
			const w = one(wallGeo, clay);
			w.scale.set(120, 6.2, 3.2);
			w.position.set(s * (60 + 3.6), 3.1, wallZ);
			const cap = one(wallGeo, tile);
			cap.scale.set(120, 0.5, 4.2);
			cap.position.set(s * (60 + 3.6), 6.4, wallZ);
			const post = one(wallGeo, darkWood);
			post.scale.set(0.7, 7.6, 3.6);
			post.position.set(s * 3.6, 3.8, wallZ);
		}
		const lintel = one(wallGeo, darkWood);
		lintel.scale.set(9, 0.8, 3.6);
		lintel.position.set(0, 7.2, wallZ);
		const loft = one(wallGeo, std('#8a2a22', 0.8));
		loft.scale.set(11, 2.6, 4.4);
		loft.position.set(0, 8.9, wallZ);
		const roofGeo = keep(new THREE.ConeGeometry(1, 1, 4).rotateY(Math.PI / 4));
		const roof = one(roofGeo, tile);
		roof.scale.set(11, 2.6, 5.4);
		roof.position.set(0, 11.5, wallZ);

		// a fence of posts and rails either side, and white pennants on tall poles
		const posts: Item[] = [];
		const poles: Item[] = [];
		const flags: Item[] = [];
		for (let z = -40; z < ROADS.to - 6; z += 4) {
			for (const s of [-1, 1]) posts.push({ z, m: at(s * (ROAD_W / 2 + 0.55), 0.62, z, 0, 1, 1 + (r() - 0.5) * 0.12, 1, 0, (r() - 0.5) * 0.08) });
		}
		for (let z = 14; z < ROADS.to - 20; z += 34) {
			for (const s of [-1, 1]) {
				const x = s * (ROAD_W / 2 + 1.3);
				poles.push({ z, m: at(x, 2.5, z) });
				flags.push({ z, m: at(x - s * 0.02, 4.0, z - 0.42, 0, 1, 1, 1, 0, 0) });
			}
		}
		many(keep(new THREE.CylinderGeometry(0.08, 0.1, 1.24, 6)), wood, posts);
		many(keep(new THREE.CylinderGeometry(0.045, 0.06, 5, 6)), darkWood, poles);
		many(keep(new THREE.PlaneGeometry(0.8, 1.7).rotateY(Math.PI / 2)), white, flags, false);
		const railGeo = keep(new THREE.BoxGeometry(0.06, 0.07, ROADS.to + 34));
		for (const s of [-1, 1]) {
			for (const y of [0.55, 1.02]) {
				const rail = one(railGeo, wood);
				rail.position.set(s * (ROAD_W / 2 + 0.55), y, (ROADS.to - 46) / 2);
			}
		}

		// thatched houses and ricks beyond the fence
		const walls: Item[] = [];
		const thatch: Item[] = [];
		const ricks: Item[] = [];
		for (let i = 0; i < 20; i++) {
			const z = -20 + r() * (ROADS.to + 30);
			const x = side() * (ROAD_W / 2 + 7 + r() * 30);
			const s = 0.85 + r() * 0.5;
			walls.push({ z, m: at(x, 0.95 * s, z, r() * 3, 2.3 * s, 1.9 * s, 2.3 * s) });
			thatch.push({ z, m: at(x, (1.9 + 1.0) * s, z, r() * 3, 3.2 * s, 2.0 * s, 3.2 * s) });
			if (i % 2) ricks.push({ z: z + 5, m: at(x + (r() - 0.5) * 9, 0.9, z + 5, 0, 1.2 + r() * 0.5, 1.8 + r() * 0.5, 1.2 + r() * 0.5) });
		}
		many(keep(new THREE.CylinderGeometry(1, 1, 1, 10)), clay, walls);
		const cone = keep(new THREE.ConeGeometry(1, 1, 10));
		many(cone, straw, thatch);
		many(cone, straw, ricks);
	}

	/* ---------------------------------------------------------- the plain */

	const rockGeo = keep(new THREE.DodecahedronGeometry(1, 0));
	const stone = keep(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }));
	const tuftGeo = keep(new THREE.IcosahedronGeometry(1, 0).scale(0.6, 0.34, 0.6).translate(0, 0.12, 0));
	const leaf = keep(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }));
	const blobGeo = keep(new THREE.IcosahedronGeometry(1, 1));
	const trunkGeo = keep(new THREE.CylinderGeometry(0.62, 1, 1, 7).translate(0, 0.5, 0));
	const bark = keep(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1 }));
	{
		const tufts: Item[] = [];
		const stones: Item[] = [];
		const trunks: Item[] = [];
		const crowns: Item[] = [];
		const from = ROADS.to - 30;
		const to = PINES.from + 20;
		for (let i = 0; i < (low ? 380 : 640); i++) {
			const z = from + r() * (to - from);
			tufts.push({ z, m: at(off(0.2, 34), 0, z, r() * 6, 0.7 + r() * 0.9, 0.6 + r() * 1.1), c: tint(r() < 0.3 ? '#c9c06a' : '#7da050', 0.2) });
		}
		for (let i = 0; i < 70; i++) {
			const z = from + r() * (to - from);
			const s = 0.3 + r() * r() * 1.5;
			stones.push({ z, m: at(off(0.8, 46), s * 0.3, z, r() * 6, s * 1.2, s * 0.8, s, r(), r()), c: tint('#8f8c86', 0.14) });
		}
		for (let i = 0; i < 26; i++) {
			const z = from + 20 + r() * (to - from - 20);
			const x = off(5, 60);
			const h = 3.2 + r() * 2.6;
			trunks.push({ z, m: at(x, 0, z, r() * 6, 0.3, h, 0.3, 0, (r() - 0.5) * 0.12), c: tint('#5a4332') });
			for (let k = 0; k < 3; k++) {
				const s = 1.5 + r() * 1.4;
				crowns.push({ z, m: at(x + (r() - 0.5) * 2.2, h + (r() - 0.3) * 1.6, z + (r() - 0.5) * 2.2, r() * 6, s, s * 0.82, s), c: tint(r() < 0.5 ? '#557f3c' : '#6b9146', 0.14) });
			}
		}
		many(tuftGeo, leaf, tufts, false);
		many(rockGeo, stone, stones);
		many(trunkGeo, bark, trunks);
		many(blobGeo, leaf, crowns);

		// spirit poles where the fields end: a bird of wood on a tall post, set to watch the road
		const poleGeo = keep(new THREE.CylinderGeometry(0.05, 0.08, 5.4, 6).translate(0, 2.7, 0));
		const birdGeo = keep(new THREE.ConeGeometry(0.11, 0.62, 5).rotateX(Math.PI / 2).translate(0, 5.5, 0.05));
		[-1, 1, -1].forEach((s, i) => {
			const g = new THREE.Group();
			g.position.set(s * (ROAD_W / 2 + 1.9 + i * 0.5), 0, PLAIN.from + 6 + i * 7);
			g.rotation.z = (r() - 0.5) * 0.06;
			one(poleGeo, darkWood, g);
			one(birdGeo, darkWood, g);
			group.add(g);
			near(g, g.position.z);
		});
	}

	/* ---------------------------------------------------------- the pines */

	{
		// the red pine: a bare leaning trunk the colour of rust, and flat pads of needles at the top
		const trunks: Item[] = [];
		const pads: Item[] = [];
		const ferns: Item[] = [];
		const from = PINES.from - 46;
		const to = PINES.to + 34;
		const step = low ? 4.6 : 3.1;
		for (let z = from; z < to; z += step) {
			// thin at the edges of the wood, thick in the middle
			const thick = Math.min(1, (z - from) / 70, (to - z) / 60);
			for (const s of [-1, 1]) {
				if (r() > 0.35 + thick * 0.65) continue;
				const x = s * (ROAD_W / 2 + 1.1 + r() * r() * 42);
				const zz = z + (r() - 0.5) * step;
				const h = 6.5 + r() * 5;
				const leanZ = (r() - 0.5) * 0.22;
				const leanX = (r() - 0.5) * 0.16;
				trunks.push({ z: zz, m: at(x, 0, zz, r() * 6, 0.3 + r() * 0.1, h, 0.3 + r() * 0.1, leanX, leanZ), c: tint('#8c4a32', 0.16) });
				const tx = x - Math.sin(leanZ) * h;
				const tz = zz + Math.sin(leanX) * h;
				for (let k = 0; k < 3; k++) {
					const w = 2.1 + r() * 1.5 - k * 0.35;
					pads.push({ z: zz, m: at(tx + (r() - 0.5) * 2.6, h * (0.8 + k * 0.1) + r() * 0.5, tz + (r() - 0.5) * 2.6, r() * 6, w, 0.42 + r() * 0.25, w * (0.75 + r() * 0.3)), c: tint('#2f5c3c', 0.18) });
				}
				if (r() < 0.6) ferns.push({ z: zz + 1.5, m: at(x + (r() - 0.5) * 3, 0.1, zz + 1.5, r() * 6, 0.6 + r() * 0.7, 0.3 + r() * 0.25, 0.6 + r() * 0.7), c: tint('#4f7a3e', 0.2) });
			}
		}
		many(trunkGeo, bark, trunks);
		many(blobGeo, leaf, pads);
		many(blobGeo, leaf, ferns, false);
	}

	/* ---------------------------------------------------------- the bank and the river */

	const turtleN = Math.ceil((RIVER_W + 2) / 1.5);
	const shells = new THREE.InstancedMesh(
		keep(new THREE.SphereGeometry(1, 14, 8)),
		keep(
			new THREE.MeshStandardMaterial({
				roughness: 0.55,
				map: keep(
					painted(128, (g, s) => {
						// scutes: dark plates with paler seams, a ring of small ones round the rim
						g.fillStyle = '#3e4a2c';
						g.fillRect(0, 0, s, s);
						g.strokeStyle = '#8a9558';
						g.lineWidth = 3;
						for (let j = 0; j < 4; j++) {
							for (let i = 0; i < 8; i++) {
								const x = (i + (j % 2) * 0.5) * (s / 8);
								const y = j * (s / 4);
								g.strokeRect(x + 2, y + 2, s / 8 - 4, s / 4 - 4);
							}
						}
					})
				)
			})
		),
		turtleN * 2
	);
	const heads = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, 8, 6)), std('#5a6a3a', 0.6), turtleN * 2);
	const water = one(keep(new THREE.PlaneGeometry(900, RIVER_W + 12).rotateX(-Math.PI / 2)), keep(groundMaterial('water', 900, 14)), group, false);
	{
		const wm = water.material as THREE.MeshStandardMaterial;
		keep(wm.map!);
		wm.map!.repeat.set(900 / 14, (RIVER_W + 12) / 14);
		wm.color.set('#bfe0ea');
		water.position.set(0, WATER_Y, RIVER_Z + RIVER_W / 2);

		// sand going down into the water on this side, and coming up out of it on the other
		const sand = keep(groundMaterial('sand', 900, 7));
		keep(sand.map!);
		sand.map!.repeat.set(900 / 7, 4);
		const slope = (z0: number, z1: number, y0: number, y1: number) => {
			const geo = keep(new THREE.PlaneGeometry(900, Math.abs(z1 - z0), 1, 1).rotateX(-Math.PI / 2));
			const p = geo.attributes.position;
			for (let i = 0; i < p.count; i++) {
				const k = (p.getZ(i) + Math.abs(z1 - z0) / 2) / Math.abs(z1 - z0);
				p.setY(i, y0 + (y1 - y0) * k);
			}
			geo.computeVertexNormals();
			const m = one(geo, sand, group, false);
			m.position.z = (z0 + z1) / 2;
			return m;
		};
		slope(GRASS_END - 22, GRASS_END, 0.012, 0.012);
		slope(GRASS_END, GRASS_END + 16, 0.012, -0.6);
		const farZ = RIVER_Z + RIVER_W;
		slope(farZ - 8, farZ + 6, -0.6, 0.012);
		slope(farZ + 6, farZ + 30, 0.012, 0.012);
		const farGrass = grassOf(900, 400);
		farGrass.position.set(0, 0, farZ + 30 + 200);
		group.add(farGrass);

		// reeds on both shores, thick at the water
		const reeds: Item[] = [];
		const reedGeo = keep(new THREE.ConeGeometry(0.06, 1, 4).translate(0, 0.5, 0));
		const clump = (x: number, z: number, n: number) => {
			for (let i = 0; i < n; i++) {
				const zz = z + (r() - 0.5) * 1.6;
				reeds.push({ z: zz, m: at(x + (r() - 0.5) * 1.6, -0.1, zz, r() * 6, 1, 1.4 + r() * 1.3, 1, (r() - 0.5) * 0.3, (r() - 0.5) * 0.3), c: tint(r() < 0.4 ? '#c8b877' : '#8aa35a', 0.16) });
			}
		};
		for (let i = 0; i < (low ? 90 : 150); i++) {
			const far = r() < 0.36;
			const z = far ? farZ - 4 + r() * 16 : r() < 0.6 ? RIVER_Z - 7 + r() * 8 : BANK.from + r() * (RIVER_Z - BANK.from);
			let x = (r() - 0.5) * 150;
			// keep the way down to the water clear
			if (Math.abs(x) < ROAD_W / 2 + 1.5) x = Math.sign(x || 1) * (ROAD_W / 2 + 1.5 + r() * 6);
			clump(x, z, 5 + Math.floor(r() * 5));
		}
		many(reedGeo, leaf, reeds, false);
		const pebbles: Item[] = [];
		for (let i = 0; i < 120; i++) {
			const z = GRASS_END - 20 + r() * 26;
			const s = 0.1 + r() * 0.26;
			pebbles.push({ z, m: at((r() - 0.5) * 120, 0.02, z, r() * 6, s * 1.3, s * 0.5, s), c: tint('#a09a90', 0.2) });
		}
		many(rockGeo, stone, pebbles, false);
		// trees on the far side: the country he is riding into
		const trunks: Item[] = [];
		const crowns: Item[] = [];
		for (let i = 0; i < 30; i++) {
			const z = farZ + 22 + r() * 150;
			const x = (r() - 0.5) * 260;
			if (Math.abs(x) < 9) continue;
			const h = 3.5 + r() * 3;
			trunks.push({ z, m: at(x, 0, z, 0, 0.3, h, 0.3), c: tint('#5a4332') });
			for (let k = 0; k < 3; k++) {
				const s = 1.7 + r() * 1.5;
				crowns.push({ z, m: at(x + (r() - 0.5) * 2.4, h + (r() - 0.3) * 1.6, z + (r() - 0.5) * 2.4, r() * 6, s, s * 0.82, s), c: tint('#5c8742', 0.16) });
			}
		}
		many(trunkGeo, bark, trunks);
		many(blobGeo, leaf, crowns);

		shells.castShadow = true;
		shells.receiveShadow = true;
		shells.frustumCulled = false;
		heads.frustumCulled = false;
		group.add(shells, heads);
	}
	// the bridge: two files of turtles shell to shell, each a little out of line as living things are
	const turtle: { x: number; z: number; yaw: number; s: number; up: number }[] = [];
	for (let i = 0; i < turtleN; i++) {
		for (const s of [-1, 1]) {
			turtle.push({ x: s * 0.86 + (r() - 0.5) * 0.3, z: RIVER_Z - 0.4 + i * 1.5 + (s > 0 ? 0.75 : 0) + (r() - 0.5) * 0.2, yaw: (r() - 0.5) * 0.7 + (s > 0 ? 0.3 : -0.3), s: 0.92 + r() * 0.2, up: 0 });
		}
	}
	let bridgeReach = -2;
	let bridgeGone = -1;
	const placeTurtles = (dt: number, t: number) => {
		for (let i = 0; i < turtle.length; i++) {
			const u = turtle[i];
			const along = u.z - RIVER_Z;
			const want = bridgeReach > along && along > bridgeGone ? 1 : 0;
			u.up += (want - u.up) * Math.min(1, dt * (want ? 5 : 2.4));
			const e = u.up * u.up * (3 - 2 * u.up);
			const y = THREE.MathUtils.lerp(-1.3, BRIDGE_Y - 0.36 * u.s, e) + Math.sin(t * 2.1 + i) * 0.015 * e;
			dummy.position.set(u.x, y, u.z);
			dummy.rotation.set(0, u.yaw, 0);
			dummy.scale.set(0.98 * u.s, 0.36 * u.s, 1.2 * u.s);
			dummy.updateMatrix();
			shells.setMatrixAt(i, dummy.matrix);
			dummy.position.set(u.x + Math.sin(u.yaw) * 1.22 * u.s, y + 0.1, u.z + Math.cos(u.yaw) * 1.22 * u.s);
			dummy.scale.set(0.17 * u.s, 0.14 * u.s, 0.24 * u.s);
			dummy.updateMatrix();
			heads.setMatrixAt(i, dummy.matrix);
		}
		shells.instanceMatrix.needsUpdate = true;
		heads.instanceMatrix.needsUpdate = true;
	};
	placeTurtles(1, 0);

	/* ---------------------------------------------------------- what lies across the road */

	const knocked = new Map<number, { t: number; im: THREE.InstancedMesh; i: number; base: THREE.Matrix4 }>();
	const logOf = new Map<number, { im: THREE.InstancedMesh; i: number; base: THREE.Matrix4 }>();
	{
		// a fallen pine across the way: dark bark, pale where it broke
		const logGeo = keep(new THREE.CylinderGeometry(0.33, 0.36, 1, 10).rotateZ(Math.PI / 2));
		{
			const p = logGeo.attributes.position;
			const col = new Float32Array(p.count * 3);
			const barkC = new THREE.Color('#5d3f2c');
			const cut = new THREE.Color('#d9b98a');
			const n = logGeo.attributes.normal;
			for (let i = 0; i < p.count; i++) {
				const c = Math.abs(n.getX(i)) > 0.9 ? cut : barkC;
				col[i * 3] = c.r;
				col[i * 3 + 1] = c.g;
				col[i * 3 + 2] = c.b;
			}
			logGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
		}
		const logMat = keep(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
		const stubGeo = keep(new THREE.CylinderGeometry(0.035, 0.07, 0.8, 5).translate(0, 0.4, 0));
		const logs: Item[] = [];
		const stubs: Item[] = [];
		const rocks: Item[] = [];
		const logIds: number[] = [];
		for (const o of course.obstacles) {
			const xs = o.lanes.map((l) => laneX(l));
			const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
			const wide = Math.max(...xs) - Math.min(...xs) + LANE_W;
			if (o.kind === 'log') {
				const yaw = (o.v - 0.5) * 0.12;
				logs.push({ z: o.d, m: at(cx, 0.33, o.d, yaw, wide - 0.36, 1, 1, o.v * 6) });
				logIds.push(o.id);
				const n = Math.round(wide / 1.6);
				for (let i = 0; i < n; i++) {
					const x = cx - wide / 2 + 0.6 + ((i + r() * 0.6) * (wide - 1.2)) / Math.max(1, n);
					stubs.push({ z: o.d, m: at(x, 0.5, o.d, r() * 6, 1, 0.5 + r() * 0.7, 1, (r() - 0.5) * 1.5, (r() - 0.5) * 0.7), c: tint('#5d3f2c', 0.1) });
				}
			} else if (o.kind === 'rock') {
				// taller than a horse can clear: there is no going over it
				const s = 1.12 + o.v * 0.16;
				rocks.push({ z: o.d, m: at(cx, 0.98 * s, o.d, o.v * 6, 1.14 * s, 1.26 * s, 1.0 * s, o.v, o.v * 2), c: tint('#8e8b85', 0.1) });
				rocks.push({ z: o.d, m: at(cx + (o.v - 0.5) * 1.3, 0.3, o.d - 0.9, o.v * 9, 0.5, 0.42, 0.55, o.v * 3, 1), c: tint('#807d78', 0.1) });
			}
		}
		// each log is found again when a horse hits it
		many(logGeo, logMat, logs);
		logs.forEach((it, i) => logOf.set(logIds[i], { im: it.im!, i: it.i!, base: it.m }));
		many(stubGeo, bark, stubs);
		many(rockGeo, stone, rocks);
	}
	// carts left on the palace road, and brooks across the plain
	const streamMat = keep(new THREE.MeshStandardMaterial({ color: '#5fa6c9', roughness: 0.18, metalness: 0.15, transparent: true, opacity: 0.94, depthWrite: false }));
	const mud = keep(new THREE.MeshStandardMaterial({ color: '#5e4a36', roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }));
	const carts = new Map<number, { g: THREE.Group; t: number }>();
	{
		const bedGeo = keep(new THREE.BoxGeometry(1.7, 0.16, 2.6));
		const sideGeo = keep(new THREE.BoxGeometry(0.07, 0.5, 2.6));
		const wheelGeo = keep(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 16).rotateZ(Math.PI / 2));
		const hubGeo = keep(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 8).rotateZ(Math.PI / 2));
		const shaftGeo = keep(new THREE.CylinderGeometry(0.05, 0.05, 2.5, 6).rotateX(Math.PI / 2));
		const loadGeo = keep(new THREE.SphereGeometry(1, 10, 7));
		const brookGeo = keep(new THREE.PlaneGeometry(160, 1).rotateX(-Math.PI / 2));
		const sackMat = std('#bda57c', 1);
		for (const o of course.obstacles) {
			if (o.kind === 'cart') {
				const g = new THREE.Group();
				g.position.set(laneX(o.lanes[0]), 0, o.d);
				g.rotation.y = (o.v - 0.5) * 0.5;
				const bed = one(bedGeo, wood, g);
				bed.position.y = 0.9;
				for (const s of [-1, 1]) {
					const rail = one(sideGeo, wood, g);
					rail.position.set(s * 0.82, 1.22, 0);
					const wheel = one(wheelGeo, darkWood, g);
					wheel.position.set(s * 0.98, 0.78, 0.1);
					const hub = one(hubGeo, wood, g);
					hub.position.set(s * 0.98, 0.78, 0.1);
					// the shafts lie on the ground in front, where the ox was
					const shaft = one(shaftGeo, wood, g);
					shaft.position.set(s * 0.55, 0.47, -2.3);
					shaft.rotation.x = -0.37;
				}
				// its load: straw, or sacks of grain
				const load = one(loadGeo, o.v < 0.5 ? straw : sackMat, g);
				load.scale.set(0.8, 0.55 + o.v * 0.3, 1.15);
				load.position.set(0, 1.5, 0);
				group.add(g);
				near(g, o.d);
				carts.set(o.id, { g, t: 0 });
			} else if (o.kind === 'stream') {
				const bank = one(brookGeo, mud, group, false);
				bank.scale.z = o.half * 2 + 1.1;
				bank.position.set(0, 0.04, o.d);
				bank.renderOrder = 2;
				const w = one(brookGeo, streamMat, group, false);
				w.scale.z = o.half * 2 - 0.2;
				w.position.set(0, 0.05, o.d);
				w.renderOrder = 3;
				near(bank, o.d);
				near(w, o.d);
			}
		}
	}

	/* ---------------------------------------------------------- what lies along it */

	const grain = course.pickups.filter((p) => p.kind === 'grain');
	const grainAt = new Map<number, number>();
	grain.forEach((p, i) => grainAt.set(p.id, i));
	// a pouch of seed, tied at the neck
	const pouchGeo = keep(
		new THREE.LatheGeometry(
			[
				[0, -0.17],
				[0.13, -0.15],
				[0.19, -0.04],
				[0.15, 0.09],
				[0.055, 0.16],
				[0.09, 0.24],
				[0, 0.23]
			].map(([x, y]) => new THREE.Vector2(x, y)),
			10
		)
	);
	const pouches = new THREE.InstancedMesh(pouchGeo, keep(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, emissive: '#6a4a14', emissiveIntensity: 0.55 })), Math.max(1, grain.length));
	pouches.frustumCulled = false;
	pouches.castShadow = true;
	const gone = new Uint8Array(course.pickups.length);
	const pickupAt = (p: Pickup, out: THREE.Vector3) => out.set(laneX(p.lane), p.kind === 'quiver' ? 1.2 : p.high ? 1.05 + JUMP_TOP * 0.78 : 1.0, p.d);
	const v = new THREE.Vector3();
	const col = new THREE.Color();
	grain.forEach((p, i) => {
		pickupAt(p, v);
		pouches.setMatrixAt(i, at(v.x, v.y, v.z));
		pouches.setColorAt(i, col.set(GRAINS[Math.floor(p.v) % GRAINS.length]));
	});
	pouches.instanceMatrix.needsUpdate = true;
	if (pouches.instanceColor) pouches.instanceColor.needsUpdate = true;
	group.add(pouches);

	// quivers: the hall's own, stood up in a ring of light
	const quivers = new Map<number, THREE.Group>();
	const quiverGeos: THREE.BufferGeometry[] = [];
	const ringGeo = keep(new THREE.RingGeometry(0.62, 0.8, 28).rotateX(-Math.PI / 2));
	const ringMat = keep(new THREE.MeshBasicMaterial({ color: '#ffd77a', transparent: true, opacity: 0.75, depthWrite: false }));
	for (const p of course.pickups) {
		if (p.kind !== 'quiver') continue;
		const g = new THREE.Group();
		const q = jumongQuiver(castMats());
		q.traverse((x) => {
			const m = x as THREE.Mesh;
			if (m.geometry) quiverGeos.push(m.geometry);
		});
		q.scale.setScalar(1.9);
		q.rotation.z = 0.35;
		g.add(q);
		pickupAt(p, g.position);
		const ring = new THREE.Mesh(ringGeo, ringMat);
		ring.position.y = -g.position.y + 0.06;
		ring.renderOrder = 3;
		g.add(ring);
		group.add(g);
		near(g, p.d);
		quivers.set(p.id, g);
	}

	let first = 0;
	const scenery: Scenery = {
		group,
		turtles: turtle.length,
		update(dt, t, d, back = 130) {
			const lo = d - back;
			const hi = d + 390;
			for (const sp of spans) {
				const on = sp.z1 > lo && sp.z0 < hi;
				if (on !== sp.on) {
					sp.on = on;
					sp.o.visible = on;
				}
			}
			grass.position.z = Math.min(Math.round((d + 96) / TILE) * TILE, GRASS_END - GRASS_D / 2);
			hills.position.z = d;
			const wm = water.material as THREE.MeshStandardMaterial;
			wm.map!.offset.x = t * 0.012;
			// grain within sight turns and bobs
			while (first < grain.length && grain[first].d < d - 8) first++;
			for (let i = first; i < grain.length && grain[i].d < d + 150; i++) {
				const p = grain[i];
				if (gone[p.id]) continue;
				pickupAt(p, v);
				dummy.position.set(v.x, v.y + Math.sin(t * 3 + p.d * 0.7) * 0.07, v.z);
				dummy.rotation.set(0, t * 2.2 + p.d, 0.18);
				dummy.scale.setScalar(0.95);
				dummy.updateMatrix();
				pouches.setMatrixAt(i, dummy.matrix);
			}
			pouches.instanceMatrix.needsUpdate = true;
			for (const g of quivers.values()) if (g.visible) g.children[0].rotation.y = t * 1.8;
			ringMat.opacity = 0.55 + Math.sin(t * 5) * 0.2;
			for (const [id, k] of knocked) {
				k.t += dt;
				const e = Math.max(0, 1 - k.t / 0.7);
				dummy.matrix.copy(k.base);
				dummy.matrix.decompose(dummy.position, dummy.quaternion, dummy.scale);
				dummy.position.y += Math.sin(k.t * 22) * 0.12 * e;
				dummy.position.z += Math.sin(k.t * 9) * 0.25 * e + (1 - e) * 0.35;
				dummy.updateMatrix();
				k.im.setMatrixAt(k.i, dummy.matrix);
				k.im.instanceMatrix.needsUpdate = true;
				if (e <= 0) knocked.delete(id);
			}
			for (const c of carts.values()) {
				if (c.t <= 0) continue;
				c.t = Math.max(0, c.t - dt);
				c.g.rotation.z = Math.sin(c.t * 26) * 0.07 * (c.t / 0.6);
			}
			if (d > BANK.from) placeTurtles(dt, t);
		},
		take(p) {
			gone[p.id] = 1;
			if (p.kind === 'quiver') {
				const g = quivers.get(p.id);
				if (g) {
					g.visible = false;
					g.removeFromParent();
				}
				return;
			}
			const i = grainAt.get(p.id);
			if (i === undefined) return;
			dummy.position.set(0, -50, p.d);
			dummy.scale.setScalar(0.0001);
			dummy.updateMatrix();
			pouches.setMatrixAt(i, dummy.matrix);
			pouches.instanceMatrix.needsUpdate = true;
		},
		knock(o) {
			if (o.kind === 'log') {
				const l = logOf.get(o.id);
				if (l) knocked.set(o.id, { t: 0, ...l });
			} else if (o.kind === 'cart') {
				const c = carts.get(o.id);
				if (c) c.t = 0.6;
			}
		},
		pickupAt,
		bridge(reach, away) {
			bridgeReach = reach;
			bridgeGone = away;
		},
		turtleAt(n, out) {
			const u = turtle[n];
			return u ? out.set(u.x, WATER_Y, u.z) : null;
		},
		dispose() {
			group.removeFromParent();
			for (const x of own) x.dispose();
			for (const g of quiverGeos) g.dispose();
			for (const m of group.children) if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose();
		}
	};
	return scenery;
}
