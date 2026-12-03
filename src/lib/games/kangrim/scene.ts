import * as THREE from 'three';
import type { GameContext } from '../core/types';
import { daylight, disposeTree, painted, rng, speckle, type Daylight } from '../world/kit';
import { EMPTY, PLANK, SOLID, tileAt } from './physics';
import { WATER_DIP, type Level } from './level';
import { backdropLayer, buildHinterland, buildTiles, columnTop, type Hinterland } from '../world/sideon';

/**
 * The land a level is played across: its ground in the dress each section names (`look`), the land
 * behind it, water, the painted distance its `backdrop` names, and what stands about (houses, pines,
 * posts, fences). Nothing here moves by the rules: what the rules move is in `things.ts`.
 *
 * A new land on the road adds a look or a backdrop here; a level file only names them.
 */

export type Scenery = {
	root: THREE.Group;
	sun: Daylight;
	/** The height the water lies at, or null in a dry land. */
	waterY: number | null;
	/** The land behind the play strip, for standing things on. */
	land: Hinterland;
	tick(t: number, dt: number): void;
	dispose(): void;
};

/** Ground drawn beyond each end of the level, in columns, so no view looks off the edge of the world. */
const BEYOND = 46;
const FRONT = 1.2;
const BACK = 5;
const FAR = 78;

/* ------------------------------------------------------------------ looks: how a section is dressed */

type Skin = { top: [string, string, string]; side: [string, string, string]; rock?: boolean };
type Land = {
	/** The height the land behind makes for, how much it rolls, and how far back it keeps a level shelf. */
	base: number;
	roll: number;
	hold: number;
	/** Pines and rocks to the hundred square metres. */
	pines: number;
	rocks: number;
	/** Thatched houses scattered behind, besides those the level marks. */
	houses: number;
	tones: [string, string, string];
};

const SKINS: Record<string, Skin> = {
	village: { top: ['#b9a27c', '#d6c4a0', '#8a7354'], side: ['#8b7050', '#a98b66', '#5e4a34'] },
	terraces: { top: ['#7c9f52', '#a6c676', '#4f7a3a'], side: ['#84694a', '#a48660', '#5a4530'] },
	river: { top: ['#869c5c', '#b1bf82', '#587544'], side: ['#6f6957', '#8f8870', '#474334'] },
	pass: { top: ['#9c988c', '#c2beb2', '#6c695f'], side: ['#7d796f', '#a09c90', '#4c4a43'], rock: true },
	shore: { top: ['#d9c89c', '#efe2bb', '#b29d70'], side: ['#b49c6f', '#cfb98c', '#8a7550'] }
};

const LANDS: Record<string, Land> = {
	village: { base: 6.5, roll: 1.8, hold: 0.44, pines: 0.07, rocks: 0, houses: 7, tones: ['#93a85a', '#c4b468', '#6f8f4a'] },
	terraces: { base: 17, roll: 2.4, hold: 0.34, pines: 0.12, rocks: 0.02, houses: 1, tones: ['#7fb04f', '#a3c86c', '#5f9a57'] },
	river: { base: 6, roll: 2, hold: 0.12, pines: 0.3, rocks: 0.05, houses: 0, tones: ['#7c9a52', '#a7a26a', '#5d8448'] },
	pass: { base: 38, roll: 7, hold: 0, pines: 0.5, rocks: 0.3, houses: 0, tones: ['#8f8b7c', '#6f7a5a', '#4f6a46'] },
	shore: { base: 0.4, roll: 0.5, hold: 0.3, pines: 0.1, rocks: 0.04, houses: 0, tones: ['#dccb9f', '#cdbf8f', '#a9b07a'] }
};
const lookOf = (id: string) => (SKINS[id] ? id : 'village');

/* ------------------------------------------------------------------ small tools */

const hash2 = (x: number, y: number) => {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return s - Math.floor(s);
};
/** Smooth noise, 0..1. */
function noise(x: number, y: number): number {
	const xi = Math.floor(x);
	const yi = Math.floor(y);
	const fx = x - xi;
	const fy = y - yi;
	const u = fx * fx * (3 - 2 * fx);
	const v = fy * fy * (3 - 2 * fy);
	const a = hash2(xi, yi);
	const b = hash2(xi + 1, yi);
	const c = hash2(xi, yi + 1);
	const d = hash2(xi + 1, yi + 1);
	return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function grain(tones: [string, string, string], more?: (g: CanvasRenderingContext2D, s: number) => void): THREE.MeshStandardMaterial {
	const map = painted(256, (g, s) => {
		g.fillStyle = tones[0];
		g.fillRect(0, 0, s, s);
		speckle(g, s, 2400, tones[1], tones[2], 2.6, tones[0].charCodeAt(2) + tones[1].charCodeAt(3));
		more?.(g, s);
	});
	return new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0 });
}

/** The cut face of earth: beds of soil with stones in them. Rock is cracked instead. */
function strata(tones: [string, string, string], rock = false): THREE.MeshStandardMaterial {
	return grain(tones, (g, s) => {
		const r = rng(tones[0].charCodeAt(3) * 7 + 3);
		g.strokeStyle = tones[2];
		for (let i = 0; i < (rock ? 9 : 6); i++) {
			g.globalAlpha = 0.18 + r() * 0.2;
			g.lineWidth = 1 + r() * 2.2;
			g.beginPath();
			const y0 = ((i + r() * 0.6) * s) / (rock ? 9 : 6);
			const tilt = rock ? (r() - 0.5) * 60 : 0;
			g.moveTo(0, y0);
			for (let x = 0; x <= s; x += 32) g.lineTo(x, y0 + (tilt * x) / s + Math.sin((x / s) * Math.PI * 2 * (1 + i)) * (rock ? 2 : 5));
			g.stroke();
		}
		for (let i = 0; i < (rock ? 5 : 16); i++) {
			g.globalAlpha = 0.28;
			g.fillStyle = r() > 0.5 ? tones[1] : tones[2];
			g.beginPath();
			g.ellipse(r() * s, r() * s, 3 + r() * 7, 2 + r() * 4, r() * 3, 0, 7);
			g.fill();
		}
		if (rock) {
			g.strokeStyle = tones[2];
			g.globalAlpha = 0.35;
			g.lineWidth = 1.4;
			for (let i = 0; i < 7; i++) {
				g.beginPath();
				let x = r() * s;
				let y = 0;
				g.moveTo(x, y);
				while (y < s) {
					x += (r() - 0.5) * 26;
					y += 18 + r() * 30;
					g.lineTo(x, y);
				}
				g.stroke();
			}
		}
		g.globalAlpha = 1;
	});
}

/** Join plain geometries into one, positions and normals only. */
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const pos: number[] = [];
	const nor: number[] = [];
	for (const p of parts) {
		const g = p.index ? p.toNonIndexed() : p;
		pos.push(...(g.getAttribute('position').array as Float32Array));
		nor.push(...(g.getAttribute('normal').array as Float32Array));
		if (g !== p) g.dispose();
		p.dispose();
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	return out;
}

/* ------------------------------------------------------------------ painted distance */

type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;

/** Rub out the west end of a sheet, so the land gives way to open sea. */
function fadeWest(g: CanvasRenderingContext2D, w: number, h: number, share: number): void {
	g.globalCompositeOperation = 'destination-out';
	const grad = g.createLinearGradient(0, 0, w * share, 0);
	grad.addColorStop(0, 'rgba(0,0,0,1)');
	grad.addColorStop(0.55, 'rgba(0,0,0,0.85)');
	grad.addColorStop(1, 'rgba(0,0,0,0)');
	g.fillStyle = grad;
	g.fillRect(0, 0, w * share, h);
	g.globalCompositeOperation = 'source-over';
}

function ridge(g: CanvasRenderingContext2D, w: number, h: number, y: (x: number) => number, top: string, foot: string, mist = 0): void {
	let hi = h;
	g.beginPath();
	g.moveTo(0, h);
	for (let x = 0; x <= w; x += 4) {
		const v = y(x);
		hi = Math.min(hi, v);
		g.lineTo(x, v);
	}
	g.lineTo(w, h);
	g.closePath();
	const grad = g.createLinearGradient(0, hi, 0, h);
	grad.addColorStop(0, top);
	grad.addColorStop(1, foot);
	g.fillStyle = grad;
	g.fill();
	if (mist > 0) {
		const m = g.createLinearGradient(0, h * 0.55, 0, h);
		m.addColorStop(0, 'rgba(232,238,240,0)');
		m.addColorStop(1, `rgba(232,238,240,${mist})`);
		g.fillStyle = m;
		g.fillRect(0, h * 0.5, w, h * 0.5);
	}
}

/** Near hills: round, wooded, green going blue with the air. */
const paintHills: Painter = (g, w, h) => {
	const r = rng(71);
	const wave = (x: number, k: number) => Math.sin((x / w) * Math.PI * 2 * (2 + k) + k * 1.7) * 0.5 + Math.sin((x / w) * Math.PI * 2 * (5 + k * 2) + k) * 0.28 + Math.sin((x / w) * Math.PI * 2 * (11 + k) + 2.1 * k) * 0.12;
	const tops = ['#8fa893', '#6f9070', '#557a52'];
	const feet = ['#a9bba6', '#86a482', '#6c8f62'];
	for (let k = 0; k < 3; k++) {
		const y = (x: number) => h * (0.4 + k * 0.14) - wave(x, k) * h * (0.2 - k * 0.03);
		ridge(g, w, h, y, tops[k], feet[k], 0.25 - k * 0.08);
		// pines along the skyline and scattered down the slope
		g.fillStyle = k === 2 ? '#3c5f40' : k === 1 ? '#56785a' : '#789680';
		for (let i = 0; i < 520; i++) {
			const x = r() * w;
			const down = r() * r() * h * 0.3;
			const s = (1.6 + r() * 2.6) * (0.7 + k * 0.3);
			g.globalAlpha = 0.5 + r() * 0.4;
			g.beginPath();
			g.ellipse(x, y(x) + down - s * 0.4, s * 1.5, s, 0, 0, 7);
			g.fill();
		}
		g.globalAlpha = 1;
	}
	fadeWest(g, w, h, 0.16);
};

/** Mountains beyond: ridge behind ridge, each paler, mist lying at their feet. */
const paintRidges: Painter = (g, w, h) => {
	const peak = (x: number, k: number) => {
		const u = (x / w) * Math.PI * 2;
		return Math.abs(Math.sin(u * (1.5 + k * 0.7) + k * 2.3)) * 0.55 + Math.abs(Math.sin(u * (4 + k) + k)) * 0.3 + Math.sin(u * (13 + k * 3)) * 0.07;
	};
	const tops = ['#b7c5d3', '#9fb1c4', '#8399ae', '#6f879c'];
	const feet = ['#d3dde4', '#c2cfd9', '#aebecb', '#9db0bf'];
	for (let k = 0; k < 4; k++) {
		const y = (x: number) => h * (0.52 + k * 0.1) - peak(x, k) * h * (0.42 - k * 0.07);
		ridge(g, w, h, y, tops[k], feet[k], 0.5 - k * 0.08);
	}
	fadeWest(g, w, h, 0.3);
};

/** The far sheet: the sea to the west with its islands, the last pale ranges to the east. */
const paintSea: Painter = (g, w, h) => {
	const horizon = h * 0.7;
	// ranges at the edge of sight, sinking into the sea as a headland
	const far = (x: number, k: number) => {
		const u = x / w;
		const land = Math.max(0, Math.min(1, (u - 0.34 - k * 0.05) / 0.22));
		const up = Math.abs(Math.sin(u * 21 + k * 1.9)) * 0.5 + Math.abs(Math.sin(u * 47 + k)) * 0.22 + 0.25;
		return horizon - up * land * h * (0.2 - k * 0.05);
	};
	ridge(g, w, horizon + 2, (x) => far(x, 0), '#c9d5df', '#dbe4ea');
	ridge(g, w, horizon + 2, (x) => far(x, 1), '#b9c8d5', '#d3dee6');
	// the sea itself, and the plain east of it
	const sea = g.createLinearGradient(0, horizon, 0, h);
	sea.addColorStop(0, '#cfe0e6');
	sea.addColorStop(0.12, '#8fbccd');
	sea.addColorStop(1, '#3f7f9c');
	g.fillStyle = sea;
	g.fillRect(0, horizon, w, h - horizon);
	const plain = g.createLinearGradient(w * 0.42, 0, w * 0.62, 0);
	plain.addColorStop(0, 'rgba(176,196,170,0)');
	plain.addColorStop(1, 'rgba(176,196,170,1)');
	g.fillStyle = plain;
	g.fillRect(w * 0.42, horizon, w * 0.58, h - horizon);
	// islands on the western water
	const r = rng(19);
	for (let i = 0; i < 9; i++) {
		const x = w * (0.03 + r() * 0.36);
		const wide = 26 + r() * 90;
		const tall = 5 + r() * 16;
		const y = horizon + 1 + r() * h * 0.035;
		g.fillStyle = r() > 0.5 ? '#8ba3b4' : '#9db3c2';
		g.beginPath();
		g.moveTo(x - wide / 2, y);
		g.quadraticCurveTo(x - wide * 0.2, y - tall * 1.5, x + wide * 0.1, y - tall);
		g.quadraticCurveTo(x + wide * 0.3, y - tall * 1.2, x + wide / 2, y);
		g.closePath();
		g.fill();
	}
	// light on the water
	g.strokeStyle = 'rgba(255,255,255,0.35)';
	g.lineWidth = 1;
	for (let i = 0; i < 160; i++) {
		const x = r() * w * 0.5;
		const y = horizon + 3 + r() * r() * (h - horizon) * 0.8;
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + 6 + r() * 26, y);
		g.stroke();
	}
	// haze along the horizon
	const haze = g.createLinearGradient(0, horizon - h * 0.05, 0, horizon + h * 0.04);
	haze.addColorStop(0, 'rgba(214,226,232,0)');
	haze.addColorStop(0.55, 'rgba(214,226,232,0.85)');
	haze.addColorStop(1, 'rgba(214,226,232,0)');
	g.fillStyle = haze;
	g.fillRect(0, horizon - h * 0.05, w, h * 0.09);
};

type Sheet = { paint: Painter; depth: number; height: number; base: number; size: [number, number] };
/** A backdrop is three sheets, near to far. */
const BACKDROPS: Record<string, Sheet[]> = {
	samhan: [
		{ paint: paintHills, depth: 104, height: 70, base: -12, size: [4096, 512] },
		{ paint: paintRidges, depth: 200, height: 150, base: -30, size: [4096, 512] },
		{ paint: paintSea, depth: 360, height: 230, base: -66, size: [4096, 1024] }
	]
};

/* ------------------------------------------------------------------ the whole of it */

export function buildScenery(ctx: GameContext, level: Level): Scenery {
	const root = new THREE.Group();
	root.name = 'scenery';
	ctx.scene.add(root);
	const low = ctx.quality() === 'low';
	const sun = daylight(ctx, 'day', { shadow: 30, fog: [90, 640], tweak: { az: 32, el: 48 } });
	const { w, h, grid } = level;
	const rand = rng(level.w * 31 + level.h);

	/* ---- the grid as it is drawn: barriers are things, not earth; beyond the ends the last column carries on */
	const shut = new Set<number>();
	for (const k of level.guardians) for (const [cx, cy] of k.barrier) shut.add(cy * w + cx);
	const tile = (cx: number, cy: number) => {
		const c = Math.max(0, Math.min(w - 1, cx));
		if (cy < 0 || cy >= h) return EMPTY;
		const t = shut.has(cy * w + c) ? EMPTY : tileAt(grid, c, cy);
		return c !== cx && t === PLANK ? EMPTY : t;
	};
	const wide = w + BEYOND * 2;
	const spanOf = (x: number) => {
		for (const s of level.spans) if (x < s.x1) return s;
		return level.spans[level.spans.length - 1];
	};

	let wetTop = -1;
	for (let cy = 0; cy < h; cy++) for (let cx = 0; cx < w; cx++) if (level.wet[cy * w + cx]) wetTop = Math.max(wetTop, cy);
	const waterY = wetTop < 0 ? null : wetTop + 1 - WATER_DIP;
	const wetCol = (cx: number) => {
		const c = Math.max(0, Math.min(w - 1, Math.floor(cx)));
		for (let cy = 0; cy < h; cy++) if (level.wet[cy * w + c]) return true;
		return false;
	};

	/* ---- the ground of the play strip */
	const looks = [...new Set(level.spans.map((s) => lookOf(s.look)))];
	const skins = looks.map((id) => ({ top: grain(SKINS[id].top), side: strata(SKINS[id].side, SKINS[id].rock) }));
	const boards = grain(['#8a6844', '#b08a5c', '#573f27'], (g, s) => {
		g.strokeStyle = 'rgba(30,20,10,0.5)';
		g.lineWidth = 2;
		for (let i = 0; i <= 8; i++) {
			g.beginPath();
			g.moveTo((i * s) / 8, 0);
			g.lineTo((i * s) / 8, s);
			g.stroke();
		}
	});
	const tiles = buildTiles(wide, h, (cx, cy) => tile(cx - BEYOND, cy), {
		skins,
		skin: (cx) => looks.indexOf(lookOf(spanOf(cx - BEYOND).look)),
		plank: boards,
		front: FRONT,
		back: BACK,
		grain: 4,
		skirt: 14,
		posts: true
	});
	tiles.position.x = -BEYOND;
	root.add(tiles);

	/* ---- the land behind */
	const landOf = (x: number) => LANDS[lookOf(spanOf(x).look)];
	const blur = (f: (l: Land, x: number) => number, reach: number) => {
		const raw = new Float32Array(wide);
		for (let i = 0; i < wide; i++) raw[i] = f(landOf(i - BEYOND + 0.5), i - BEYOND + 0.5);
		const out = new Float32Array(wide);
		for (let i = 0; i < wide; i++) {
			let sum = 0;
			let n = 0;
			for (let k = -reach; k <= reach; k++) {
				sum += raw[Math.max(0, Math.min(wide - 1, i + k))];
				n++;
			}
			out[i] = sum / n;
		}
		return (x: number) => out[Math.max(0, Math.min(wide - 1, Math.floor(x + BEYOND)))];
	};
	const bed = waterY == null ? 0 : waterY - 1.7;
	const baseAt = blur((l, x) => (wetCol(x) ? bed : l.base), 9);
	const rollAt = blur((l, x) => (wetCol(x) ? 0.2 : l.roll), 9);
	const holdAt = blur((l) => l.hold, 5);
	const stripTop = (x: number) => {
		const c = Math.floor(x);
		return columnTop(h, tile, c, wetCol(c) ? bed : 0);
	};
	const tone = Object.fromEntries(Object.entries(LANDS).map(([id, l]) => [id, l.tones.map((c) => new THREE.Color(c))])) as Record<string, THREE.Color[]>;
	const SAND = new THREE.Color('#c9bb8d');
	const BED = new THREE.Color('#566a5c');
	const PADDY = new THREE.Color('#9dbdb2');
	const ROCK = new THREE.Color('#9a968a');
	const land = buildHinterland({
		x0: -BEYOND,
		x1: w + BEYOND,
		height: stripTop,
		near: BACK,
		far: FAR,
		base: baseAt,
		roll: (x, z) => (noise(x * 0.05, z * 0.05) - 0.4) * rollAt(x) * 2 + (noise(x * 0.17, z * 0.17) - 0.5) * rollAt(x) * 0.5,
		hold: holdAt,
		rows: low ? 14 : 20,
		smooth: 1,
		color(x, z, y, out) {
			const id = lookOf(spanOf(x + (noise(x * 0.07, z * 0.07) - 0.5) * 16).look);
			const t = tone[id];
			const n = noise(x * 0.16, z * 0.16);
			const plot = hash2(Math.floor((x + z * 0.35) / 8), Math.floor(z / 6));
			if (waterY != null && y < waterY - 0.05) out.copy(BED);
			else if (waterY != null && y < waterY + 0.55) out.copy(SAND);
			else if (id === 'village') out.copy(plot < 0.34 ? t[0] : plot < 0.68 ? t[1] : t[2]).lerp(t[0], n * 0.35);
			else if (id === 'terraces') out.copy(plot < 0.2 ? PADDY : plot < 0.6 ? t[0] : t[1]).lerp(t[2], n * 0.3);
			else if (id === 'pass') out.copy(t[0]).lerp(n > 0.5 ? t[2] : t[1], Math.min(1, Math.abs(n - 0.5) * 3)).lerp(ROCK, Math.max(0, Math.min(0.7, (y - 24) / 20)));
			else out.copy(t[0]).lerp(t[2], n).lerp(t[1], plot * 0.3);
		}
	});
	root.add(land.mesh);

	/* ---- water: one sheet under everything, showing wherever the land dips below it */
	let ripple: THREE.Texture | null = null;
	if (waterY != null) {
		ripple = painted(256, (g, s) => {
			g.fillStyle = '#3f7f97';
			g.fillRect(0, 0, s, s);
			speckle(g, s, 900, '#8fc6d4', '#2a5f78', 3, 5);
			g.strokeStyle = 'rgba(214,238,242,0.4)';
			g.lineWidth = 1.2;
			const r = rng(5);
			for (let i = 0; i < 70; i++) {
				const x = r() * s;
				const y = r() * s;
				g.beginPath();
				g.moveTo(x, y);
				g.quadraticCurveTo(x + 9, y - 2, x + 18 + r() * 14, y);
				g.stroke();
			}
		});
		const span = w + BEYOND * 2 + 900;
		const deep = 700;
		ripple.repeat.set(span / 9, deep / 9);
		const sheet = new THREE.Mesh(new THREE.PlaneGeometry(span, deep).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: ripple, roughness: 0.2, metalness: 0.15 }));
		sheet.position.set(w / 2, waterY, FRONT - deep / 2);
		sheet.receiveShadow = true;
		sheet.name = 'water';
		root.add(sheet);
		// the cut face of the water, where the strip is sliced
		const pos: number[] = [];
		const uv: number[] = [];
		for (let cx = -BEYOND; cx < w + BEYOND; ) {
			if (!wetCol(cx) || tile(cx, wetTop) !== EMPTY) {
				cx++;
				continue;
			}
			const x0 = cx;
			while (cx < w + BEYOND && wetCol(cx) && tile(cx, wetTop) === EMPTY) cx++;
			pos.push(x0, -14, FRONT, cx, -14, FRONT, cx, waterY, FRONT, x0, -14, FRONT, cx, waterY, FRONT, x0, waterY, FRONT);
			uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
		}
		if (pos.length) {
			const g = new THREE.BufferGeometry();
			g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
			g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
			const body = painted(64, (c, s) => {
				const grad = c.createLinearGradient(0, 0, 0, s);
				grad.addColorStop(0, '#a9d6dd');
				grad.addColorStop(0.012, '#4f93a8');
				grad.addColorStop(0.3, '#2f6f86');
				grad.addColorStop(1, '#173f52');
				c.fillStyle = grad;
				c.fillRect(0, 0, s, s);
			});
			const face = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: body }));
			face.name = 'water-face';
			root.add(face);
		}
	}

	/* ---- the painted distance */
	for (const s of BACKDROPS[level.file.backdrop] ?? BACKDROPS.samhan) {
		// wide enough for the widest view from either end of the level
		const width = w + 2 * (s.depth + 80) * 0.72 + 80;
		root.add(backdropLayer({ paint: s.paint, size: s.size, width, height: s.height, x: w / 2, base: s.base, depth: s.depth }));
	}

	/* ---- pines and rocks, each one mesh drawn many times */
	const trunk = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(0.22, 1.5, 0.05), new THREE.Vector3(-0.12, 3, 0), new THREE.Vector3(0.28, 4.3, 0.08)]), 8, 0.14, 6);
	const clump = (x: number, y: number, z: number, r: number) => new THREE.IcosahedronGeometry(r, 1).scale(1, 0.4, 0.85).translate(x, y, z);
	const canopy = join([clump(0.45, 4.5, 0.1, 1.55), clump(-0.75, 3.6, 0, 1.1), clump(1.0, 3.35, -0.2, 0.95)]);
	canopy.computeVertexNormals();
	const places: { x: number; y: number; z: number; s: number; r: number }[] = [];
	const homes0 = level.props.filter((p) => p.kind === 'house').map((p) => ({ x: p.x, z: -(BACK + 6) }));
	const rocks: { x: number; y: number; z: number; s: number; r: number }[] = [];
	for (const p of level.props) if (p.kind === 'pine') places.push({ x: p.x + (rand() - 0.5) * 0.4, y: p.y, z: -2.5 - rand() * 1.9, s: 0.9 + rand() * 0.45, r: rand() * 6 });
	const area = (w + BEYOND * 2) * (FAR - BACK);
	const tries = Math.round((area / 100) * (low ? 3 : 6));
	for (let i = 0; i < tries; i++) {
		const x = -BEYOND + rand() * (w + BEYOND * 2);
		const z = -(BACK + 2.5 + Math.pow(rand(), 1.4) * (FAR - BACK - 4));
		const l = landOf(x);
		const y = land.height(x, z);
		if (waterY != null && y < waterY + 0.5) continue;
		const pick = rand();
		if (homes0.some((o) => Math.hypot(o.x - x, o.z - z) < 6)) continue;
		if (pick < l.pines) places.push({ x, y, z, s: 0.8 + rand() * 0.9, r: rand() * 6 });
		else if (pick > 1 - l.rocks) rocks.push({ x, y, z, s: 0.5 + rand() * 1.6, r: rand() * 6 });
	}
	const dummy = new THREE.Object3D();
	/** One mesh drawn many times, cut into stretches of road so that only what is near the view is drawn at all. */
	const STRETCH = 48;
	const many = (geo: THREE.BufferGeometry, mat: THREE.Material, list: typeof places, squash = false, name = '') => {
		const parts = new Map<number, typeof places>();
		for (const p of list) {
			const k = Math.floor(p.x / STRETCH);
			const part = parts.get(k);
			if (part) part.push(p);
			else parts.set(k, [p]);
		}
		for (const part of parts.values()) {
			const m = new THREE.InstancedMesh(geo, mat, part.length);
			part.forEach((p, i) => {
				dummy.position.set(p.x, p.y, p.z);
				dummy.rotation.set(0, p.r, 0);
				if (squash) dummy.scale.set(p.s * 1.3, p.s * 0.75, p.s);
				else dummy.scale.setScalar(p.s);
				dummy.updateMatrix();
				m.setMatrixAt(i, dummy.matrix);
			});
			m.instanceMatrix.needsUpdate = true;
			m.computeBoundingSphere();
			m.castShadow = true;
			m.receiveShadow = true;
			m.name = name;
			root.add(m);
		}
	};
	many(trunk, new THREE.MeshStandardMaterial({ color: '#8a5640', roughness: 0.9 }), places);
	many(canopy, new THREE.MeshStandardMaterial({ color: '#3f7448', roughness: 0.95, flatShading: true, emissive: '#16301d', emissiveIntensity: 0.6 }), places);
	many(new THREE.IcosahedronGeometry(0.7, 0), new THREE.MeshStandardMaterial({ color: '#8d897e', roughness: 0.95, flatShading: true }), rocks, true);

	/* ---- thatched cottages: clay walls on a stone footing under a round roof of straw, each part one mesh drawn many times */
	const homes: { x: number; y: number; z: number; s: number; r: number }[] = [];
	for (const p of level.props) if (p.kind === 'house') homes.push({ x: p.x, y: 0, z: -(BACK + 5.4 + rand() * 1.6), r: (rand() - 0.5) * 0.3, s: 1 });
	for (const sp of level.spans) {
		const l = LANDS[lookOf(sp.look)];
		for (let i = 0; i < l.houses; i++) {
			const x = sp.x0 + 4 + rand() * (sp.x1 - sp.x0 - 8);
			const z = -(BACK + 17 + rand() * 30);
			if (homes.some((o) => Math.hypot(o.x - x, o.z - z) < 11)) continue;
			// nobody builds in a gully or across a bank: a scattered house wants dry, level ground
			const hs = [land.height(x - 3, z), land.height(x + 3, z), land.height(x, z - 1.5), land.height(x, z + 1.5)];
			const lowest = Math.min(...hs);
			if (Math.max(...hs) - lowest > 1.3 || (waterY != null && lowest < waterY + 0.9)) continue;
			homes.push({ x, y: 0, z, r: (rand() - 0.5) * 1.3, s: 0.9 + rand() * 0.25 });
		}
	}
	for (const o of homes) o.y = Math.min(land.height(o.x - 3, o.z), land.height(o.x + 3, o.z), land.height(o.x, o.z - 1.5), land.height(o.x, o.z + 1.5)) - 0.08;
	if (homes.length) {
		const clay = new THREE.MeshStandardMaterial({
			roughness: 0.95,
			map: painted(256, (g, s) => {
				g.fillStyle = '#cdb68c';
				g.fillRect(0, 0, s, s);
				speckle(g, s, 900, '#e2cfa6', '#a48a62', 2.4, 9);
				// posts and a sill of dark timber, a plank door, a paper window
				g.fillStyle = '#4f3a26';
				for (let i = 0; i <= 3; i++) g.fillRect((i * s) / 3 - (i === 3 ? 10 : i ? 5 : 0), 0, 10, s);
				g.fillRect(0, 0, s, 9);
				g.fillRect(0, s - 12, s, 12);
				g.fillStyle = '#6a4a2e';
				g.fillRect(s * 0.4, s * 0.3, s * 0.2, s * 0.66);
				g.strokeStyle = '#2f2114';
				g.lineWidth = 3;
				g.strokeRect(s * 0.4, s * 0.3, s * 0.2, s * 0.66);
				g.beginPath();
				g.moveTo(s * 0.5, s * 0.3);
				g.lineTo(s * 0.5, s * 0.96);
				g.stroke();
				g.fillStyle = '#efe6cf';
				g.fillRect(s * 0.74, s * 0.36, s * 0.16, s * 0.24);
				g.lineWidth = 2;
				g.strokeRect(s * 0.74, s * 0.36, s * 0.16, s * 0.24);
				for (let i = 1; i < 4; i++) {
					g.beginPath();
					g.moveTo(s * 0.74 + (i * s * 0.16) / 4, s * 0.36);
					g.lineTo(s * 0.74 + (i * s * 0.16) / 4, s * 0.6);
					g.stroke();
				}
			})
		});
		const straw = new THREE.MeshStandardMaterial({
			roughness: 1,
			side: THREE.DoubleSide,
			map: painted(256, (g, s) => {
				g.fillStyle = '#c9a85c';
				g.fillRect(0, 0, s, s);
				speckle(g, s, 700, '#e6cb86', '#93763a', 2, 21);
				// the straw lies in courses, combed down from the ridge
				g.lineWidth = 1;
				for (let i = 0; i < 420; i++) {
					g.strokeStyle = hash2(i, 3) > 0.5 ? 'rgba(120,92,40,0.35)' : 'rgba(240,220,160,0.3)';
					const x = hash2(i, 7) * s;
					const y = hash2(i, 11) * s;
					g.beginPath();
					g.moveTo(x, y);
					g.lineTo(x + (hash2(i, 5) - 0.5) * 5, y + 10 + hash2(i, 9) * 16);
					g.stroke();
				}
				g.strokeStyle = 'rgba(110,84,36,0.5)';
				g.lineWidth = 2;
				for (let i = 1; i < 6; i++) {
					g.beginPath();
					g.moveTo(0, (i * s) / 6);
					g.lineTo(s, (i * s) / 6);
					g.stroke();
				}
			})
		});
		const footing = new THREE.MeshStandardMaterial({ color: '#8e8a7f', roughness: 0.95 });
		const dark = new THREE.MeshStandardMaterial({ color: '#5a4226', roughness: 0.9 });
		const wallGeo = new THREE.BoxGeometry(6, 2, 3.5).translate(0, 1.3, 0);
		const footGeo = new THREE.BoxGeometry(6.9, 0.9, 4.3).translate(0, -0.1, 0);
		// a mound of thatch: half a ball drawn out along the house, with eaves that hang over the walls
		const roofGeo = new THREE.SphereGeometry(1, 20, 9, 0, Math.PI * 2, 0, Math.PI / 2).scale(4.0, 1.7, 2.75).translate(0, 2.2, 0);
		const ridgeGeo = new THREE.CylinderGeometry(0.11, 0.11, 4.4, 6).rotateZ(Math.PI / 2).translate(0, 3.9, 0);
		const deckGeo = new THREE.BoxGeometry(3.2, 0.22, 0.9).translate(0.4, 0.5, 2.15);
		const each = (geo: THREE.BufferGeometry, mat: THREE.Material) => many(geo, mat, homes, false, 'cottages');
		each(wallGeo, clay);
		each(footGeo, footing);
		each(roofGeo, straw);
		each(ridgeGeo, dark);
		each(deckGeo, dark);
	}

	/* ---- spirit posts and fences at the roadside */
	const wood = new THREE.MeshStandardMaterial({ color: '#6b4a2f', roughness: 0.9 });
	const face = new THREE.MeshStandardMaterial({
		roughness: 0.9,
		map: painted(128, (g, s) => {
			g.fillStyle = '#6b4a2f';
			g.fillRect(0, 0, s, s);
			speckle(g, s, 300, '#8a6844', '#3f2a18', 2, 3);
			// the carved face of a village post: wide eyes, a long nose, bared teeth
			const cx = s * 0.5;
			g.fillStyle = '#f1e6cf';
			for (const dx of [-1, 1]) {
				g.beginPath();
				g.ellipse(cx + dx * s * 0.09, s * 0.3, s * 0.06, s * 0.075, 0, 0, 7);
				g.fill();
			}
			g.fillStyle = '#17110c';
			for (const dx of [-1, 1]) {
				g.beginPath();
				g.arc(cx + dx * s * 0.09, s * 0.31, s * 0.024, 0, 7);
				g.fill();
			}
			g.strokeStyle = '#2a1a0e';
			g.lineWidth = 4;
			g.beginPath();
			g.moveTo(cx, s * 0.34);
			g.lineTo(cx, s * 0.56);
			g.moveTo(cx - s * 0.16, s * 0.2);
			g.lineTo(cx - s * 0.03, s * 0.24);
			g.moveTo(cx + s * 0.16, s * 0.2);
			g.lineTo(cx + s * 0.03, s * 0.24);
			g.stroke();
			g.fillStyle = '#f1e6cf';
			g.fillRect(cx - s * 0.13, s * 0.66, s * 0.26, s * 0.1);
			g.lineWidth = 2;
			g.strokeRect(cx - s * 0.13, s * 0.66, s * 0.26, s * 0.1);
			for (let i = 1; i < 5; i++) {
				g.beginPath();
				g.moveTo(cx - s * 0.13 + (i * s * 0.26) / 5, s * 0.66);
				g.lineTo(cx - s * 0.13 + (i * s * 0.26) / 5, s * 0.76);
				g.stroke();
			}
		})
	});
	const postGeo = new THREE.CylinderGeometry(0.17, 0.22, 1.9, 10).translate(0, 0.95, 0);
	// the head is turned so its carved side looks out at the road
	const headGeo = new THREE.CylinderGeometry(0.25, 0.2, 0.95, 14).rotateY(-Math.PI / 2).translate(0, 2.35, 0);
	const capGeo = new THREE.CylinderGeometry(0.1, 0.3, 0.3, 8).translate(0, 2.96, 0);
	const stakeGeo = new THREE.BoxGeometry(0.07, 1.25, 0.07).translate(0, 0.62, 0);
	const railGeo = new THREE.BoxGeometry(1.04, 0.06, 0.05);
	let side = 1;
	for (const p of level.props) {
		if (p.kind === 'post') {
			const g = new THREE.Group();
			g.add(new THREE.Mesh(postGeo, wood), new THREE.Mesh(headGeo, face), new THREE.Mesh(capGeo, wood));
			g.position.set(p.x, p.y, side > 0 ? -1.75 : -2.6);
			g.rotation.y = side * 0.35;
			g.scale.setScalar(side > 0 ? 1.08 : 0.96);
			g.traverse((o) => (o.castShadow = true));
			root.add(g);
			side = -side;
		} else if (p.kind === 'fence') {
			const g = new THREE.Group();
			for (let i = 0; i < 5; i++) {
				const s = new THREE.Mesh(stakeGeo, wood);
				s.position.set(-0.4 + i * 0.2, 0, 0);
				s.rotation.z = (hash2(p.x, i) - 0.5) * 0.14;
				s.scale.y = 0.85 + hash2(i, p.x) * 0.3;
				g.add(s);
			}
			for (const y of [0.4, 0.95]) {
				const r = new THREE.Mesh(railGeo, wood);
				r.position.y = y;
				g.add(r);
			}
			g.position.set(p.x, p.y, -1.5);
			g.traverse((o) => (o.castShadow = true));
			root.add(g);
		}
	}

	return {
		root,
		sun,
		waterY,
		land,
		tick(t) {
			if (ripple) ripple.offset.set(t * 0.012, t * 0.02);
		},
		dispose() {
			disposeTree(root);
			sun.dispose();
		}
	};
}

/** How wide a `SOLID` run is where a thing stands, for the things file: the nearest ground east of `x` that stands above the water. */
export function bankEast(level: Level, x: number, above: number): { x: number; y: number } | null {
	for (let cx = Math.floor(x); cx < level.w; cx++) {
		for (let cy = level.h - 1; cy >= 0; cy--) {
			if (tileAt(level.grid, cx, cy) === SOLID) {
				if (cy + 1 > above) return { x: cx, y: cy + 1 };
				break;
			}
		}
	}
	return null;
}
