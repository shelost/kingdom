import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundPlane, painted } from '../world/kit';
import { stageProp, type StageProp } from '../world/props';
import { at, box, cylinder, hall, rampart } from '$lib/stage/build/kit';
import { makeActor, type Actor } from '../cast/actor';
import type { Pose } from '../cast/moves';
import type { Quality } from '../core/types';
import { freeActor } from '../jumong/tidy';
import { FIELD } from './match';

/**
 * The field below Wolseong: grass with mown bands, low boards round it, three gumun at each end (the goal gates,
 * each in the colour of the band that defends it), the bands' banners along the far side, a stand for
 * the watchers, and Wolseong's earthen rampart with the palace roofs above it. The stage's own builders
 * draw the gates, the stand, the rampart and the banners, so they wave and weather as the stage's do.
 */

export type Place = {
	group: THREE.Group;
	watchers: Actor[];
	/** Each frame: banners wave, watchers fidget. */
	tick(t: number, dt: number): void;
	/** The watchers cheer a goal. */
	cheer(): void;
	dispose(): void;
};

/** The two bands' cloth on the stage's palette: blue for side 0, the deep red for side 1. */
export const CLOTH = ['blue', 'wallRed'] as const;

const { halfL: HL, halfW: HW, goalHalf: GH, board: BH, gates: GATES } = FIELD;
/** The stretches of end board between the gates: [from x, to x]. */
const SPANS: [number, number][] = [];
{
	let x0 = -HW;
	for (const g of GATES) {
		SPANS.push([x0, g - GH - 0.2]);
		x0 = g + GH + 0.2;
	}
	SPANS.push([x0, HW]);
}
/** The stand's floor faces the field from its east side. */
const STAND_X = HW + 11;

export function buildPlace(scene: THREE.Scene, quality: Quality): Place {
	const group = new THREE.Group();
	group.name = 'gyuku-field';
	scene.add(group);
	const own: { dispose(): void }[] = [];
	const keep = <T extends { dispose(): void }>(x: T): T => {
		own.push(x);
		return x;
	};

	/* ---------------------------------------------------------- the ground */

	const ground = groundPlane(420, 460, 'grass', 7);
	keep(ground.geometry);
	keep(ground.material as THREE.Material);
	keep((ground.material as THREE.MeshStandardMaterial).map!);
	group.add(ground);

	// mown bands across the field: they give the eye something to count at the gallop
	const bandsTex = keep(
		painted(64, (g, s) => {
			g.clearRect(0, 0, s, s);
			g.fillStyle = 'rgba(232, 246, 200, 0.16)';
			g.fillRect(0, 0, s, s / 2);
			g.fillStyle = 'rgba(30, 50, 10, 0.05)';
			g.fillRect(0, s / 2, s, s / 2);
		}, [1, (HL * 2) / 16])
	);
	const bandsMat = keep(new THREE.MeshStandardMaterial({ map: bandsTex, transparent: true, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
	const bands = new THREE.Mesh(keep(new THREE.PlaneGeometry(HW * 2, HL * 2).rotateX(-Math.PI / 2)), bandsMat);
	bands.position.y = 0.004;
	bands.receiveShadow = true;
	group.add(bands);

	// chalk: the line between each pair of posts, the half-way line, and a ring where the ball is thrown in
	const chalk: THREE.BufferGeometry[] = [];
	for (const s of [-1, 1]) for (const g of GATES) chalk.push(new THREE.PlaneGeometry(GH * 2, 0.16).rotateX(-Math.PI / 2).translate(g, 0.008, s * HL));
	chalk.push(new THREE.PlaneGeometry(HW * 2, 0.1).rotateX(-Math.PI / 2).translate(0, 0.008, 0));
	chalk.push(new THREE.RingGeometry(1.8, 1.95, 40).rotateX(-Math.PI / 2).translate(0, 0.008, 0));
	const chalkGeo = keep(mergeGeometries(chalk, false)!);
	for (const g of chalk) g.dispose();
	const chalkMat = keep(new THREE.MeshStandardMaterial({ color: '#ece6cf', roughness: 1, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
	const chalkMesh = new THREE.Mesh(chalkGeo, chalkMat);
	chalkMesh.receiveShadow = true;
	group.add(chalkMesh);

	/* ---------------------------------------------------------- the boards */

	const planks: THREE.BufferGeometry[] = [];
	const plank = (x: number, z: number, w: number, d: number) => planks.push(new THREE.BoxGeometry(w, BH, d).translate(x, BH / 2, z));
	const stake = (x: number, z: number) => planks.push(new THREE.BoxGeometry(0.16, BH + 0.2, 0.16).translate(x, (BH + 0.2) / 2, z));
	for (const s of [-1, 1]) {
		plank(s * (HW + 0.07), 0, 0.14, HL * 2 + 0.28);
		for (let z = -HL; z <= HL + 0.01; z += 10) stake(s * (HW + 0.16), z);
	}
	// the end boards, between the three gates and out to the corners
	for (const e of [-1, 1]) {
		for (const [a, z] of SPANS) {
			plank((a + z) / 2, e * (HL + 0.07), z - a, 0.14);
			for (let x = a + 3; x < z - 1; x += 6) stake(x, e * (HL + 0.16));
		}
	}
	const boardGeo = keep(mergeGeometries(planks, false)!);
	for (const g of planks) g.dispose();
	const boardTex = keep(
		painted(128, (g, s) => {
			g.fillStyle = '#8b6640';
			g.fillRect(0, 0, s, s);
			g.strokeStyle = 'rgba(50, 30, 14, 0.5)';
			g.lineWidth = 2;
			for (let i = 1; i < 4; i++) {
				g.beginPath();
				g.moveTo(0, (i * s) / 4);
				g.lineTo(s, (i * s) / 4);
				g.stroke();
			}
			g.fillStyle = 'rgba(255, 230, 190, 0.08)';
			for (let i = 0; i < 60; i++) g.fillRect(((i * 37) % s) | 0, ((i * 53) % s) | 0, 18, 1);
		}, [8, 1])
	);
	const boardMat = keep(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.82 }));
	const boards = new THREE.Mesh(boardGeo, boardMat);
	boards.castShadow = true;
	boards.receiveShadow = true;
	group.add(boards);

	/* ---------------------------------------------------------- the stage's builders: gates, banners, stand, rampart */

	const flagPlane = (w: number, h: number) => new THREE.PlaneGeometry(w, h, 8, 4).translate(w / 2, 0, 0);
	const prop: StageProp = stageProp((b) => {
		// three gumun on each goal line: plain timber posts on stone feet, a lintel lacquered in the defenders' colour
		// with a gilt strip, and a valance under it; the ball must pass under one of them
		for (const e of [-1, 1]) {
			const side = e < 0 ? 0 : 1;
			const cloth = CLOTH[side];
			const z = e * HL;
			for (const g of GATES) {
				for (const s of [-1, 1]) {
					cylinder(b, 'timber', at(g + s * GH, 0, z), 0, 1.75, 0, FIELD.postR, FIELD.postR * 1.2, 3.5, 10);
					cylinder(b, cloth, at(g + s * GH, 0, z), 0, 2.9, 0, FIELD.postR * 1.08, FIELD.postR * 1.08, 0.5, 10);
					cylinder(b, 'stone', at(g + s * GH, 0, z), 0, 0.1, 0, 0.28, 0.32, 0.2, 10);
				}
				box(b, cloth, at(g, 0, z), 0, 3.6, 0, GH * 2 + 0.7, 0.24, 0.24);
				box(b, 'gold', at(g, 0, z), 0, 3.76, 0, GH * 2 + 1, 0.08, 0.3);
				// the valance hangs from the lintel: its pinned edge (the flag's uv.x = 0) along the top
				const val = new THREE.PlaneGeometry(0.7, GH * 2 - 0.3, 3, 6).translate(0.35, 0, 0).rotateZ(-Math.PI / 2);
				b.pushFlag(cloth, val, at(g, 3.48, z + e * 0.02));
			}
		}
		// tall banners along the far boards and at the corners of the stand: blue over the half Blue defends, red over the other
		const poles: [number, number][] = [];
		for (let z = -40; z <= 40; z += 16) poles.push([-(HW + 3), z]);
		poles.push([STAND_X - 6, -11], [STAND_X - 6, 11]);
		for (const [x, z] of poles) {
			const cloth = CLOTH[z < 0 ? 0 : 1];
			cylinder(b, 'timber', at(x, 0, z), 0, 3.6, 0, 0.06, 0.08, 7.2, 8);
			cylinder(b, 'gold', at(x, 0, z), 0, 7.3, 0, 0.0, 0.12, 0.3, 8);
			b.pushFlag(cloth, flagPlane(1.5, 3.6), at(x, 5.0, z + 0.07, Math.PI / 2 + (x < 0 ? 0 : Math.PI)));
		}
		// the stand: a roofed platform open on every side, its steps toward the field
		hall(b, at(STAND_X, 0, 0, -Math.PI / 2), {
			bays: [4, 4.6, 4.6, 4],
			depth: [3.4, 3.4],
			colH: 3.2,
			base: 1.2,
			front: 'open',
			back: 'open',
			sides: 'open',
			rail: true,
			steps: ['s'],
			roof: { kind: 'hipgable', h: 2.6 }
		});
		// Wolseong: the crescent of rampart behind the far side, and the palace roofs over it
		const crest: [number, number][] = [];
		for (let i = 0; i <= 24; i++) {
			const a = -0.62 + (i / 24) * 1.24;
			crest.push([-(HW + 150) + Math.cos(a) * 92, Math.sin(a) * 150]);
		}
		rampart(
			b,
			crest,
			[
				[-24, 0.1],
				[-9, 7.5],
				[0, 9.5],
				[9, 7.5],
				[26, 0.1]
			],
			() => 0,
			{ closed: false, step: 8, slope: 'rampart', top: 'path' }
		);
		if (quality !== 'low') {
			hall(b, at(-(HW + 110), 7.6, -30, Math.PI / 2), { bays: [4.2, 5, 5, 5, 4.2], depth: [4, 4.6, 4], colH: 4.4, base: 1.4, front: 'doors', back: 'wall', sides: 'wall', roof: { kind: 'hipgable', h: 4.4 } });
			hall(b, at(-(HW + 104), 7.6, 34, Math.PI / 2), { bays: [4, 4.6, 4], depth: [4, 4], colH: 4, base: 1.2, front: 'doors', back: 'wall', sides: 'wall', roof: { kind: 'hip', h: 3.8 } });
		}
	});
	prop.palette.wind.value = 0.55;
	group.add(prop.group);

	/* ---------------------------------------------------------- the watchers */

	const watchers: Actor[] = [];
	const spots: { who: string | { kind: 'lady'; robe: string; trim: string; skirt: string; height: number }; x: number; y: number; z: number; sit?: boolean }[] = [
		{ who: 'silla-noble', x: STAND_X - 1, y: 1.2, z: -2.6, sit: true },
		{ who: { kind: 'lady', robe: '#e7d7b0', trim: '#7a2430', skirt: '#a83a3a', height: 1.56 }, x: STAND_X - 1, y: 1.2, z: 0, sit: true },
		{ who: 'silla-noble', x: STAND_X - 1, y: 1.2, z: 2.6, sit: true },
		{ who: 'silla-commoner', x: HW + 2.2, y: 0, z: -6 },
		{ who: { kind: 'lady', robe: '#d9c7a0', trim: '#2c4a7a', skirt: '#3d5f9a', height: 1.55 }, x: HW + 2.4, y: 0, z: -3.6 },
		{ who: 'silla-commoner', x: HW + 2.3, y: 0, z: 5 },
		{ who: 'silla-commoner', x: HW + 2.1, y: 0, z: 8.5 },
		{ who: 'silla-commoner', x: -(HW + 2.4), y: 0, z: -19 },
		{ who: 'silla-commoner', x: -(HW + 2.2), y: 0, z: 22 }
	];
	const count = quality === 'low' ? 4 : quality === 'medium' ? 7 : spots.length;
	spots.slice(0, count).forEach((s, i) => {
		const a = makeActor(s.who, { weapon: 'none', seed: 11 + i * 7, crowd: true });
		a.root.position.set(s.x, s.y, s.z);
		a.root.rotation.y = s.x > 0 ? -Math.PI / 2 : Math.PI / 2;
		if (s.sit) a.stance('sit');
		group.add(a.root);
		watchers.push(a);
	});
	const sitting = (i: number) => !!spots[i].sit;
	let cheerT = 0;

	return {
		group,
		watchers,
		tick(t, dt) {
			prop.tick(t);
			cheerT = Math.max(0, cheerT - dt);
			for (let i = 0; i < watchers.length; i++) {
				const w = watchers[i];
				if (sitting(i)) w.stance(cheerT > 0 && Math.sin(t * 9 + i) > -0.2 ? CHEERING : STAND_SIT);
				w.update(dt, { speed: 0, look: Math.sin(t * 0.3 + i * 1.7) * 0.4 });
			}
		},
		cheer() {
			cheerT = 2.6;
			watchers.forEach((w, i) => {
				if (!sitting(i)) w.play('cheer');
			});
		},
		dispose() {
			for (const w of watchers) freeActor(w);
			prop.dispose();
			for (const x of own) x.dispose();
			group.removeFromParent();
		}
	};
}

/** Seated on the stand's floor, hands in the lap; and with both arms up for a goal. */
const STAND_SIT: Pose = { hipW: -1.5, hipO: -1.5, kneeW: 2.25, kneeO: 2.25, splay: 0.55, bob: -0.74, pitch: 0.06, wx: -0.35, we: 0.9, wt: 0.5, wz: 0.1, ox: -0.35, oe: 0.9, ot: 0.5, oz: 0.1 };
const CHEERING: Pose = { ...STAND_SIT, wx: -2.5, wz: 0.4, we: 0.3, wt: 0, ox: -2.4, oz: 0.4, oe: 0.3, ot: 0 };
