import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * What the people of the square carry, so a trade reads from mid zoom: the potter's onggi jar on the
 * back, the fisher's net and string of fish, the smith's hammer, the weaver's bolt of cloth on the
 * head, the farmer's straw hat and hoe, the monk's ringed staff. Also the reaper's red warrant and the
 * rings the rite draws on the ground. Every shape and material is made once per game and shared;
 * `dispose` frees them all.
 */

export type Things = {
	mats: Record<string, THREE.MeshStandardMaterial>;
	/** A new group of meshes on the shared shapes: `make('jar')`. */
	make(kind: ThingKind, o?: { scale?: number; color?: string }): THREE.Group;
	dispose(): void;
};

export type ThingKind = 'jar' | 'net' | 'fish' | 'hammer' | 'cloth' | 'hat' | 'hoe' | 'staff' | 'book' | 'stallJar' | 'sack' | 'cabbage' | 'bolt' | 'fishes' | 'anvil' | 'lantern';

export const CLOTH_COLORS = ['#efe9dc', '#33457a', '#9c3b2f', '#c9a23a'];

export function makeThings(): Things {
	const own: (THREE.BufferGeometry | THREE.Material)[] = [];
	const keep = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
		own.push(x);
		return x;
	};
	const std = (color: string, roughness = 0.8, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) => keep(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra }));
	const mats: Record<string, THREE.MeshStandardMaterial> = {
		wood: std('#7a5634', 0.85),
		dark: std('#3e2c1e', 0.8),
		straw: std('#cfae62', 0.9),
		onggi: std('#4a2c1a', 0.32, 0.05),
		iron: std('#2c2b2e', 0.5, 0.65),
		net: std('#7f9eab', 0.9),
		fish: std('#c4cfd6', 0.3, 0.55),
		rope: std('#c8b585', 0.95),
		red: std('#a3221c', 0.55),
		paper: std('#efe3c8', 0.9),
		sack: std('#c9b68e', 0.95),
		leaf: std('#5d7a34', 0.8),
		lantern: std('#f2d6a2', 0.7, 0, { emissive: new THREE.Color('#ff9a3c'), emissiveIntensity: 0 })
	};
	const cloths = CLOTH_COLORS.map((c) => std(c, 0.85));

	/* ---- shapes, each made once */
	const jarProfile = (h: number, belly: number) => {
		const pts: THREE.Vector2[] = [];
		const n = 12;
		for (let i = 0; i <= n; i++) {
			const t = i / n;
			// a full-bellied onggi: narrow foot, wide shoulder, short neck and a rolled lip
			const r = belly * (0.62 + 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.08)) - (t > 0.86 ? (t - 0.86) * 1.4 : 0));
			pts.push(new THREE.Vector2(Math.max(0.02, r), t * h));
		}
		pts.push(new THREE.Vector2(belly * 0.5, h), new THREE.Vector2(belly * 0.42, h * 0.98));
		return pts;
	};
	/** Several parts of one material as one shape, so a ware is one draw. */
	const merge = (...parts: THREE.BufferGeometry[]) => {
		const g = mergeGeometries(parts.map((p) => (p.index ? p.toNonIndexed() : p)));
		for (const p of parts) p.dispose();
		return keep(g);
	};
	const fishes: THREE.BufferGeometry[] = [];
	for (let i = 0; i < 3; i++) {
		fishes.push(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 3.2, 0.55).rotateZ((i - 1) * 0.12).translate((i - 1) * 0.05, 0.3, (i - 1) * 0.02));
		fishes.push(new THREE.ConeGeometry(0.05, 0.08, 4).scale(1, 1, 0.3).translate((i - 1) * 0.05, 0.47, (i - 1) * 0.02));
	}
	const floats = [
		[0.2, -0.12, 0.1],
		[-0.18, -0.16, 0.08],
		[0.02, -0.2, 0.15]
	].map(([x, y, z]) => new THREE.SphereGeometry(0.045, 6, 4).translate(x, y, z));
	const rings = [0, 1, 2, 3].map((i) =>
		new THREE.TorusGeometry(0.05, 0.007, 4, 10)
			.rotateX(Math.PI / 2)
			.rotateY((i / 4) * Math.PI)
			.translate(0, 1.48, 0)
	);
	const G = {
		jar: merge(new THREE.LatheGeometry(jarProfile(0.56, 0.24), 14).translate(0, -0.3, 0), new THREE.TorusGeometry(0.115, 0.022, 6, 14).rotateX(Math.PI / 2).translate(0, 0.24, 0)),
		stallJar: merge(new THREE.LatheGeometry(jarProfile(0.7, 0.3), 14), new THREE.TorusGeometry(0.115, 0.022, 6, 14).rotateX(Math.PI / 2).translate(0, 0.7, 0)),
		net: keep(new THREE.IcosahedronGeometry(0.26, 1).scale(1.1, 0.8, 0.62)),
		floats: merge(...floats),
		fishString: merge(...fishes),
		cord: keep(new THREE.CylinderGeometry(0.006, 0.006, 0.16, 4)),
		handle: keep(new THREE.CylinderGeometry(0.02, 0.024, 1.0, 6)),
		head: keep(new THREE.BoxGeometry(0.26, 0.12, 0.12)),
		pole: keep(new THREE.CylinderGeometry(0.02, 0.024, 1.45, 6)),
		blade: keep(new THREE.BoxGeometry(0.2, 0.15, 0.012)),
		staff: keep(new THREE.CylinderGeometry(0.018, 0.022, 1.75, 6)),
		rings: merge(...rings),
		bolt: keep(new THREE.CylinderGeometry(0.085, 0.085, 0.62, 10).rotateZ(Math.PI / 2)),
		hat: merge(new THREE.ConeGeometry(0.34, 0.2, 14, 1, true), new THREE.CylinderGeometry(0.085, 0.1, 0.07, 10).translate(0, 0.06, 0)),
		book: keep(new THREE.BoxGeometry(0.15, 0.21, 0.03)),
		pages: keep(new THREE.BoxGeometry(0.135, 0.2, 0.032)),
		sack: keep(new THREE.SphereGeometry(0.26, 10, 7).scale(1, 1.15, 1)),
		cabbage: keep(new THREE.IcosahedronGeometry(0.13, 1)),
		fishes: keep(new THREE.SphereGeometry(0.05, 8, 6).scale(1, 0.55, 3.2)),
		anvil: keep(new THREE.BoxGeometry(0.5, 0.22, 0.24)),
		anvilFoot: keep(new THREE.CylinderGeometry(0.12, 0.17, 0.55, 8)),
		lantern: keep(new THREE.CylinderGeometry(0.13, 0.11, 0.32, 10)),
		lanternCap: keep(new THREE.CylinderGeometry(0.05, 0.14, 0.06, 10))
	};

	const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, shadow = true) => {
		const m = new THREE.Mesh(geo, mat);
		m.position.set(x, y, z);
		m.castShadow = shadow;
		return m;
	};

	function make(kind: ThingKind, o: { scale?: number; color?: string } = {}): THREE.Group {
		const g = new THREE.Group();
		g.name = `thing-${kind}`;
		const cloth = cloths[Math.max(0, CLOTH_COLORS.indexOf(o.color ?? CLOTH_COLORS[0]))];
		switch (kind) {
			case 'jar':
				// on the back, lashed upright
				g.add(mesh(G.jar, mats.onggi));
				break;
			case 'stallJar':
				g.add(mesh(G.stallJar, mats.onggi));
				break;
			case 'net':
				g.add(mesh(G.net, mats.net), mesh(G.floats, mats.paper, 0, 0, 0, false));
				break;
			case 'fish':
				// a string of three, hanging from the fist (built along +y: the carry turns it down)
				g.add(mesh(G.cord, mats.rope, 0, 0.08, 0, false), mesh(G.fishString, mats.fish));
				break;
			case 'hammer':
				// the smith's long-handled sledge, carried upright
				g.add(mesh(G.handle, mats.wood, 0, 0.5, 0), mesh(G.head, mats.iron, 0, 1.0, 0));
				break;
			case 'hoe': {
				const blade = mesh(G.blade, mats.iron, 0, 1.33, 0.09);
				blade.rotation.x = -0.35;
				g.add(mesh(G.pole, mats.wood, 0, 0.62, 0), blade);
				break;
			}
			case 'staff':
				g.add(mesh(G.staff, mats.dark, 0, 0.62, 0), mesh(G.rings, mats.iron, 0, 0, 0, false));
				break;
			case 'cloth':
				g.add(mesh(G.bolt, cloth));
				break;
			case 'bolt':
				g.add(mesh(G.bolt, cloth, 0, 0.085, 0));
				break;
			case 'hat':
				g.add(mesh(G.hat, mats.straw));
				break;
			case 'book':
				g.add(mesh(G.book, mats.red, 0, 0, 0), mesh(G.pages, mats.paper, 0.012, 0, 0, false));
				break;
			case 'sack':
				g.add(mesh(G.sack, mats.sack, 0, 0.26, 0));
				break;
			case 'cabbage':
				g.add(mesh(G.cabbage, mats.leaf, 0, 0.11, 0));
				break;
			case 'fishes':
				g.add(mesh(G.fishes, mats.fish, 0, 0.03, 0));
				break;
			case 'anvil':
				g.add(mesh(G.anvilFoot, mats.dark, 0, 0.27, 0), mesh(G.anvil, mats.iron, 0, 0.62, 0));
				break;
			case 'lantern':
				g.add(mesh(G.lantern, mats.lantern, 0, 0, 0, false), mesh(G.lanternCap, mats.dark, 0, 0.18, 0, false), mesh(G.lanternCap, mats.dark, 0, -0.18, 0, false));
				break;
		}
		if (o.scale) g.scale.setScalar(o.scale);
		return g;
	}

	return {
		mats,
		make,
		dispose() {
			for (const x of own) x.dispose();
		}
	};
}
