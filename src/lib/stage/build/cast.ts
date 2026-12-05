import * as THREE from 'three';
import { startSite, assemble } from './common';
import type { BuildOptions, SiteBuild, View } from './types';
import { hallakgungi } from '../character/hallakgungi';

/**
 * A studio for one figure: a low round plinth under an even paper-coloured sky, and the character
 * standing on it at true size. The cameras are the ones a character sheet needs: the whole figure,
 * the face, the sheet's own low angle, the side, the back, the flowers.
 */
export function buildHallakgungi(_opts: BuildOptions): SiteBuild {
	const g = {
		height: () => 0,
		color: () => '#d8d2c4',
		cover: () => 0
	};
	const s = startSite('hallakgungi', g, {
		near: { minX: -14, maxX: 14, minZ: -14, maxZ: 14 },
		cell: 2,
		far: 48,
		farCell: 8,
		center: [0, 0],
		seed: 11
	});

	const group = new THREE.Group();
	group.name = 'studio';

	// the plinth: pale stone, a step and a top
	const stone = new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.62, metalness: 0 });
	stone.userData.owned = true;
	const PLINTH = 0.09;
	const base = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.06, 0.045, 96), stone);
	base.position.y = 0.0225;
	const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.93, PLINTH - 0.045, 96), stone);
	top.position.y = 0.045 + (PLINTH - 0.045) / 2;
	for (const m of [base, top]) {
		m.receiveShadow = true;
		m.castShadow = true;
		group.add(m);
	}

	const figure = hallakgungi();
	// for trying poses from the console: `__figure.alive = false; __figure.rig.turn('upperarm_l', 0, 0, -1)`
	if (import.meta.env.DEV) (globalThis as { __figure?: unknown }).__figure = figure;
	figure.group.position.y = PLINTH;
	group.add(figure.group);
	s.root.add(group);

	const eyeY = figure.marks.eyes[1] + PLINTH;
	const midY = PLINTH + figure.marks.top * 0.53;
	const [fx, fy, fz] = figure.marks.flowers;
	const views: View[] = [
		{ id: 'board', en: 'Figure', ko: '전신', pos: [0.75, midY + 0.28, 4.3], target: [0, midY, 0], fov: 28 },
		{ id: 'face', en: 'Face', ko: '얼굴', pos: [0.22, eyeY + 0.012, 1.02], target: [0, eyeY - 0.006, 0.02], fov: 24 },
		{ id: 'sheet', en: 'Sheet', ko: '설정화', pos: [0.62, 0.74, 2.5], target: [-0.02, PLINTH + 1.1, 0], fov: 30 },
		{ id: 'profile', en: 'Side', ko: '옆', pos: [3.9, midY + 0.22, 0.4], target: [0, midY, 0], fov: 28 },
		{ id: 'back', en: 'Back', ko: '뒤', pos: [-0.9, midY + 0.3, -4.2], target: [0, midY, 0], fov: 28 },
		{ id: 'flowers', en: 'Flowers', ko: '꽃', pos: [fx - 0.62, PLINTH + fy + 0.24, fz + 0.98], target: [fx + 0.05, PLINTH + fy + 0.03, fz - 0.06], fov: 26 }
	];

	const site = assemble({
		...s,
		views,
		center: [0, 0],
		radius: 7,
		haze: '#e6e0d4',
		weather: { petals: true },
		realm: {
			top: '#efe9dc',
			bottom: '#cfc7b6',
			fog: '#e4ded1',
			fogNear: 30,
			fogFar: 90,
			sun: '#fff4e2',
			sunI: 1.9,
			hemi: '#f6f2ea',
			ground: '#a39a8b',
			hemiI: 0.34,
			env: 0.6,
			exposure: 0.86,
			bloom: 0.06,
			light: 'day',
			studio: true
		}
	});

	let wind = 1;
	const baseTick = site.tick;
	const baseLayers = site.setLayers;
	const baseDispose = site.dispose;
	const baseView = site.view;
	const local = new THREE.Vector3();

	site.setLayers = (on) => {
		baseLayers(on);
		wind = on.wind ? 1 : 0;
	};
	site.view = (camera, detail) => {
		baseView?.(camera, detail);
		figure.watch(local.copy(camera));
	};
	site.tick = (t, dt) => {
		baseTick(t, dt);
		figure.tick(t, Math.max(0, Math.min(0.1, dt)), wind);
	};
	// he never stands quite still, so his shadow is redrawn every frame
	Object.defineProperty(site, 'live', { get: () => true });
	site.dispose = () => {
		figure.dispose();
		baseDispose();
	};
	return site;
}
