import * as THREE from 'three';
import { Town, at, box, cylinder, gate } from '$lib/stage/build/kit';
import { stageProp } from '../world/props';
import { groundPlane, painted, rng } from '../world/kit';
import { CAIRN, FORGE, GATE, JARS, SQUARE, STALLS, TREE, WELL, type Stall } from './town';
import { CLOTH_COLORS, type Things } from './things';

/**
 * The market square at dusk: packed earth inside a walled yard, the west gate in the stage's own
 * timber and tile, five stalls under their awnings with their wares, the well in the middle, the
 * village shrine's old tree with its five-colour cloths and its cairn of stones, and thatched roofs
 * beyond the walls. Lanterns that light as the day goes.
 */

export type Square = {
	group: THREE.Group;
	/** 0 at full light, 1 when it is gone: the lanterns come up. */
	dusk(k: number): void;
	tick(t: number): void;
	dispose(): void;
};

/** The awning over each stall, so a trade reads off the stalls from above. */
const AWNING: Record<Stall['trade'], 'orange' | 'purple' | 'blue' | 'yellow' | 'dark'> = {
	potter: 'orange',
	weaver: 'purple',
	fisher: 'blue',
	farmer: 'yellow',
	smith: 'dark'
};

export function buildSquare(things: Things, quality: 'low' | 'medium' | 'high'): Square {
	const group = new THREE.Group();
	group.name = 'square';
	const own: { dispose(): void }[] = [];
	const rand = rng(5);

	/* ---- the ground: the square's packed earth, the road out of the west gate, and fields beyond */
	const ground = groundPlane(200, 180, 'earth', 7);
	ground.receiveShadow = true;
	// packed earth a shade darker than the hemp people wear, so the crowd stands out from the ground
	(ground.material as THREE.MeshStandardMaterial).color.set('#9a8d7c');
	group.add(ground);
	// the kit gives each ground its own texture, and freeing a material does not free its map
	const groundMat = ground.material as THREE.MeshStandardMaterial;
	own.push(ground.geometry, groundMat);
	if (groundMat.map) own.push(groundMat.map);
	const roadTex = painted(64, (g, s) => {
		const grad = g.createLinearGradient(0, 0, 0, s);
		grad.addColorStop(0, 'rgba(214,190,150,0)');
		grad.addColorStop(0.3, 'rgba(214,190,150,0.55)');
		grad.addColorStop(0.7, 'rgba(214,190,150,0.55)');
		grad.addColorStop(1, 'rgba(214,190,150,0)');
		g.fillStyle = grad;
		g.fillRect(0, 0, s, s);
	});
	const road = new THREE.Mesh(new THREE.PlaneGeometry(70, 4.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: roadTex, transparent: true, depthWrite: false, roughness: 1 }));
	road.position.set(GATE.x - 35, 0.02, 0);
	road.receiveShadow = true;
	group.add(road);
	own.push(roadTex, road.geometry, road.material as THREE.Material);

	/* ---- what the stage builds: walls, the gate, stall frames and awnings, the well, the forge, the cairn, the cloths */
	const arch = stageProp((b) => {
		const wall = (x: number, z: number, len: number, rot: number) => {
			box(b, 'plaster', at(x, 0, z, rot), 0, 1.0, 0, len, 2.0, 0.55);
			box(b, 'earth', at(x, 0, z, rot), 0, 0.2, 0, len + 0.05, 0.4, 0.62);
			box(b, 'tile', at(x, 0, z, rot), 0, 2.12, 0, len + 0.3, 0.24, 0.95);
		};
		const { x0, x1, z0, z1 } = SQUARE;
		wall(0, z0 - 0.35, x1 - x0 + 1.4, 0);
		wall(0, z1 + 0.35, x1 - x0 + 1.4, 0);
		wall(x1 + 0.35, 0, z1 - z0 + 0.7, Math.PI / 2);
		const side = z1 - GATE.half - 0.9;
		wall(x0 - 0.35, -(GATE.half + 0.9 + side / 2), side, Math.PI / 2);
		wall(x0 - 0.35, GATE.half + 0.9 + side / 2, side, Math.PI / 2);
		// the gate: one bay of timber under a tiled roof, open front and back
		gate(b, at(GATE.x - 0.35, 0, 0, Math.PI / 2), [GATE.half * 2 + 0.6], [2.6], 3.1, { base: 0.18, gateLine: undefined, steps: [] });

		// the stalls: four posts, a table on legs, an awning that leans to the lane
		for (const s of STALLS) {
			const m = at(s.x, 0, s.z, s.yaw);
			for (const [px, pz] of [
				[-1.75, -0.7],
				[1.75, -0.7],
				[-1.75, 0.75],
				[1.75, 0.75]
			])
				box(b, 'wood', m, px, pz > 0 ? 1.05 : 1.2, pz, 0.09, pz > 0 ? 2.1 : 2.4, 0.09);
			box(b, 'wood', m, 0, 0.78, 0.05, 3.3, 0.07, 1.2);
			for (const lx of [-1.5, 1.5]) box(b, 'wood', m, lx, 0.38, 0.05, 0.07, 0.76, 1.0);
			const mm = m.clone().multiply(at(0, 2.27, 0.02)).multiply(new THREE.Matrix4().makeRotationX(0.2));
			box(b, AWNING[s.trade], mm, 0, 0, 0, 3.9, 0.035, 1.95);
		}
		// the well: a stone drum, dark water, two posts and the beam with its wheel
		cylinder(b, 'stone', at(WELL.x, 0, WELL.z), 0, 0.38, 0, 1.05, 1.15, 0.76, 18);
		cylinder(b, 'dark', at(WELL.x, 0, WELL.z), 0, 0.77, 0, 0.82, 0.82, 0.02, 18);
		for (const s of [-1, 1]) box(b, 'wood', at(WELL.x, 0, WELL.z), s * 1.05, 1.15, 0, 0.12, 2.3, 0.12);
		box(b, 'wood', at(WELL.x, 0, WELL.z), 0, 2.25, 0, 2.4, 0.12, 0.14);
		cylinder(b, 'wood', at(WELL.x, 0, WELL.z).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)), 2.05, 0, 0, 0.16, 0.16, 0.3, 10);
		// the smith's forge: a brick hearth behind his stall
		box(b, 'brick', at(FORGE.x, 0, FORGE.z), 0, 0.5, 0, 1.7, 1.0, 1.1);
		box(b, 'brick', at(FORGE.x, 0, FORGE.z), 0.55, 1.6, 0.25, 0.5, 1.6, 0.5);
		// the shrine: a cairn of stones, and the straw rope round the tree with cloths in the five colours
		for (let i = 0; i < 26; i++) {
			const a = rand() * Math.PI * 2;
			const r = Math.sqrt(rand()) * CAIRN.r * (1 - i / 40);
			const y = 0.12 + (i / 26) * 0.95;
			const g = new THREE.DodecahedronGeometry(0.16 + rand() * 0.1, 0);
			b.push(rand() < 0.5 ? 'stone' : 'rock', g, at(CAIRN.x + Math.cos(a) * r * (1 - y * 0.6), y, CAIRN.z + Math.sin(a) * r * (1 - y * 0.6), rand() * 3));
		}
		const five = ['blue', 'vermilion', 'yellow', 'white', 'dark'] as const;
		for (let i = 0; i < 22; i++) {
			const a = (i / 22) * Math.PI * 2;
			const r = 0.74;
			box(b, five[i % 5], at(TREE.x + Math.cos(a) * r, 0, TREE.z + Math.sin(a) * r, -a), 0, 1.25, 0, 0.11, 0.8, 0.012);
		}
		for (let i = 0; i < 9; i++) {
			// cloths tied along the low boughs too
			const a = rand() * Math.PI * 2;
			const r = 1.6 + rand() * 1.6;
			box(b, five[i % 5], at(TREE.x + Math.cos(a) * r, 0, TREE.z + Math.sin(a) * r, rand() * 3), 0, 2.75 - r * 0.15, 0, 0.1, 0.7, 0.012);
		}
	});
	group.add(arch.group);
	own.push(arch);

	/* ---- thatched roofs over the walls on three sides, and the houses either side of the road west */
	const town = new Town();
	const row = (x0: number, x1: number, z: number, rot: number, depth: number) => {
		let x = x0;
		while (x < x1) {
			const w = 6 + rand() * 3;
			const d = 4.4 + rand() * 1.6;
			const thatched = rand() < 0.7;
			town.add(x + w / 2, 0, z + Math.sign(z || 1) * (d / 2 + rand() * 1.6 + depth), rot, w, d, 2.8 + rand() * 0.8, thatched);
			if (rand() < 0.3) town.put('jars', x + w / 2, 0, z + Math.sign(z || 1) * (depth - 0.4), rot, 2.2, 1.3, 1.2);
			x += w + 1.2 + rand() * 2;
		}
	};
	row(-34, 34, SQUARE.z0 - 1.4, 0, 2.6);
	row(-34, 34, SQUARE.z1 + 1.4, Math.PI, 2.6);
	for (let z = -24; z < 24; ) {
		const w = 6 + rand() * 3;
		town.add(SQUARE.x1 + 6.5 + rand() * 2, 0, z + w / 2, -Math.PI / 2, w, 5 + rand(), 2.9 + rand() * 0.8, rand() < 0.7);
		z += w + 1.5 + rand() * 2;
	}
	for (const s of [-1, 1])
		for (let x = GATE.x - 6; x > GATE.x - 46; ) {
			const w = 6 + rand() * 3;
			town.add(x - w / 2, 0, s * (8 + rand() * 6), s > 0 ? Math.PI : 0, w, 5 + rand(), 3.3 + rand() * 0.8, true);
			x -= w + 4 + rand() * 6;
		}
	// the potters' jar terrace behind their stall
	town.put('jars', JARS.x, 0, JARS.z, 0, 3.2, 1.6, 1.3);
	const houses = town.build(arch.palette);
	houses.traverse((o) => {
		o.castShadow = quality !== 'low';
		o.receiveShadow = true;
	});
	group.add(houses);
	own.push({ dispose: () => houses.traverse((o) => (o as THREE.Mesh).geometry?.dispose()) });

	/* ---- the shrine's tree: an old zelkova, its trunk and its crown */
	const bark = new THREE.MeshStandardMaterial({ color: '#4a3b2c', roughness: 0.95 });
	const leaf = new THREE.MeshStandardMaterial({ color: '#56622f', roughness: 0.9, flatShading: true });
	const trunkGeo = new THREE.CylinderGeometry(0.5, 0.78, 3.6, 10);
	const crownGeo = new THREE.IcosahedronGeometry(1, 1);
	const boughGeo = new THREE.CylinderGeometry(0.12, 0.22, 2.6, 6);
	own.push(bark, leaf, trunkGeo, crownGeo, boughGeo);
	const tree = new THREE.Group();
	tree.position.set(TREE.x, 0, TREE.z);
	const trunk = new THREE.Mesh(trunkGeo, bark);
	trunk.position.y = 1.8;
	tree.add(trunk);
	for (let i = 0; i < 4; i++) {
		const bo = new THREE.Mesh(boughGeo, bark);
		const a = i * 1.7 + 0.4;
		bo.position.set(Math.cos(a) * 0.9, 4.0, Math.sin(a) * 0.9);
		bo.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
		tree.add(bo);
	}
	for (const [x, y, z, s] of [
		[0, 6.4, 0, 3.0],
		[1.7, 5.6, 0.8, 2.2],
		[-1.6, 5.5, -0.6, 2.3],
		[0.3, 5.3, -1.9, 2.0],
		[-0.6, 5.4, 1.9, 2.0]
	]) {
		const c = new THREE.Mesh(crownGeo, leaf);
		c.position.set(x, y, z);
		c.scale.set(s, s * 0.72, s);
		c.rotation.y = x + z;
		tree.add(c);
	}
	tree.traverse((o) => {
		o.castShadow = true;
		o.receiveShadow = true;
	});
	group.add(tree);

	/* ---- the wares on the tables, and the lanterns */
	const ware = (thing: THREE.Object3D, s: Stall, x: number, y: number, z: number, ry = 0) => {
		const m = at(s.x, 0, s.z, s.yaw);
		const p = new THREE.Vector3(x, y, z).applyMatrix4(m);
		thing.position.copy(p);
		thing.rotation.y = s.yaw + ry;
		group.add(thing);
	};
	const lanterns: THREE.Object3D[] = [];
	for (const s of STALLS) {
		if (s.trade === 'potter') {
			ware(things.make('stallJar', { scale: 0.7 }), s, -1.0, 0.82, 0);
			ware(things.make('stallJar', { scale: 0.55 }), s, 0.1, 0.82, -0.1);
			ware(things.make('stallJar', { scale: 0.62 }), s, 1.1, 0.82, 0.1);
			ware(things.make('stallJar'), s, -2.3, 0, 0.3);
			ware(things.make('stallJar', { scale: 0.85 }), s, 2.35, 0, -0.2);
		} else if (s.trade === 'weaver') {
			CLOTH_COLORS.forEach((c, i) => ware(things.make('bolt', { color: c }), s, -1.15 + i * 0.75, 0.82, 0, 0.1 * i));
			ware(things.make('bolt', { color: CLOTH_COLORS[1] }), s, -0.4, 0.99, 0.05, 0.2);
		} else if (s.trade === 'fisher') {
			for (let i = 0; i < 7; i++) ware(things.make('fishes'), s, -1.3 + i * 0.42, 0.83, (i % 2) * 0.2 - 0.1, (i % 3) * 0.2);
			ware(things.make('net', { scale: 1.3 }), s, 2.4, 0.3, -0.2);
		} else if (s.trade === 'farmer') {
			ware(things.make('sack'), s, -1.0, 0.82, -0.1);
			ware(things.make('sack', { scale: 0.85 }), s, -0.35, 0.82, 0.15);
			for (let i = 0; i < 4; i++) ware(things.make('cabbage'), s, 0.4 + (i % 2) * 0.32, 0.82, (i < 2 ? -0.2 : 0.2) + 0, i);
			ware(things.make('sack', { scale: 1.2 }), s, 2.4, 0, 0.2);
		} else if (s.trade === 'smith') {
			ware(things.make('anvil'), s, 0.4, 0, -1.4);
			// two sledges laid on the table
			for (const [hx, hr] of [
				[-0.2, 0.5],
				[0.9, -0.3]
			]) {
				const h = things.make('hammer');
				ware(h, s, hx, 0.9, 0.1, hr);
				h.rotation.z = Math.PI / 2;
			}
		}
		const lamp = things.make('lantern');
		ware(lamp, s, 1.75, 1.75, 0.9);
		lanterns.push(lamp);
	}
	// lanterns at the gate and the well
	for (const [x, y, z] of [
		[GATE.x + 0.4, 2.5, GATE.half + 0.7],
		[GATE.x + 0.4, 2.5, -GATE.half - 0.7],
		[WELL.x + 1.05, 2.0, WELL.z + 0.18]
	]) {
		const lamp = things.make('lantern');
		lamp.position.set(x, y, z);
		group.add(lamp);
		lanterns.push(lamp);
	}
	// the forge's coals glow whatever the hour
	const coalMat = new THREE.MeshStandardMaterial({ color: '#3a1d10', emissive: new THREE.Color('#ff6a1f'), emissiveIntensity: 1.6, roughness: 1 });
	const coalGeo = new THREE.BoxGeometry(1.2, 0.08, 0.7);
	own.push(coalMat, coalGeo);
	const coals = new THREE.Mesh(coalGeo, coalMat);
	let glow = 1.6;
	coals.position.set(FORGE.x - 0.15, 1.03, FORGE.z - 0.1);
	group.add(coals);

	return {
		group,
		dusk(k) {
			const lit = Math.max(0, Math.min(1, (k - 0.25) / 0.6));
			things.mats.lantern.emissiveIntensity = lit * 2.4;
			glow = 1.6 + lit * 1.4;
		},
		tick(t) {
			arch.tick(t);
			coalMat.emissiveIntensity = glow * (1 + Math.sin(t * 9) * 0.05 + Math.sin(t * 23) * 0.03);
		},
		dispose() {
			group.removeFromParent();
			for (const o of own) o.dispose();
		}
	};
}
