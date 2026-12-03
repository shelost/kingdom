import * as THREE from 'three';
import { beam, box, cylinder, stoneWall } from '$lib/stage/build/kit';
import { banners } from '$lib/stage/build/fortress';
import type { GameContext } from '../core/types';
import { rng } from '../core/rng';
import { daylight, painted, type Daylight } from '../world/kit';
import { stageProp, type StageProp } from '../world/props';
import { backdropLayer } from '../world/sideon';
import { PLATS, WALK } from './stage';

/**
 * The wall walk at dusk: the top of a mountain fortress wall standing out of a sea of cloud, two
 * timber hoardings above it, and the beacon tower (봉수대) behind the middle with all five of its
 * fires lit, the signal that the enemy is at the wall. The stone and timber are the stage's own,
 * built to the measures in `stage.ts`.
 */

export type Wall = {
	/** Each frame: banners, the beacon's flames, the shadow box kept round the fight. */
	tick(dt: number, t: number, x: number): void;
	/** Where the beacon fire burns, for the embers. */
	fire: THREE.Vector3;
	dispose(): void;
};

const I = new THREE.Matrix4();
/** The wall's line along the back of the play plane; the walk runs to z = +1.3 in front. */
const WALL_Z = -1.3;
const WALL_T = 5.2;
const WALL_H = 7;
/** The cloud sea the wall stands in. */
const CLOUD_Y = -9.4;

/** A ridge line that tiles across the sheet, from a few whole waves. */
function ridge(g: CanvasRenderingContext2D, w: number, h: number, seed: number, y0: number, y1: number, color: string, rough = 1): void {
	const r = rng(seed);
	const waves = [1, 2, 3, 5, 8, 13].map((f) => ({ f, a: (r() * 0.7 + 0.3) / Math.pow(f, 0.85 / rough), p: r() * Math.PI * 2 }));
	let lo = Infinity;
	let hi = -Infinity;
	const ys: number[] = [];
	for (let i = 0; i <= 256; i++) {
		let v = 0;
		for (const k of waves) v += k.a * Math.sin((i / 256) * Math.PI * 2 * k.f + k.p);
		ys.push(v);
		lo = Math.min(lo, v);
		hi = Math.max(hi, v);
	}
	g.fillStyle = color;
	g.beginPath();
	g.moveTo(0, h);
	ys.forEach((v, i) => g.lineTo((i / 256) * w, h * (y1 + (y0 - y1) * ((v - lo) / (hi - lo || 1)))));
	g.lineTo(w, h);
	g.closePath();
	g.fill();
}

/** A far wall snaking along a ridge, painted: a pale line with teeth. */
function farWall(g: CanvasRenderingContext2D, w: number, h: number, seed: number, y: number, color: string): void {
	const r = rng(seed);
	g.fillStyle = color;
	let x = w * 0.08;
	let yy = h * y;
	while (x < w * 0.92) {
		const run = 30 + r() * 70;
		const dy = (r() - 0.5) * h * 0.06;
		for (let k = 0; k < run; k += 6) {
			const py = yy + (dy * k) / run;
			g.fillRect(x + k, py - 5, 6, 5);
			if ((k / 6) % 2 === 0) g.fillRect(x + k, py - 8, 3, 3);
		}
		x += run;
		yy += dy;
		if (r() < 0.15) {
			// a watchtower
			g.fillRect(x - 4, yy - 16, 9, 16);
		}
		if (r() < 0.2) x += 40 + r() * 80;
	}
}

export function buildWall(ctx: GameContext): Wall {
	const { scene } = ctx;
	const light: Daylight = daylight(ctx, 'golden', {
		shadow: 22,
		fog: [70, 260],
		tweak: { el: 14, az: -46, sunI: 3.0, top: '#3d4f8f', horizon: '#f2b27d', below: '#a07a73', fog: '#d9a98e', exposure: 0.98 }
	});

	const ground = () => -WALL_H;
	const prop: StageProp = stageProp(
		(b) => {
			// the walk itself: a stone wall seven metres high, its parapet and merlons behind the fight
			stoneWall(b, [[WALK.x0, WALL_Z], [WALK.x1, WALL_Z]], ground, { h: WALL_H, t: WALL_T, outward: 1, step: 2 });

			// the hoardings: timber decks on posts from the walk, a rail along the back
			for (const p of PLATS) {
				if (p.id !== 'west' && p.id !== 'east') continue;
				const cx = (p.x0 + p.x1) / 2;
				const w = p.x1 - p.x0;
				box(b, 'wood', I, cx, p.y - 0.13, -0.35, w + 0.1, 0.26, 2.5);
				box(b, 'timber', I, cx, p.y - 0.3, 0.93, w + 0.2, 0.26, 0.14);
				box(b, 'timber', I, cx, p.y + 1.05, -1.5, w, 0.12, 0.14);
				box(b, 'timber', I, cx, p.y + 0.5, -1.5, w, 0.08, 0.1);
				for (const x of [p.x0 + 0.18, cx, p.x1 - 0.18]) {
					box(b, 'timber', I, x, (p.y + 1.15) / 2, -1.5, 0.24, p.y + 1.15, 0.24);
					// a brace from the post out under the deck's front edge
					beam(b, 'timber', I, { x, y: p.y - 1.4, z: -1.45 }, { x, y: p.y - 0.3, z: 0.75 }, 0.14);
				}
				// a pole at the outer end with the fortress's banner
				const out = p.id === 'west' ? p.x0 + 0.1 : p.x1 - 0.1;
				banners(b, [[out, p.y, -1.6]], p.id === 'west' ? 'vermilion' : 'blue', 4.6, p.id === 'west' ? Math.PI : 0);
			}

			// the beacon tower behind the middle: stone courses from the cloud to the ledge
			const beacon = PLATS.find((p) => p.id === 'beacon')!;
			const top = beacon.y;
			const foot = -WALL_H - 1.6;
			box(b, 'courses', I, 0, (top + foot) / 2, -6.1, 5.6, top - foot, 5.6);
			// its ledge, the lip a fighter stands on, carried on three corbels
			box(b, 'stone', I, 0, top - 0.2, -1.55, beacon.x1 - beacon.x0 + 0.2, 0.4, 3.5);
			for (const x of [-1.7, 0, 1.7]) {
				box(b, 'stone', I, x, top - 0.75, -2.2, 0.55, 0.7, 2.2);
				box(b, 'stone', I, x, top - 1.3, -2.8, 0.45, 0.5, 1.2);
			}
			// a low wall round the top, open to the front
			box(b, 'courses', I, 0, top + 0.35, -8.7, 5.6, 0.7, 0.4);
			box(b, 'courses', I, -2.6, top + 0.35, -6.1, 0.4, 0.7, 5.6);
			box(b, 'courses', I, 2.6, top + 0.35, -6.1, 0.4, 0.7, 5.6);
			// the five chimneys of the signal fire (연조)
			for (let i = 0; i < 5; i++) {
				const x = -2 + i;
				cylinder(b, 'courses', I, x, top + 0.8, -6.9, 0.32, 0.4, 1.6, 8);
				cylinder(b, 'dark', I, x, top + 1.62, -6.9, 0.24, 0.24, 0.06, 8);
			}

			// rocks the wall stands on, low in the cloud at its two ends
			const r = rng(11);
			for (const side of [-1, 1]) {
				for (let k = 0; k < 4; k++) {
					const x = side * (WALK.x1 - 1 + r() * 3.5);
					const s = 1.8 + r() * 2.2;
					box(b, 'rock', I, x, foot - 0.4 + r() * 1.2, WALL_Z - 1 - r() * 3, s * 1.4, s, s * 1.2, { rot: r() * 3 });
				}
			}

			// lower runs of the same fortress, going away on the ridges behind
			const far = (pts: [number, number][], h: number, base: number) => {
				const g = () => base;
				stoneWall(b, pts, g, { h, t: 4, step: 4 });
				for (const [x, z] of pts) cylinder(b, 'rock', I, x, base - 9, z, 4, 9, 18, 6);
			};
			far([[-70, -60], [-48, -44], [-30, -40]], 5, -16);
			far([[38, -38], [56, -52], [82, -66]], 5, -18);
			far([[-20, -120], [10, -132], [40, -126]], 6, -14);
		},
		{ ground }
	);
	scene.add(prop.group);
	prop.group.traverse((o) => {
		const m = o as THREE.Mesh;
		if (m.isMesh) {
			m.castShadow = true;
			m.receiveShadow = true;
		}
	});

	// the beacon's five flames: bright, additive, never lit by anything else
	const flameGeo = new THREE.ConeGeometry(0.26, 1.1, 7, 1, true).translate(0, 0.55, 0);
	const flameMat = new THREE.MeshBasicMaterial({ color: '#ffb35a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
	const coreMat = new THREE.MeshBasicMaterial({ color: '#fff0c4', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false });
	const flames: THREE.Mesh[] = [];
	const fireY = PLATS[3].y + 1.62;
	for (let i = 0; i < 5; i++) {
		const outer = new THREE.Mesh(flameGeo, flameMat);
		const inner = new THREE.Mesh(flameGeo, coreMat);
		inner.scale.setScalar(0.55);
		outer.add(inner);
		outer.position.set(-2 + i, fireY, -6.9);
		scene.add(outer);
		flames.push(outer);
	}
	const glow = new THREE.PointLight('#ff9c4a', 26, 16, 1.6);
	glow.position.set(0, fireY + 1.2, -5.4);
	scene.add(glow);

	// the sea of cloud the wall stands in, and the ranges beyond it
	const cloudMap = painted(
		256,
		(g, s) => {
			g.fillStyle = '#e8c3b3';
			g.fillRect(0, 0, s, s);
			const r = rng(5);
			for (let i = 0; i < 90; i++) {
				const x = r() * s;
				const y = r() * s;
				const rad = 14 + r() * 40;
				const grad = g.createRadialGradient(x, y, 0, x, y, rad);
				const light = r() < 0.5;
				grad.addColorStop(0, light ? 'rgba(255,236,222,0.55)' : 'rgba(176,140,150,0.35)');
				grad.addColorStop(1, 'rgba(0,0,0,0)');
				g.fillStyle = grad;
				for (const ox of [-s, 0, s]) for (const oy of [-s, 0, s]) g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2);
			}
		},
		[14, 9]
	);
	const cloud = new THREE.Mesh(new THREE.PlaneGeometry(700, 420).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: cloudMap, fog: true }));
	cloud.position.set(0, CLOUD_Y, -170);
	cloud.renderOrder = -5;
	scene.add(cloud);

	const layers = [
		backdropLayer({
			width: 620,
			height: 90,
			x: 0,
			base: -40,
			depth: 230,
			repeat: 2,
			paint: (g, w, h) => {
				ridge(g, w, h, 3, 0.2, 0.75, '#9b8fb4', 1.2);
				ridge(g, w, h, 4, 0.45, 0.85, '#8a7fa6', 1);
			}
		}),
		backdropLayer({
			width: 420,
			height: 60,
			x: 0,
			base: -32,
			depth: 130,
			repeat: 2,
			paint: (g, w, h) => {
				ridge(g, w, h, 8, 0.35, 0.8, '#6f6789', 1.1);
				farWall(g, w, h, 9, 0.5, '#8e86a3');
			}
		})
	];
	for (const l of layers) scene.add(l);

	const fire = new THREE.Vector3(0, fireY + 0.8, -6.9);
	const shadowAt = new THREE.Vector3();

	return {
		fire,
		tick(dt, t, x) {
			prop.tick(t);
			for (let i = 0; i < flames.length; i++) {
				const f = flames[i];
				const k = Math.sin(t * 9.1 + i * 1.7) * 0.5 + Math.sin(t * 15.3 + i * 2.9) * 0.5;
				f.scale.set(1 + k * 0.08, 1 + k * 0.22, 1 + k * 0.08);
				f.rotation.y = t * 0.7 + i;
			}
			glow.intensity = 24 + Math.sin(t * 11) * 3 + Math.sin(t * 17.3) * 2;
			shadowAt.set(x, 0, 0);
			light.follow(shadowAt);
			void dt;
		},
		dispose() {
			prop.dispose();
			for (const f of flames) f.removeFromParent();
			flameGeo.dispose();
			flameMat.dispose();
			coreMat.dispose();
			glow.removeFromParent();
			glow.dispose();
			cloud.removeFromParent();
			cloud.geometry.dispose();
			(cloud.material as THREE.Material).dispose();
			cloudMap.dispose();
			for (const l of layers) {
				l.removeFromParent();
				l.geometry.dispose();
				const m = l.material as THREE.MeshBasicMaterial;
				m.map?.dispose();
				m.dispose();
			}
			light.dispose();
		}
	};
}

