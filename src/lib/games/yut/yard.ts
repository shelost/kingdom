import * as THREE from 'three';
import { at, court, hall, painted, stoneLantern, type Paint } from '$lib/stage/build/kit';
import { stageProp } from '../world/props';
import { disposeTree, groundPlane, painted as paintedTexture } from '../world/kit';

/**
 * A courtyard of the Yeon house in Pyongyang in the first month: the stage's own halls and walls
 * under Goguryeo's red-brown tile, the timber left dark, snow on the roofs and on the land beyond.
 * The mat is laid at the origin; the main hall stands to the north (-z), behind whoever sits there.
 */

/** The top of the yard's gravel: what the mat lies on. */
export const FLOOR = 0.1;

/** Timber left dark under oil and smoke, the plate band and brackets in the same wood. */
const DARK: Paint = { timber: '#3b2a21', green: '#5b3024', bracket: '#4a3024', soffit: '#3a2a22' };

export type Yard = { group: THREE.Group; tick(t: number): void; dispose(): void };

export function makeYard(): Yard {
	const group = new THREE.Group();
	group.name = 'yard';

	const prop = stageProp(
		(b) => {
			painted(b, DARK, () => {
				court(b, 0, -1.5, 27, 31, 0, { gate: 's', pave: 'gravel', wallH: 2.3 });
				// the men's hall, its doors to the south and the yard
				hall(b, at(0, 0, -11.2), {
					bays: [3, 3.4, 3.4, 3],
					depth: [2.8, 2.8],
					colH: 3,
					base: 0.7,
					front: 'doors',
					back: 'wall',
					sides: 'wall',
					steps: ['s'],
					roof: { kind: 'hipgable', chimi: true }
				});
				// a wing down the west side, facing in
				hall(b, at(-9.6, 0, 1.2, Math.PI / 2), {
					bays: [2.8, 2.8, 2.8],
					depth: [2.4, 2.4],
					colH: 2.7,
					base: 0.5,
					front: 'windows',
					back: 'wall',
					sides: 'wall',
					steps: ['s'],
					roof: { kind: 'gable', chimi: false }
				});
			});
			stoneLantern(b, -3.6, FLOOR, -6.4, 0.8);
			stoneLantern(b, 3.6, FLOOR, -6.4, 0.8);
		},
		{ redTiles: true, snow: 0.55 }
	);
	group.add(prop.group);

	const own = new THREE.Group();
	group.add(own);

	// the land outside the walls, under snow, and the hills to the north
	const land = groundPlane(700, 700, 'snow', 9);
	land.position.y = -0.06;
	own.add(land);
	const hill = new THREE.MeshStandardMaterial({ color: '#b9c3cf', roughness: 1, flatShading: true });
	for (let i = 0; i < 10; i++) {
		const a = (i / 10) * Math.PI * 2 + 0.4;
		const r = 150 + ((i * 41) % 70);
		const h = 26 + ((i * 53) % 30);
		const m = new THREE.Mesh(new THREE.ConeGeometry(h * 2.3, h, 7, 1), hill);
		m.position.set(Math.sin(a) * r, h / 2 - 1.5, Math.cos(a) * r);
		m.rotation.y = i * 1.3;
		own.add(m);
	}

	// a brazier beside the mat: bronze on three legs, the coals alive
	const bronze = new THREE.MeshStandardMaterial({ color: '#6a5536', roughness: 0.45, metalness: 0.7 });
	// coals: black lumps with the fire showing between them
	const embers = paintedTexture(64, (g, s) => {
		g.fillStyle = '#ff7a2a';
		g.fillRect(0, 0, s, s);
		for (let i = 0; i < 46; i++) {
			const x = ((i * 37) % 64) + ((i * 11) % 5);
			const y = ((i * 53) % 64) + ((i * 7) % 5);
			g.fillStyle = i % 5 === 0 ? '#3a1408' : '#0d0806';
			g.beginPath();
			g.arc(x, y, 4 + (i % 4), 0, 7);
			g.fill();
		}
	});
	const coal = new THREE.MeshStandardMaterial({ color: '#1a100c', emissive: '#ffffff', emissiveMap: embers, emissiveIntensity: 1.4, roughness: 1 });
	const brazier = new THREE.Group();
	const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.17, 0.18, 20, 1, true), bronze);
	(bowl.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
	bowl.position.y = 0.36;
	const rim = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.018, 8, 28).rotateX(Math.PI / 2), bronze);
	rim.position.y = 0.45;
	const bed = new THREE.Mesh(new THREE.CircleGeometry(0.235, 20).rotateX(-Math.PI / 2), coal);
	bed.position.y = 0.415;
	const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.02, 20), bronze);
	foot.position.y = 0.27;
	brazier.add(bowl, rim, bed, foot);
	for (let i = 0; i < 3; i++) {
		const a = (i / 3) * Math.PI * 2 + 0.5;
		const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.28, 8), bronze);
		leg.position.set(Math.sin(a) * 0.15, 0.14, Math.cos(a) * 0.15);
		leg.rotation.set(Math.cos(a) * 0.18, 0, -Math.sin(a) * 0.18);
		brazier.add(leg);
	}
	brazier.traverse((o) => {
		o.castShadow = true;
		o.receiveShadow = true;
	});
	bed.castShadow = false;
	// on the west side, by the elder's knee, where it is out of the way of every view of the board
	brazier.position.set(-1.85, FLOOR, -1.05);
	own.add(brazier);

	return {
		group,
		tick(t) {
			prop.tick(t);
			coal.emissiveIntensity = 1.3 + Math.sin(t * 2.3) * 0.22 + Math.sin(t * 5.1) * 0.1;
		},
		dispose() {
			prop.dispose();
			disposeTree(own);
			group.removeFromParent();
		}
	};
}
