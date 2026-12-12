import * as THREE from 'three';
import { rng } from './geo';

/**
 * Surfaces for the museum gallery: procedural PBR maps (hammered gold, forged iron, silk weave and
 * damask, feather vanes), soft things that move in the wind (feathers, ribbons, draped tablecloths),
 * and the materials built on them.
 */

/* ------------------------------------------------------------------ wind */

/** One clock and one strength for everything soft in the gallery; the site ticks them. */
export const WIND = { t: { value: 0 }, k: { value: 0 } };

const WIND_PARS = /* glsl */ `
attribute vec3 sway;
uniform float uWindT;
uniform float uWindK;`;

/** The hall's wind blows one way only: along the rows, from the viewer's left to the right. */
const WIND_MOVE = /* glsl */ `
{
	float swayLen = length(sway);
	if (swayLen > 0.0 && uWindK > 0.0) {
		#ifdef USE_INSTANCING
			// each hung spangle trembles on its own wire: one phase per instance
			mat4 swayM = modelMatrix * instanceMatrix;
			vec3 swayAt = (swayM * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
			float swayOwn = fract(sin(dot(swayAt, vec3(127.1, 311.7, 74.7))) * 43758.5453) * 6.2832;
			float swayRate = 1.9;
		#else
			mat4 swayM = modelMatrix;
			vec3 swayAt = (swayM * vec4(position, 1.0)).xyz;
			float swayOwn = 0.0;
			float swayRate = 1.0;
		#endif
		vec3 windTo = vec3(1.0, 0.0, 0.0);
		float along = dot(swayAt, windTo);
		// gust fronts roll down the hall: a slow swell with a sharper front riding on it
		float swell = 0.5 + 0.5 * sin(uWindT * 0.55 - along * 0.42);
		float front = 0.5 + 0.5 * sin(uWindT * 1.35 - along * 1.1 + sin(uWindT * 0.31) * 2.0);
		float gust = 0.3 + 0.5 * swell * swell + 0.45 * front * front * front;
		// everything soft is pushed one way, down the wind: it leans with the swell and shivers along the
		// same line as each gust front passes, never across it
		float flutter = sin(uWindT * 5.4 * swayRate - along * 7.0 + swayAt.y * 9.0 + swayOwn) * 0.6
			+ sin(uWindT * 9.7 * swayRate - along * 15.0 + swayAt.y * 17.0 + swayOwn * 1.7) * 0.4;
		vec3 swayDir = sway / swayLen;
		// the wind in this piece's own frame
		vec3 windObj = normalize(transpose(mat3(swayM)) * windTo);
		vec3 lean = windObj * (swayLen * (0.35 + 1.05 * gust + flutter * (0.1 + 0.3 * gust)));
		#ifdef WIND_BACKED
			// a cloth with a table behind it can billow out but not blow through the wood
			float into = dot(lean, swayDir);
			if (into < 0.0) lean -= swayDir * into * 0.92;
		#endif
		transformed += lean * (uWindK * WIND_GAIN);
	}
}`;

/**
 * Let a material's vertices drift along their `sway` attribute (object space, metres at full gust).
 * Geometry without the attribute stays still, so one material serves both the cloth and its table.
 * `backed` is for cloth lying against something solid.
 */
export function windify<T extends THREE.Material>(mat: T, backed = false): T {
	mat.onBeforeCompile = (shader) => {
		shader.uniforms.uWindT = WIND.t;
		shader.uniforms.uWindK = WIND.k;
		shader.vertexShader = shader.vertexShader
			.replace('#include <common>', `#include <common>\n#define WIND_GAIN ${WIND_GAIN.toFixed(2)}\n${backed ? '#define WIND_BACKED\n' : ''}${WIND_PARS}`)
			.replace('#include <begin_vertex>', `#include <begin_vertex>${WIND_MOVE}`);
	};
	mat.customProgramCacheKey = () => (backed ? 'relic-wind-backed' : 'relic-wind');
	return mat;
}

/** How far soft things travel at full wind, as a multiple of their `sway`. */
const WIND_GAIN = 1.6;

/* ------------------------------------------------------------------ canvases and maps */

type Canvas2D = [HTMLCanvasElement, CanvasRenderingContext2D];

export function paintCanvas(w: number, h: number): Canvas2D {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	return [c, c.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D];
}

/** Draw at a point and at its wrapped twins, so a blob crossing an edge tiles. */
function tiled(size: number, x: number, y: number, r: number, draw: (x: number, y: number) => void): void {
	for (const dx of [-size, 0, size]) {
		if (x + dx + r < 0 || x + dx - r > size) continue;
		for (const dy of [-size, 0, size]) {
			if (y + dy + r < 0 || y + dy - r > size) continue;
			draw(x + dx, y + dy);
		}
	}
}

/** A tangent-space normal map from a greyscale height canvas. */
export function normalFromHeight(src: HTMLCanvasElement, strength: number, wrap: boolean): HTMLCanvasElement {
	const w = src.width;
	const h = src.height;
	const data = (src.getContext('2d') as CanvasRenderingContext2D).getImageData(0, 0, w, h).data;
	const [out, og] = paintCanvas(w, h);
	const img = og.createImageData(w, h);
	const px = img.data;
	// the neighbours' columns and rows, wrapped or held at the edge, worked out once and not for every texel
	const xm = new Int32Array(w);
	const xp = new Int32Array(w);
	for (let x = 0; x < w; x++) {
		xm[x] = wrap ? (x - 1 + w) % w : Math.min(w - 1, Math.max(0, x - 1));
		xp[x] = wrap ? (x + 1 + w) % w : Math.min(w - 1, Math.max(0, x + 1));
	}
	for (let y = 0; y < h; y++) {
		const up = (wrap ? (y - 1 + h) % h : Math.min(h - 1, Math.max(0, y - 1))) * w;
		const down = (wrap ? (y + 1 + h) % h : Math.min(h - 1, Math.max(0, y + 1))) * w;
		const row = y * w;
		for (let x = 0; x < w; x++) {
			const dx = (data[(row + xp[x]) * 4] / 255 - data[(row + xm[x]) * 4] / 255) * strength;
			const dy = (data[(down + x) * 4] / 255 - data[(up + x) * 4] / 255) * strength;
			const inv = 1 / Math.hypot(dx, dy, 1);
			const i = (row + x) * 4;
			px[i] = (-dx * inv * 0.5 + 0.5) * 255;
			px[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
			px[i + 2] = (inv * 0.5 + 0.5) * 255;
			px[i + 3] = 255;
		}
	}
	og.putImageData(img, 0, 0);
	return out;
}

export type FeatherSkin = { map: THREE.CanvasTexture; normal: THREE.CanvasTexture };

export type SurfaceKit = {
	/** Hand-hammered sheet metal: shallow dimples and polishing scratches. */
	hammeredN: THREE.CanvasTexture;
	/** Forged iron: hammer facets, pits and scale. */
	forgedN: THREE.CanvasTexture;
	/** Uneven wear for roughness (green channel), 0.55 to 1. */
	wornR: THREE.CanvasTexture;
	/** Satin weave threads. */
	weaveN: THREE.CanvasTexture;
	/** Damask figure: a matte roundel pattern on a glossy satin ground. */
	damaskR: THREE.CanvasTexture;
	feather: { pheasant: FeatherSkin; crow: FeatherSkin; crimson: FeatherSkin; rooster: FeatherSkin };
	/** Polishing strokes along a blade (V is the blade's length). */
	brushedN: THREE.CanvasTexture;
	/** Buried bronze: malachite and cuprite over dark metal. */
	patina: THREE.CanvasTexture;
	/** Mercury gilding worn back to the bronze in the hollows. */
	giltWorn: THREE.CanvasTexture;
	/** High-fired grey stoneware: ash glaze flecks, and the potter's throwing rings. */
	stoneware: { map: THREE.CanvasTexture; normal: THREE.CanvasTexture };
	/** Register a texture made elsewhere so it is freed with the kit. */
	own<T extends THREE.Texture>(tex: T): T;
	dispose(): void;
};

function hammeredHeight(): HTMLCanvasElement {
	const S = 512;
	const [c, g] = paintCanvas(S, S);
	const rand = rng(411);
	g.fillStyle = '#808080';
	g.fillRect(0, 0, S, S);
	// planishing dimples: each hammer blow leaves a shallow dish with a faint raised lip
	for (let i = 0; i < 1500; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const r = 5 + rand() * 15;
		const deep = 0.08 + rand() * 0.16;
		tiled(S, x, y, r, (px, py) => {
			const grad = g.createRadialGradient(px, py, 0, px, py, r);
			grad.addColorStop(0, `rgba(0,0,0,${deep})`);
			grad.addColorStop(0.72, `rgba(0,0,0,${deep * 0.35})`);
			grad.addColorStop(0.9, `rgba(255,255,255,${deep * 0.3})`);
			grad.addColorStop(1, 'rgba(255,255,255,0)');
			g.fillStyle = grad;
			g.beginPath();
			g.arc(px, py, r, 0, Math.PI * 2);
			g.fill();
		});
	}
	// burnishing scratches, mostly one way
	for (let i = 0; i < 700; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const a = (rand() - 0.5) * 0.9 + (rand() < 0.2 ? Math.PI / 2 : 0);
		const len = 20 + rand() * 120;
		g.strokeStyle = rand() < 0.5 ? `rgba(0,0,0,${0.05 + rand() * 0.1})` : `rgba(255,255,255,${0.04 + rand() * 0.08})`;
		g.lineWidth = 0.6 + rand() * 0.8;
		tiled(S, x, y, len, (px, py) => {
			g.beginPath();
			g.moveTo(px, py);
			g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
			g.stroke();
		});
	}
	return c;
}

function forgedHeight(): HTMLCanvasElement {
	const S = 512;
	const [c, g] = paintCanvas(S, S);
	const rand = rng(977);
	g.fillStyle = '#7a7a7a';
	g.fillRect(0, 0, S, S);
	// broad hammer facets
	for (let i = 0; i < 260; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const r = 18 + rand() * 46;
		const k = (rand() - 0.5) * 0.22;
		tiled(S, x, y, r, (px, py) => {
			const grad = g.createRadialGradient(px, py, 0, px, py, r);
			grad.addColorStop(0, k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`);
			grad.addColorStop(1, 'rgba(128,128,128,0)');
			g.fillStyle = grad;
			g.beginPath();
			g.arc(px, py, r, 0, Math.PI * 2);
			g.fill();
		});
	}
	// corrosion pits and fire scale
	for (let i = 0; i < 2600; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const r = 0.6 + rand() * rand() * 4.2;
		g.fillStyle = rand() < 0.78 ? `rgba(0,0,0,${0.25 + rand() * 0.5})` : `rgba(255,255,255,${0.12 + rand() * 0.25})`;
		tiled(S, x, y, r, (px, py) => {
			g.beginPath();
			g.arc(px, py, r, 0, Math.PI * 2);
			g.fill();
		});
	}
	return c;
}

function wornRoughness(): HTMLCanvasElement {
	const S = 512;
	const [c, g] = paintCanvas(S, S);
	const rand = rng(53);
	g.fillStyle = 'rgb(205,205,205)';
	g.fillRect(0, 0, S, S);
	for (let i = 0; i < 520; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const r = 10 + rand() * 60;
		const k = rand();
		tiled(S, x, y, r, (px, py) => {
			const grad = g.createRadialGradient(px, py, 0, px, py, r);
			grad.addColorStop(0, k < 0.55 ? `rgba(140,140,140,${0.1 + rand() * 0.2})` : `rgba(255,255,255,${0.1 + rand() * 0.2})`);
			grad.addColorStop(1, 'rgba(200,200,200,0)');
			g.fillStyle = grad;
			g.beginPath();
			g.arc(px, py, r, 0, Math.PI * 2);
			g.fill();
		});
	}
	// handling polish: thin bright-metal streaks
	for (let i = 0; i < 420; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const a = (rand() - 0.5) * 1.2;
		const len = 14 + rand() * 70;
		g.strokeStyle = `rgba(120,120,120,${0.12 + rand() * 0.22})`;
		g.lineWidth = 0.7;
		tiled(S, x, y, len, (px, py) => {
			g.beginPath();
			g.moveTo(px, py);
			g.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
			g.stroke();
		});
	}
	return c;
}

/** Five-shaft satin: long warp floats, each bound once every five wefts on a stepped diagonal. */
function weaveHeight(): HTMLCanvasElement {
	const S = 240;
	const [c, g] = paintCanvas(S, S);
	const img = g.createImageData(S, S);
	const rand = rng(7);
	for (let y = 0; y < S; y++) {
		for (let x = 0; x < S; x++) {
			const thread = Math.floor(x / 4);
			const round = Math.abs(Math.sin(((x % 4) + 0.5) * (Math.PI / 4)));
			const bound = (Math.floor(y / 4) + thread * 2) % 5 === 0;
			const v = (0.32 + 0.56 * round - (bound ? 0.3 : 0) + (rand() - 0.5) * 0.06) * 255;
			const i = (y * S + x) * 4;
			img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
			img.data[i + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);
	return c;
}

/** Lotus roundels and four-petal sprigs, woven matte into a glossy ground. */
function damaskRoughness(): HTMLCanvasElement {
	const S = 512;
	const [c, g] = paintCanvas(S, S);
	const rand = rng(31);
	g.fillStyle = 'rgb(150,150,150)';
	g.fillRect(0, 0, S, S);
	const figure = 'rgb(236,236,236)';
	const roundel = (cx: number, cy: number, r: number) => {
		g.strokeStyle = figure;
		g.fillStyle = figure;
		g.lineWidth = r * 0.09;
		g.beginPath();
		g.arc(cx, cy, r, 0, Math.PI * 2);
		g.stroke();
		g.beginPath();
		g.arc(cx, cy, r * 0.8, 0, Math.PI * 2);
		g.stroke();
		for (let i = 0; i < 8; i++) {
			const a = (i / 8) * Math.PI * 2;
			g.save();
			g.translate(cx + Math.cos(a) * r * 0.42, cy + Math.sin(a) * r * 0.42);
			g.rotate(a);
			g.beginPath();
			g.ellipse(0, 0, r * 0.26, r * 0.13, 0, 0, Math.PI * 2);
			g.fill();
			g.restore();
		}
		g.beginPath();
		g.arc(cx, cy, r * 0.13, 0, Math.PI * 2);
		g.fill();
		// pearl border
		for (let i = 0; i < 24; i++) {
			const a = (i / 24) * Math.PI * 2;
			g.beginPath();
			g.arc(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.035, 0, Math.PI * 2);
			g.fill();
		}
	};
	const sprig = (cx: number, cy: number, r: number) => {
		g.fillStyle = figure;
		for (let i = 0; i < 4; i++) {
			const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
			g.save();
			g.translate(cx + Math.cos(a) * r * 0.5, cy + Math.sin(a) * r * 0.5);
			g.rotate(a);
			g.beginPath();
			g.ellipse(0, 0, r * 0.46, r * 0.2, 0, 0, Math.PI * 2);
			g.fill();
			g.restore();
		}
	};
	roundel(128, 128, 92);
	roundel(384, 384, 92);
	sprig(384, 128, 44);
	sprig(128, 384, 44);
	// thread slubs so the satin is never a flat value
	for (let i = 0; i < 2400; i++) {
		g.fillStyle = `rgba(${rand() < 0.5 ? 255 : 90},${rand() < 0.5 ? 255 : 90},${rand() < 0.5 ? 255 : 90},0.05)`;
		g.fillRect(rand() * S, rand() * S, 1 + rand() * 9, 1);
	}
	return c;
}

type FeatherLook = {
	seed: number;
	/** Half-width of the vane along the quill, 0..1 (0 at the bare calamus and at the tip). */
	outline: (t: number) => number;
	/** Colour at `t` along the quill and `u` out from it. */
	paint: (t: number, u: number, rand: () => number) => string;
	/** How far the barbs rake toward the tip, radians. */
	angle: number;
	/** Places where the barbs have unzipped. */
	splits: number;
	/** 0 a tight flight vane, 1 a wispy plume. */
	loose: number;
	quill: string;
};

const PHEASANT: FeatherLook = {
	seed: 21,
	outline: (t) => (t < 0.06 ? 0 : Math.pow(Math.sin(Math.pow((t - 0.06) / 0.94, 0.62) * Math.PI), 0.7) * (0.55 + 0.45 * (1 - t))),
	paint: (t, u, rand) => {
		const bar = (t * 26 + u * 0.6) % 1;
		if (u > 0.9) return `hsl(14, 34%, ${24 + rand() * 8}%)`;
		if (bar < 0.3) return `hsl(24, 28%, ${7 + rand() * 5}%)`;
		if (bar < 0.37) return `hsl(40, 52%, ${70 + rand() * 6}%)`;
		return `hsl(${32 - u * 12}, ${42 + u * 18}%, ${60 - u * 24 + rand() * 4}%)`;
	},
	angle: 0.62,
	splits: 7,
	loose: 0,
	quill: '#eadcc0'
};

const CROW: FeatherLook = {
	seed: 64,
	outline: (t) => (t < 0.1 ? Math.sin((t / 0.1) * Math.PI) * 0.22 : Math.pow(Math.sin(Math.pow((t - 0.1) / 0.9, 0.7) * Math.PI), 0.62)),
	paint: (t, u, rand) => `hsl(${232 + 30 * Math.sin(t * 8 + u * 3)}, ${30 + u * 22}%, ${5.5 + u * 5 + rand() * 3}%)`,
	angle: 0.7,
	splits: 5,
	loose: 0.04,
	quill: '#34343c'
};

const CRIMSON: FeatherLook = {
	seed: 5,
	outline: (t) => Math.pow(Math.sin(Math.pow(t, 0.55) * Math.PI), 0.6) * (0.5 + 0.5 * t),
	paint: (_t, u, rand) => `hsl(${352 + rand() * 10}, ${72 + rand() * 12}%, ${24 + u * 12 + rand() * 12}%)`,
	angle: 0.85,
	splits: 0,
	loose: 0.7,
	quill: '#5c1014'
};

/** A cock's sickle feather: black with a green gloss, a rust-red streak down each side of the quill. */
const ROOSTER: FeatherLook = {
	seed: 88,
	outline: (t) => (t < 0.05 ? 0 : Math.pow(Math.sin(Math.pow((t - 0.05) / 0.95, 0.5) * Math.PI), 0.55) * (0.42 + 0.58 * (1 - t * 0.7))),
	paint: (t, u, rand) => {
		const streak = Math.exp(-(((u - 0.34) / 0.16) ** 2)) * (0.35 + 0.65 * Math.sin(Math.min(1, t * 1.25) * Math.PI));
		if (streak > 0.42 + rand() * 0.25) return `hsl(${356 + rand() * 10}, ${58 + rand() * 14}%, ${30 + rand() * 12}%)`;
		return `hsl(${188 + 26 * Math.sin(t * 9 + u * 4)}, ${34 + u * 24}%, ${5 + u * 6 + rand() * 3.5}%)`;
	},
	angle: 0.82,
	splits: 9,
	loose: 0.16,
	quill: '#23262b'
};

function brushedHeight(): HTMLCanvasElement {
	const S = 256;
	const [c, g] = paintCanvas(S, S);
	const rand = rng(909);
	g.fillStyle = '#808080';
	g.fillRect(0, 0, S, S);
	for (let i = 0; i < 2600; i++) {
		const x = rand() * S;
		const y = rand() * S;
		const len = 30 + rand() * 200;
		g.strokeStyle = rand() < 0.5 ? `rgba(0,0,0,${0.04 + rand() * 0.12})` : `rgba(255,255,255,${0.04 + rand() * 0.1})`;
		g.lineWidth = 0.5 + rand() * 0.9;
		const drift = (rand() - 0.5) * 3;
		tiled(S, x, y, len, (px, py) => {
			g.beginPath();
			g.moveTo(px, py);
			g.lineTo(px + drift, py + len);
			g.stroke();
		});
	}
	return c;
}

/** Blotches of colour over a ground, tiling. `palette` is [css rgb triplet, weight, min alpha, max alpha]. */
function mottle(S: number, seed: number, ground: string, palette: [string, number, number, number][], count: number, maxR: number): HTMLCanvasElement {
	const [c, g] = paintCanvas(S, S);
	const rand = rng(seed);
	g.fillStyle = ground;
	g.fillRect(0, 0, S, S);
	const total = palette.reduce((sum, p) => sum + p[1], 0);
	for (let i = 0; i < count; i++) {
		let k = rand() * total;
		let pick = palette[0];
		for (const p of palette) {
			pick = p;
			if ((k -= p[1]) <= 0) break;
		}
		const x = rand() * S;
		const y = rand() * S;
		const r = 1 + rand() * rand() * maxR;
		const a = pick[2] + rand() * (pick[3] - pick[2]);
		const squash = 0.5 + rand() * 0.5;
		const turn = rand() * Math.PI;
		tiled(S, x, y, r, (px, py) => {
			const grad = g.createRadialGradient(px, py, 0, px, py, r);
			grad.addColorStop(0, `rgba(${pick[0]},${a})`);
			grad.addColorStop(0.6, `rgba(${pick[0]},${a * 0.7})`);
			grad.addColorStop(1, `rgba(${pick[0]},0)`);
			g.fillStyle = grad;
			g.beginPath();
			g.ellipse(px, py, r, r * squash, turn, 0, Math.PI * 2);
			g.fill();
		});
	}
	return c;
}

const patinaCanvas = () =>
	mottle(
		512,
		143,
		'#4f4a33',
		[
			['58,132,108', 5, 0.25, 0.7],
			['92,168,140', 2.4, 0.2, 0.6],
			['28,62,54', 3, 0.3, 0.7],
			['112,62,38', 1.6, 0.25, 0.6],
			['150,128,74', 1.4, 0.2, 0.55],
			['24,22,18', 2, 0.3, 0.7],
			['150,196,176', 0.6, 0.3, 0.7]
		],
		5200,
		34
	);

const giltWornCanvas = () =>
	mottle(
		512,
		287,
		'#e2b45a',
		[
			['244,206,116', 5, 0.2, 0.6],
			['196,146,62', 3, 0.2, 0.5],
			['120,74,38', 1.5, 0.25, 0.7],
			['70,46,30', 0.8, 0.3, 0.7],
			['62,118,94', 0.5, 0.25, 0.6],
			['255,226,150', 1.6, 0.2, 0.5]
		],
		4200,
		30
	);

const stonewareCanvas = () =>
	mottle(
		512,
		518,
		'#6a6e70',
		[
			['92,98,100', 5, 0.2, 0.6],
			['52,56,60', 4, 0.2, 0.6],
			['118,120,112', 2, 0.2, 0.5],
			['96,104,78', 1.8, 0.25, 0.65],
			['150,150,128', 0.7, 0.3, 0.7],
			['30,30,32', 1.5, 0.4, 0.8]
		],
		6400,
		26
	);

/** The potter's fingers: fine rings round the pot (U runs round it), and grit in the clay. */
function throwingHeight(): HTMLCanvasElement {
	const S = 256;
	const [c, g] = paintCanvas(S, S);
	const rand = rng(77);
	const img = g.createImageData(S, S);
	for (let y = 0; y < S; y++) {
		const ring = Math.sin((y / S) * Math.PI * 2 * 22) * 0.2 + Math.sin((y / S) * Math.PI * 2 * 7) * 0.12 + (rand() - 0.5) * 0.1;
		for (let x = 0; x < S; x++) {
			const v = (0.5 + ring + (rand() - 0.5) * 0.16 - (rand() < 0.012 ? 0.4 : 0)) * 255;
			const i = (y * S + x) * 4;
			img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
			img.data[i + 3] = 255;
		}
	}
	g.putImageData(img, 0, 0);
	return c;
}

/** Paint one feather barb by barb: colour with a cut-out alpha, and the barb ridges as a normal map. */
function featherCanvases(look: FeatherLook): { color: HTMLCanvasElement; height: HTMLCanvasElement } {
	const W = 256;
	const H = 2048;
	const cx = W / 2;
	const [color, g] = paintCanvas(W, H);
	const [height, hg] = paintCanvas(W, H);
	hg.fillStyle = '#000';
	hg.fillRect(0, 0, W, H);
	const rand = rng(look.seed);
	const N = 3000;
	const cosA = Math.cos(look.angle);
	const sinA = Math.sin(look.angle);
	g.lineCap = 'round';
	for (const side of [-1, 1]) {
		const splits = Array.from({ length: look.splits }, () => 0.14 + rand() * 0.78);
		for (let i = 0; i < N; i++) {
			const t = (i + rand() * 0.6) / N;
			const hw = look.outline(t) * (cx - 5);
			if (hw < 1) continue;
			if (rand() < look.loose * 0.5) continue;
			let reach = 1 - rand() * 0.06 - rand() * look.loose * 0.5;
			for (const s of splits) {
				const d = Math.abs(t - s);
				if (d < 0.005) reach *= 0.3 + (d / 0.005) * 0.6;
			}
			const y0 = H * (1 - t);
			const len = (hw / cosA) * reach;
			const shade = Math.round(140 + rand() * 115);
			let px = cx;
			let py = y0;
			for (let k = 1; k <= 5; k++) {
				const f = k / 5;
				const x = cx + side * len * cosA * f;
				const y = y0 - len * sinA * (f + 0.22 * f * f);
				const u = Math.abs((px + x) / 2 - cx) / (cx - 5);
				const tt = 1 - (py + y) / 2 / H;
				g.strokeStyle = look.paint(tt, u, rand);
				g.lineWidth = look.loose > 0.3 ? 1.15 : 1.75;
				g.beginPath();
				g.moveTo(px, py);
				g.lineTo(x, y);
				g.stroke();
				hg.strokeStyle = `rgb(${shade},${shade},${shade})`;
				hg.lineWidth = 1.1;
				hg.beginPath();
				hg.moveTo(px, py);
				hg.lineTo(x, y);
				hg.stroke();
				px = x;
				py = y;
			}
		}
	}
	// the quill: a tapering shaft from calamus to tip
	for (const [ctx, fill] of [
		[g, look.quill],
		[hg, '#ffffff']
	] as const) {
		ctx.fillStyle = fill;
		ctx.beginPath();
		ctx.moveTo(cx - 4.2, H);
		ctx.lineTo(cx + 4.2, H);
		ctx.lineTo(cx + 0.5, H * 0.03);
		ctx.lineTo(cx - 0.5, H * 0.03);
		ctx.closePath();
		ctx.fill();
	}
	return { color, height };
}

export function surfaceKit(): SurfaceKit {
	const all: THREE.Texture[] = [];
	const make = (c: HTMLCanvasElement, o: { srgb?: boolean; repeat?: number; tile?: boolean } = {}): THREE.CanvasTexture => {
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
		t.anisotropy = 8;
		if (o.tile !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping;
		if (o.repeat) t.repeat.set(o.repeat, o.repeat);
		all.push(t);
		return t;
	};
	const skin = (look: FeatherLook): FeatherSkin => {
		const { color, height } = featherCanvases(look);
		return {
			map: make(color, { srgb: true, tile: false }),
			normal: make(normalFromHeight(height, 2.4, false), { tile: false })
		};
	};
	return {
		hammeredN: make(normalFromHeight(hammeredHeight(), 2.2, true), { repeat: 22 }),
		forgedN: make(normalFromHeight(forgedHeight(), 3, true), { repeat: 14 }),
		wornR: make(wornRoughness(), { repeat: 9 }),
		weaveN: make(normalFromHeight(weaveHeight(), 1.6, true), { repeat: 26 }),
		damaskR: make(damaskRoughness(), { repeat: 5.5 }),
		feather: { pheasant: skin(PHEASANT), crow: skin(CROW), crimson: skin(CRIMSON), rooster: skin(ROOSTER) },
		brushedN: make(normalFromHeight(brushedHeight(), 1.4, true), { repeat: 1 }),
		patina: make(patinaCanvas(), { srgb: true, repeat: 1 }),
		giltWorn: make(giltWornCanvas(), { srgb: true, repeat: 1 }),
		stoneware: { map: make(stonewareCanvas(), { srgb: true, repeat: 1 }), normal: make(normalFromHeight(throwingHeight(), 2.2, true), { repeat: 1 }) },
		own(tex) {
			all.push(tex);
			return tex;
		},
		dispose() {
			for (const t of all) t.dispose();
			all.length = 0;
		}
	};
}

/* ------------------------------------------------------------------ materials */

/** Polished or hammered metal: full metalness, so its colour is its reflection. */
export function metalMaterial(
	kit: SurfaceKit,
	o: { color: string; roughness: number; normal?: 'hammered' | 'forged'; bump?: number; metalness?: number; env?: number }
): THREE.MeshPhysicalMaterial {
	const m = new THREE.MeshPhysicalMaterial({
		color: o.color,
		metalness: o.metalness ?? 1,
		roughness: o.roughness,
		roughnessMap: kit.wornR,
		normalMap: o.normal === 'forged' ? kit.forgedN : kit.hammeredN,
		normalScale: new THREE.Vector2(o.bump ?? 0.16, o.bump ?? 0.16),
		envMapIntensity: o.env ?? 1,
		side: THREE.DoubleSide
	});
	m.userData.owned = true;
	return m;
}

/** Satin silk: woven threads, a damask figure in the gloss, sheen at grazing angles, and wind. */
export function silkMaterial(kit: SurfaceKit, color: string, sheen: string, o: { roughness?: number; damask?: boolean; backed?: boolean } = {}): THREE.MeshPhysicalMaterial {
	const m = new THREE.MeshPhysicalMaterial({
		color,
		metalness: 0,
		roughness: o.roughness ?? 0.6,
		roughnessMap: o.damask === false ? null : kit.damaskR,
		normalMap: kit.weaveN,
		normalScale: new THREE.Vector2(0.3, 0.3),
		sheen: 1,
		sheenColor: new THREE.Color(sheen),
		sheenRoughness: 0.3,
		anisotropy: 0.35,
		envMapIntensity: 1,
		side: THREE.DoubleSide
	});
	m.userData.owned = true;
	return windify(m, o.backed);
}

export function featherMaterial(skin: FeatherSkin, o: { sheen: string; roughness?: number; iridescence?: number }): THREE.MeshPhysicalMaterial {
	const m = new THREE.MeshPhysicalMaterial({
		map: skin.map,
		normalMap: skin.normal,
		normalScale: new THREE.Vector2(0.9, 0.9),
		alphaTest: 0.3,
		metalness: 0,
		roughness: o.roughness ?? 0.55,
		sheen: 1,
		sheenColor: new THREE.Color(o.sheen),
		sheenRoughness: 0.35,
		iridescence: o.iridescence ?? 0,
		iridescenceIOR: 1.8,
		side: THREE.DoubleSide
	});
	m.userData.owned = true;
	return windify(m);
}

/* ------------------------------------------------------------------ soft geometry */

type Frame = { p: THREE.Vector3; a: THREE.Vector3; n: THREE.Vector3 };

/** Points along a spine with an across vector and a facing normal that never flips. */
function frames(spine: THREE.Vector3[], face: THREE.Vector3, segs: number, twist: number): { list: Frame[]; length: number } {
	const curve = new THREE.CatmullRomCurve3(spine, false, 'centripetal');
	const list: Frame[] = [];
	const f = face.clone().normalize();
	for (let j = 0; j <= segs; j++) {
		const t = j / segs;
		const p = curve.getPointAt(t);
		const tan = curve.getTangentAt(t);
		const a = new THREE.Vector3().crossVectors(tan, f);
		if (a.lengthSq() < 1e-8) a.set(1, 0, 0);
		a.normalize();
		const n = new THREE.Vector3().crossVectors(a, tan).normalize();
		if (twist) {
			const ang = twist * t;
			const a2 = a.clone().multiplyScalar(Math.cos(ang)).addScaledVector(n, Math.sin(ang));
			const n2 = n.clone().multiplyScalar(Math.cos(ang)).addScaledVector(a, -Math.sin(ang));
			a.copy(a2);
			n.copy(n2);
		}
		list.push({ p, a, n });
	}
	return { list, length: curve.getLength() };
}

export type StripOpts = {
	/** Root to tip. */
	spine: THREE.Vector3[];
	/** Full width in metres, or a width per `t`. */
	width: number | ((t: number) => number);
	/** Roughly where the flat side faces. */
	face: THREE.Vector3;
	/** Depth of the V across the strip, as a fraction of its width. */
	camber?: number;
	/** Radians of twist from root to tip. */
	twist?: number;
	/** Tip travel in metres at full wind. */
	sway?: number;
	swayPow?: number;
	segU?: number;
	segV?: number;
	/** `metres` lays the weave at true scale; `unit` maps the whole strip to one texture. */
	uv?: 'unit' | 'metres';
};

/** A feather vane or a ribbon: a strip that follows a spine, cambered and ready to sway. */
export function stripGeo(o: StripOpts): THREE.BufferGeometry {
	const segU = o.segU ?? 6;
	const segV = o.segV ?? 28;
	const { list, length } = frames(o.spine, o.face, segV, o.twist ?? 0);
	const pos: number[] = [];
	const uv: number[] = [];
	const sway: number[] = [];
	const idx: number[] = [];
	const camber = o.camber ?? 0;
	const amp = o.sway ?? 0;
	const pow = o.swayPow ?? 1.7;
	for (let j = 0; j <= segV; j++) {
		const t = j / segV;
		const { p, a, n } = list[j];
		const w = typeof o.width === 'number' ? o.width : o.width(t);
		for (let i = 0; i <= segU; i++) {
			const u = i / segU - 0.5;
			const fold = -camber * w * Math.pow(Math.abs(u * 2), 1.5);
			pos.push(p.x + a.x * u * w + n.x * fold, p.y + a.y * u * w + n.y * fold, p.z + a.z * u * w + n.z * fold);
			if (o.uv === 'metres') uv.push((u + 0.5) * w, t * length);
			else uv.push(u + 0.5, t);
			const k = amp * Math.pow(t, pow) * (1 + 0.5 * Math.abs(u * 2));
			sway.push(n.x * k, n.y * k, n.z * k);
		}
	}
	const stride = segU + 1;
	for (let j = 0; j < segV; j++) {
		for (let i = 0; i < segU; i++) {
			const a = j * stride + i;
			idx.push(a, a + 1, a + stride, a + 1, a + stride + 1, a + stride);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

/** A round shaft that tapers along a spine (quills, cords, staves), swaying with the strip it carries. */
export function taperedTube(
	spine: THREE.Vector3[],
	r0: number,
	r1: number,
	o: { face?: THREE.Vector3; segs?: number; radial?: number; sway?: number; swayPow?: number; flat?: number } = {}
): THREE.BufferGeometry {
	const segs = o.segs ?? 24;
	const radial = o.radial ?? 8;
	const { list } = frames(spine, o.face ?? new THREE.Vector3(0, 0, 1), segs, 0);
	const pos: number[] = [];
	const uv: number[] = [];
	const sway: number[] = [];
	const idx: number[] = [];
	const amp = o.sway ?? 0;
	const pow = o.swayPow ?? 1.7;
	const flat = o.flat ?? 1;
	for (let j = 0; j <= segs; j++) {
		const t = j / segs;
		const { p, a, n } = list[j];
		const r = r0 + (r1 - r0) * t;
		const k = amp * Math.pow(t, pow);
		for (let i = 0; i <= radial; i++) {
			const ang = (i / radial) * Math.PI * 2;
			const ca = Math.cos(ang) * r;
			const sa = Math.sin(ang) * r * flat;
			pos.push(p.x + a.x * ca + n.x * sa, p.y + a.y * ca + n.y * sa, p.z + a.z * ca + n.z * sa);
			uv.push(i / radial, t);
			sway.push(n.x * k, n.y * k, n.z * k);
		}
	}
	const stride = radial + 1;
	for (let j = 0; j < segs; j++) {
		for (let i = 0; i < radial; i++) {
			const a = j * stride + i;
			idx.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1);
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	if (amp) g.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

export type FeatherOpts = {
	/** Calamus to tip. */
	spine: THREE.Vector3[];
	/** Full vane width in metres. */
	width: number;
	face: THREE.Vector3;
	vane: THREE.Material;
	quill: THREE.Material;
	camber?: number;
	twist?: number;
	/** `strip` keeps the vane one width from root to tip; the default gives it a feather's outline. */
	outline?: 'feather' | 'strip';
	/** Tip travel in metres at full wind. */
	sway?: number;
};

/**
 * A feather's width along its length, as a fraction of its widest: the bare quill at the root, the vane
 * opening quickly to its full width a quarter of the way up, holding it, then closing to a rounded point.
 */
export function featherOutline(t: number): number {
	const open = t < 0.06 ? 0.08 : 0.08 + 0.92 * Math.pow(Math.min(1, (t - 0.06) / 0.2), 0.7);
	const close = t > 0.58 ? Math.sqrt(Math.max(0.012, 1 - Math.pow((t - 0.58) / 0.42, 2))) : 1;
	return open * close;
}

/** One real feather: a cambered vane cut out by its barbs, on a tapering quill. Both move together. */
export function feather(o: FeatherOpts): THREE.Group {
	const g = new THREE.Group();
	const sway = o.sway ?? o.width * 0.5;
	const vane = new THREE.Mesh(
		stripGeo({ spine: o.spine, width: o.outline === 'strip' ? o.width : (t) => o.width * featherOutline(t), face: o.face, camber: o.camber ?? 0.16, twist: o.twist, sway, segU: 8, segV: 30 }),
		o.vane
	);
	vane.castShadow = true;
	g.add(vane);
	const quill = new THREE.Mesh(taperedTube(o.spine, o.width * 0.034, o.width * 0.006, { face: o.face, segs: 30, radial: 6, sway }), o.quill);
	g.add(quill);
	return g;
}

type RimPoint = { x: number; z: number; nx: number; nz: number; s: number; corner: number };

/** Evenly spaced points round a rounded rectangle, with outward normals and how near each is to a corner. */
function roundedRim(hw: number, hd: number, rc: number, count: number): { pts: RimPoint[]; length: number } {
	const sx = hw - rc;
	const sz = hd - rc;
	const arc = (Math.PI / 2) * rc;
	const parts: { len: number; at: (f: number) => [number, number, number, number] }[] = [
		{ len: 2 * sz, at: (f) => [hw, -sz + 2 * sz * f, 1, 0] },
		{ len: arc, at: (f) => [sx + Math.cos(f * Math.PI * 0.5) * rc, sz + Math.sin(f * Math.PI * 0.5) * rc, Math.cos(f * Math.PI * 0.5), Math.sin(f * Math.PI * 0.5)] },
		{ len: 2 * sx, at: (f) => [sx - 2 * sx * f, hd, 0, 1] },
		{ len: arc, at: (f) => [-sx + Math.cos((1 + f) * Math.PI * 0.5) * rc, sz + Math.sin((1 + f) * Math.PI * 0.5) * rc, Math.cos((1 + f) * Math.PI * 0.5), Math.sin((1 + f) * Math.PI * 0.5)] },
		{ len: 2 * sz, at: (f) => [-hw, sz - 2 * sz * f, -1, 0] },
		{ len: arc, at: (f) => [-sx + Math.cos((2 + f) * Math.PI * 0.5) * rc, -sz + Math.sin((2 + f) * Math.PI * 0.5) * rc, Math.cos((2 + f) * Math.PI * 0.5), Math.sin((2 + f) * Math.PI * 0.5)] },
		{ len: 2 * sx, at: (f) => [-sx + 2 * sx * f, -hd, 0, -1] },
		{ len: arc, at: (f) => [sx + Math.cos((3 + f) * Math.PI * 0.5) * rc, -sz + Math.sin((3 + f) * Math.PI * 0.5) * rc, Math.cos((3 + f) * Math.PI * 0.5), Math.sin((3 + f) * Math.PI * 0.5)] }
	];
	const length = parts.reduce((sum, p) => sum + p.len, 0);
	// arc-length position of each corner's middle
	const corners: number[] = [];
	let run = 0;
	parts.forEach((p, i) => {
		if (i % 2 === 1) corners.push(run + p.len / 2);
		run += p.len;
	});
	const pts: RimPoint[] = [];
	for (let j = 0; j < count; j++) {
		const s = (j / count) * length;
		let left = s;
		let part = parts[0];
		for (const p of parts) {
			part = p;
			if (left <= p.len) break;
			left -= p.len;
		}
		const [x, z, nx, nz] = part.at(Math.min(1, left / part.len));
		let corner = 0;
		for (const c of corners) {
			const d = Math.min(Math.abs(s - c), length - Math.abs(s - c));
			corner = Math.max(corner, Math.exp(-((d / 0.075) ** 2)));
		}
		pts.push({ x, z, nx, nz, s, corner });
	}
	return { pts, length };
}

export type Tablecloth = { cloth: THREE.BufferGeometry; trim: THREE.BufferGeometry };

/**
 * A silk cloth thrown over a table: flat on top, rolling over the edge, hanging in soft folds that
 * gather into cones at the corners, with a hem that dips there. Origin at the centre of the table top.
 * `trim` is a narrow band just above the hem for a gold-thread border; it shares the cloth's sway.
 */
export function tableclothGeo(hw: number, hd: number, drop: number, seed: number, swayAmp = 0.012): Tablecloth {
	const COLS = 168;
	const TOP = 5;
	const ROLL = 4;
	const SIDE = 18;
	const edge = 0.014;
	const { pts, length } = roundedRim(hw, hd, 0.03, COLS);
	const k1 = (Math.PI * 2 * Math.max(4, Math.round(length / 0.19))) / length;
	const k2 = (Math.PI * 2 * Math.max(6, Math.round(length / 0.085))) / length;
	const k3 = (Math.PI * 2 * Math.max(9, Math.round(length / 0.047))) / length;
	const wave = (s: number) => Math.sin(s * k1 + seed) * 0.5 + Math.sin(s * k2 + seed * 1.7) * 0.34 + Math.sin(s * k3 - seed * 0.6) * 0.16;
	const waveSlope = (s: number) => Math.cos(s * k1 + seed) * 0.5 + Math.cos(s * k2 + seed * 1.7) * 0.34 + Math.cos(s * k3 - seed * 0.6) * 0.16;

	/** The hanging cloth at rim point `p`, `d` of the way down (0 at the table edge, 1 at the hem). */
	const hang = (p: RimPoint, d: number, lift = 0): { at: [number, number, number]; sway: [number, number, number] } => {
		const amp = 0.008 + 0.03 * p.corner;
		const env = THREE.MathUtils.smoothstep(d, 0, 0.3) * (0.5 + 0.5 * d);
		const out = 0.008 * d + 0.04 * p.corner * Math.pow(d, 1.3) + amp * (wave(p.s) + 1.05) * env + lift;
		const slide = amp * 0.55 * waveSlope(p.s) * env;
		const fall = drop + 0.03 * p.corner - 0.005 * Math.sin(p.s * k2 + seed * 2.3);
		const k = swayAmp * d * d * (0.7 + 0.6 * p.corner);
		return {
			at: [p.x + p.nx * out - p.nz * slide, -edge - d * (fall - edge), p.z + p.nz * out + p.nx * slide],
			sway: [p.nx * k, 0, p.nz * k]
		};
	};

	const pos: number[] = [];
	const uv: number[] = [];
	const sway: number[] = [];
	const idx: number[] = [];
	const rows: number[] = [];
	const row = (fn: (p: RimPoint) => { at: [number, number, number]; uv: [number, number]; sway?: [number, number, number] }) => {
		rows.push(pos.length / 3);
		for (let j = 0; j <= COLS; j++) {
			const p = pts[j % COLS];
			const v = fn(j === COLS ? { ...p, s: length } : p);
			pos.push(...v.at);
			uv.push(...v.uv);
			sway.push(...(v.sway ?? [0, 0, 0]));
		}
	};
	// the flat top, fanned out from the centre in planar UVs
	for (let i = 0; i <= TOP; i++) {
		const f = i / TOP;
		row((p) => {
			const x = (p.x - p.nx * edge) * f;
			const z = (p.z - p.nz * edge) * f;
			return { at: [x, 0, z], uv: [x, z] };
		});
	}
	// the same ring again in rim UVs, then the roll over the edge and the fall
	for (let i = 0; i <= ROLL; i++) {
		const a = (i / ROLL) * Math.PI * 0.5;
		row((p) => ({
			at: [p.x - p.nx * edge * (1 - Math.sin(a)), -edge * (1 - Math.cos(a)), p.z - p.nz * edge * (1 - Math.sin(a))],
			uv: [p.s, -edge * a]
		}));
	}
	for (let i = 1; i <= SIDE; i++) {
		const d = i / SIDE;
		row((p) => {
			const h = hang(p, d);
			return { at: h.at, uv: [p.s, -edge * Math.PI * 0.5 + h.at[1]], sway: h.sway };
		});
	}
	for (let r = 0; r < rows.length - 1; r++) {
		// the doubled ring where the UVs change is not stitched to itself
		if (r === TOP) continue;
		for (let j = 0; j < COLS; j++) {
			const a = rows[r] + j;
			const b = rows[r + 1] + j;
			idx.push(a, b, a + 1, a + 1, b, b + 1);
		}
	}
	const cloth = new THREE.BufferGeometry();
	cloth.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	cloth.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	cloth.setAttribute('sway', new THREE.Float32BufferAttribute(sway, 3));
	cloth.setIndex(idx);
	cloth.computeVertexNormals();
	// close the seam: the first and last column are the same thread
	const nrm = cloth.attributes.normal;
	for (const r of rows) {
		const a = r;
		const b = r + COLS;
		const x = nrm.getX(a) + nrm.getX(b);
		const y = nrm.getY(a) + nrm.getY(b);
		const z = nrm.getZ(a) + nrm.getZ(b);
		const inv = 1 / (Math.hypot(x, y, z) || 1);
		nrm.setXYZ(a, x * inv, y * inv, z * inv);
		nrm.setXYZ(b, x * inv, y * inv, z * inv);
	}

	const tPos: number[] = [];
	const tUv: number[] = [];
	const tSway: number[] = [];
	const tIdx: number[] = [];
	const BAND = [0.86, 0.895, 0.93];
	BAND.forEach((d, r) => {
		for (let j = 0; j <= COLS; j++) {
			const p = pts[j % COLS];
			const h = hang(j === COLS ? { ...p, s: length } : p, d, 0.0009);
			tPos.push(...h.at);
			tUv.push((j === COLS ? length : p.s) * 4, r / (BAND.length - 1));
			tSway.push(...h.sway);
		}
	});
	for (let r = 0; r < BAND.length - 1; r++) {
		for (let j = 0; j < COLS; j++) {
			const a = r * (COLS + 1) + j;
			const b = a + COLS + 1;
			tIdx.push(a, b, a + 1, a + 1, b, b + 1);
		}
	}
	const trim = new THREE.BufferGeometry();
	trim.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
	trim.setAttribute('uv', new THREE.Float32BufferAttribute(tUv, 2));
	trim.setAttribute('sway', new THREE.Float32BufferAttribute(tSway, 3));
	trim.setIndex(tIdx);
	trim.computeVertexNormals();
	return { cloth, trim };
}

/* ------------------------------------------------------------------ worked relief */

export type Relief = { normal: THREE.CanvasTexture; alpha?: THREE.CanvasTexture; map?: THREE.CanvasTexture };

/**
 * One object's own chasing: `height` paints a greyscale height field (mid grey is the surface, white
 * stands proud), `cut` paints white where metal is and leaves black where it is pierced, and `color`
 * paints an albedo (inlay, enamel, rust). All three share one UV square.
 */
export function relief(
	kit: SurfaceKit,
	w: number,
	h: number,
	o: {
		height: (g: CanvasRenderingContext2D, w: number, h: number) => void;
		cut?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
		color?: (g: CanvasRenderingContext2D, w: number, h: number) => void;
		strength?: number;
		wrap?: boolean;
	}
): Relief {
	const tex = (c: HTMLCanvasElement, srgb: boolean): THREE.CanvasTexture => {
		const t = new THREE.CanvasTexture(c);
		t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
		t.anisotropy = 8;
		if (o.wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping;
		return kit.own(t);
	};
	const [hc, hg] = paintCanvas(w, h);
	hg.fillStyle = '#808080';
	hg.fillRect(0, 0, w, h);
	o.height(hg, w, h);
	const out: Relief = { normal: tex(normalFromHeight(hc, o.strength ?? 2.5, !!o.wrap), false) };
	if (o.cut) {
		const [ac, ag] = paintCanvas(w, h);
		ag.fillStyle = '#000';
		ag.fillRect(0, 0, w, h);
		o.cut(ag, w, h);
		out.alpha = tex(ac, false);
	}
	if (o.color) {
		const [cc, cg] = paintCanvas(w, h);
		o.color(cg, w, h);
		out.map = tex(cc, true);
	}
	return out;
}

/** A copy of a material wearing one object's relief. Pierced sheets are cut by alpha test and still cast their true shadow. */
export function chased<T extends THREE.MeshStandardMaterial>(base: T, r: Relief, bump = 1): T {
	const m = base.clone() as T;
	m.normalMap = r.normal;
	m.normalScale = new THREE.Vector2(bump, bump);
	if (r.alpha) {
		m.alphaMap = r.alpha;
		m.alphaTest = 0.5;
		m.side = THREE.DoubleSide;
	}
	if (r.map) {
		m.map = r.map;
		m.color.set('#ffffff');
	}
	m.onBeforeCompile = base.onBeforeCompile;
	m.customProgramCacheKey = base.customProgramCacheKey;
	m.userData.owned = true;
	return m;
}

/** Lay a geometry's UVs flat over its own XY extent (or a given box), for a relief drawn face-on. */
export function planarUV(geo: THREE.BufferGeometry, box?: [number, number, number, number]): THREE.BufferGeometry {
	geo.computeBoundingBox();
	const bb = geo.boundingBox as THREE.Box3;
	const [x0, y0, x1, y1] = box ?? [bb.min.x, bb.min.y, bb.max.x, bb.max.y];
	const pos = geo.attributes.position;
	const uv = new Float32Array(pos.count * 2);
	for (let i = 0; i < pos.count; i++) {
		uv[i * 2] = (pos.getX(i) - x0) / (x1 - x0);
		uv[i * 2 + 1] = (pos.getY(i) - y0) / (y1 - y0);
	}
	geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	return geo;
}
