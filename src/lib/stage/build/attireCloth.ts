import * as THREE from 'three';
import type { RelicMats } from './relicModels';
import { chased, paintCanvas, relief, silkMaterial } from './relicSurface';

/**
 * Cloth and plate for the hall of armour and dress: plain and figured silks, hemp, fur and leather,
 * and the armourer's surfaces (laced lamellae, riveted strip, scale). One material per colour and
 * kind is kept for each hall, so sixty figures share a few dozen materials.
 */

const CLOTH = new WeakMap<RelicMats, Map<string, THREE.Material>>();

export function cached<T extends THREE.Material>(m: RelicMats, key: string, make: () => T): T {
	let map = CLOTH.get(m);
	if (!map) CLOTH.set(m, (map = new Map()));
	let mat = map.get(key) as T | undefined;
	if (!mat) map.set(key, (mat = make()));
	return mat;
}

export const lighten = (color: string, k = 0.55) => `#${new THREE.Color(color).lerp(new THREE.Color('#ffffff'), k).getHexString()}`;

/** Plain or damask silk, hemp or wool in one colour. */
export function cloth(m: RelicMats, color: string, o: { damask?: boolean; rough?: number } = {}): THREE.MeshPhysicalMaterial {
	return cached(m, `cloth:${color}:${o.damask ? 1 : 0}:${o.rough ?? ''}`, () => silkMaterial(m.kit, color, lighten(color), { damask: !!o.damask, roughness: o.rough ?? 0.62 }));
}

/** Cloth with a woven or dyed figure, drawn once on a tile `size` metres square. */
export function figured(m: RelicMats, key: string, base: string, size: number, draw: (c: CanvasRenderingContext2D, w: number) => void): THREE.MeshPhysicalMaterial {
	return cached(m, `fig:${key}`, () => {
		const [c, g] = paintCanvas(256, 256);
		g.fillStyle = base;
		g.fillRect(0, 0, 256, 256);
		draw(g, 256);
		const tex = m.kit.own(new THREE.CanvasTexture(c));
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(1 / size, 1 / size);
		tex.anisotropy = 8;
		const mat = silkMaterial(m.kit, '#ffffff', lighten(base, 0.4), { damask: false, roughness: 0.64 });
		mat.map = tex;
		return mat;
	});
}

/** Goguryeo's dotted silk (점무늬): small dark spots in staggered rows. */
export function dotted(m: RelicMats, base: string, dot: string): THREE.MeshPhysicalMaterial {
	return figured(m, `dots:${base}:${dot}`, base, 0.11, (g, w) => {
		g.fillStyle = dot;
		for (const [x, y] of [
			[0.25, 0.25],
			[0.75, 0.75]
		]) {
			g.beginPath();
			g.ellipse(x * w, y * w, w * 0.075, w * 0.095, 0, 0, Math.PI * 2);
			g.fill();
		}
	});
}

/** Brocade: roundels of one colour woven into another. */
export function brocade(m: RelicMats, base: string, figure: string): THREE.MeshPhysicalMaterial {
	return figured(m, `broc:${base}:${figure}`, base, 0.105, (g, w) => {
		g.strokeStyle = figure;
		g.fillStyle = figure;
		g.lineWidth = w * 0.022;
		for (const [x, y] of [
			[0.25, 0.25],
			[0.75, 0.75]
		]) {
			g.beginPath();
			g.arc(x * w, y * w, w * 0.17, 0, Math.PI * 2);
			g.stroke();
			for (let k = 0; k < 6; k++) {
				const a = (k / 6) * Math.PI * 2;
				g.beginPath();
				g.ellipse(x * w + Math.cos(a) * w * 0.085, y * w + Math.sin(a) * w * 0.085, w * 0.05, w * 0.024, a, 0, Math.PI * 2);
				g.fill();
			}
			g.beginPath();
			g.arc(x * w, y * w, w * 0.028, 0, Math.PI * 2);
			g.fill();
		}
	});
}

/** White silk figured with galloping horses, each a hand long (Bidam's robe). */
export function horses(m: RelicMats, base: string, ink: string): THREE.MeshPhysicalMaterial {
	return figured(m, `horses:${base}:${ink}`, base, 0.26, (g, w) => {
		g.fillStyle = ink;
		g.strokeStyle = ink;
		g.lineCap = 'round';
		const horse = (cx: number, cy: number, s: number) => {
			g.save();
			g.translate(cx, cy);
			g.beginPath();
			g.ellipse(0, 0, s * 0.55, s * 0.2, -0.08, 0, Math.PI * 2);
			g.fill();
			g.beginPath();
			g.moveTo(s * 0.3, -s * 0.12);
			g.lineTo(s * 0.62, -s * 0.56);
			g.lineTo(s * 0.8, -s * 0.44);
			g.lineTo(s * 0.55, s * 0.04);
			g.closePath();
			g.fill();
			g.beginPath();
			g.ellipse(s * 0.8, -s * 0.46, s * 0.2, s * 0.085, 0.5, 0, Math.PI * 2);
			g.fill();
			g.lineWidth = s * 0.075;
			for (const [x0, y0, x1, y1, x2, y2] of [
				[0.4, 0.1, 0.7, 0.2, 0.98, 0.12],
				[0.3, 0.12, 0.5, 0.36, 0.76, 0.42],
				[-0.4, 0.1, -0.7, 0.24, -1.0, 0.2],
				[-0.3, 0.12, -0.56, 0.38, -0.84, 0.46]
			]) {
				g.beginPath();
				g.moveTo(x0 * s, y0 * s);
				g.quadraticCurveTo(x1 * s, y1 * s, x2 * s, y2 * s);
				g.stroke();
			}
			g.lineWidth = s * 0.09;
			g.beginPath();
			g.moveTo(-s * 0.52, -s * 0.08);
			g.quadraticCurveTo(-s * 0.8, -s * 0.36, -s * 1.08, -s * 0.2);
			g.stroke();
			g.restore();
		};
		horse(w * 0.3, w * 0.27, w * 0.2);
		horse(w * 0.74, w * 0.77, w * 0.2);
	});
}

/** A skirt cloth in upright stripes, one colour to a pleat (색동). */
export function striped(m: RelicMats, colors: string[]): THREE.MeshPhysicalMaterial {
	return cached(m, `stripe:${colors.join()}`, () => {
		const [c, g] = paintCanvas(colors.length * 32, 8);
		colors.forEach((col, i) => {
			g.fillStyle = col;
			g.fillRect(i * 32, 0, 32, 8);
		});
		const tex = m.kit.own(new THREE.CanvasTexture(c));
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		const mat = silkMaterial(m.kit, '#ffffff', '#ffffff', { damask: false, roughness: 0.66 });
		mat.map = tex;
		return mat;
	});
}

export type PlateLook = 'steel' | 'black' | 'gilt' | 'blue' | 'white';

const PLATE: Record<PlateLook, [string, string]> = {
	steel: ['#c6cbd0', '#858c93'],
	black: ['#2a2422', '#0f0d0d'],
	blue: ['#4a5f8e', '#1c2742'],
	gilt: ['#f0cf80', '#b98a2c'],
	white: ['#eef0f1', '#b9bec3']
};

/**
 * Lamellar (찰갑): one small plate (소찰), round at the head and square at the foot (上圓下方), pierced
 * for the laces. Plates overlap sideways in a row, and each row hangs outside the foot of the row
 * above, so the round heads are what shows. The tile is one plate; a row is stretched to its height,
 * so the long waist plates and the short body plates share it.
 */
export function lamellae(m: RelicMats, look: PlateLook, cord: string): THREE.MeshPhysicalMaterial {
	return cached(m, `lam:${look}:${cord}`, () => {
		const plate = PLATE[look];
		const shape = (g: CanvasRenderingContext2D, w: number, h: number) => {
			g.beginPath();
			g.moveTo(w * 0.04, h);
			g.lineTo(w * 0.04, h * 0.2);
			g.quadraticCurveTo(w * 0.04, h * 0.03, w * 0.5, h * 0.03);
			g.quadraticCurveTo(w * 0.96, h * 0.03, w * 0.96, h * 0.2);
			g.lineTo(w * 0.96, h);
			g.closePath();
		};
		/** Laces: a stitch across the middle that ties plate to plate, and two down the foot that hang the next row. */
		const laces = (g: CanvasRenderingContext2D, w: number, h: number) => {
			g.fillRect(w * 0.2, h * 0.47, w * 0.6, h * 0.045);
			for (const x of [0.3, 0.7]) g.fillRect(w * x - w * 0.045, h * 0.7, w * 0.09, h * 0.3);
		};
		const r = relief(m.kit, 96, 160, {
			wrap: true,
			strength: 3.6,
			height: (g, w, h) => {
				g.fillStyle = '#1c1c1c';
				g.fillRect(0, 0, w, h);
				shape(g, w, h);
				// each plate is bowed a little across its width, and its right edge lies under its neighbour
				const grad = g.createLinearGradient(0, 0, w, 0);
				grad.addColorStop(0, '#9a9a9a');
				grad.addColorStop(0.45, '#eaeaea');
				grad.addColorStop(1, '#6e6e6e');
				g.fillStyle = grad;
				g.fill();
				g.fillStyle = '#ffffff';
				laces(g, w, h);
			},
			color: (g, w, h) => {
				g.fillStyle = '#09090a';
				g.fillRect(0, 0, w, h);
				shape(g, w, h);
				const grad = g.createLinearGradient(0, 0, 0, h);
				grad.addColorStop(0, plate[1]);
				grad.addColorStop(0.3, plate[0]);
				grad.addColorStop(1, plate[1]);
				g.fillStyle = grad;
				g.fill();
				g.fillStyle = cord;
				laces(g, w, h);
			}
		});
		const base = look === 'black' ? (m.lacquer as THREE.MeshPhysicalMaterial) : look === 'gilt' ? m.gold : m.greyIron;
		const mat = chased(base, r, 1);
		mat.metalness = look === 'black' ? 0.15 : look === 'blue' ? 0.55 : look === 'white' ? 0.5 : 0.72;
		mat.roughness = look === 'black' ? 0.28 : 0.4;
		mat.side = THREE.DoubleSide;
		return mat;
	});
}

/**
 * One lamella, full to its edges, for a coat in which every plate is its own piece of geometry (see
 * `attireArmor.ts`): the two holes at its head, the lace that ties it to its neighbours across the
 * middle, and the two that hang the next row from its foot. The head is at the top of the tile.
 */
export function lamella(m: RelicMats, look: PlateLook, cord: string): THREE.MeshPhysicalMaterial {
	return cached(m, `lam1:${look}:${cord}`, () => {
		const plate = PLATE[look];
		const laces = (g: CanvasRenderingContext2D, w: number, h: number) => {
			g.fillRect(w * 0.14, h * 0.4, w * 0.72, h * 0.05);
			for (const x of [0.3, 0.7]) g.fillRect(w * x - w * 0.055, h * 0.58, w * 0.11, h * 0.25);
		};
		const holes = (g: CanvasRenderingContext2D, w: number, h: number) => {
			for (const x of [0.3, 0.7]) {
				g.beginPath();
				g.arc(w * x, h * 0.13, w * 0.05, 0, Math.PI * 2);
				g.fill();
			}
		};
		const r = relief(m.kit, 64, 128, {
			strength: 3.2,
			height: (g, w, h) => {
				g.fillStyle = '#808080';
				g.fillRect(0, 0, w, h);
				g.fillStyle = '#2c2c2c';
				holes(g, w, h);
				g.fillStyle = '#ffffff';
				laces(g, w, h);
			},
			color: (g, w, h) => {
				const grad = g.createLinearGradient(0, 0, 0, h);
				grad.addColorStop(0, plate[0]);
				grad.addColorStop(0.5, plate[0]);
				grad.addColorStop(1, plate[1]);
				g.fillStyle = grad;
				g.fillRect(0, 0, w, h);
				// worn bright along the edges, where plate rubs on plate
				g.strokeStyle = 'rgba(255,255,255,0.16)';
				g.lineWidth = w * 0.07;
				g.strokeRect(0, 0, w, h);
				g.fillStyle = '#0b0a0a';
				holes(g, w, h);
				g.fillStyle = cord;
				laces(g, w, h);
			}
		});
		const base = look === 'black' ? (m.lacquer as THREE.MeshPhysicalMaterial) : look === 'gilt' ? m.gold : m.greyIron;
		const mat = chased(base, r, 1);
		mat.metalness = look === 'black' ? 0.15 : look === 'blue' ? 0.55 : look === 'white' ? 0.5 : 0.72;
		mat.roughness = look === 'black' ? 0.46 : 0.4;
		if (look === 'black') soften(mat);
		mat.side = THREE.DoubleSide;
		return mat;
	});
}

/** Lacquer on armour is rubbed, not a mirror: under the hall's lights a full clear coat burns a plate out to white. */
const soften = (mat: THREE.MeshPhysicalMaterial): void => {
	mat.clearcoat = 0.22;
	mat.clearcoatRoughness = 0.4;
};

/** Plain plate in an armour's finish, for the pieces too large to be lamellae: a neck guard's uprights, a shoulder cop, splints. */
export function plateMetal(m: RelicMats, look: PlateLook): THREE.MeshPhysicalMaterial {
	return cached(m, `plate1:${look}`, () => {
		const base = look === 'black' ? (m.lacquer as THREE.MeshPhysicalMaterial) : look === 'gilt' ? m.gold : m.greyIron;
		const mat = base.clone();
		mat.onBeforeCompile = base.onBeforeCompile;
		mat.customProgramCacheKey = base.customProgramCacheKey;
		if (look !== 'gilt') mat.color.set(new THREE.Color(PLATE[look][0]).lerp(new THREE.Color(PLATE[look][1]), 0.3));
		mat.metalness = look === 'black' ? 0.15 : look === 'blue' ? 0.55 : look === 'white' ? 0.5 : 0.72;
		mat.roughness = look === 'black' ? 0.46 : 0.4;
		if (look === 'black') soften(mat);
		mat.side = THREE.DoubleSide;
		mat.userData.owned = true;
		return mat;
	});
}

/** The rivets and rolled rims that go with a finish: iron on iron, gilt on lacquer and on blued plate, silver on white. */
export function trimMetal(m: RelicMats, look: PlateLook): THREE.MeshPhysicalMaterial {
	return look === 'steel' ? m.greyIron : look === 'white' ? m.silver : look === 'gilt' ? m.gold : m.giltBronze;
}

/** Riveted plate (판갑): long iron strips, a row of rivet heads down each seam. */
/** Riveted iron plate; `black` is lacquered over, as the Kofun-period cuirasses of Yamato often were. */
export function riveted(m: RelicMats, across: boolean, look: 'iron' | 'black' = 'iron'): THREE.MeshPhysicalMaterial {
	return cached(m, `plate:${across}:${look}`, () => {
		const r = relief(m.kit, 128, 128, {
			wrap: true,
			strength: 3,
			height: (g, w, h) => {
				g.fillStyle = '#9a9a9a';
				g.fillRect(0, 0, w, h);
				g.fillStyle = '#3a3a3a';
				if (across) g.fillRect(0, 0, w, 5);
				else g.fillRect(0, 0, 5, h);
				g.fillStyle = '#ffffff';
				for (let k = 0; k < 4; k++) {
					g.beginPath();
					if (across) g.arc((k + 0.5) * (w / 4), 16, 6, 0, Math.PI * 2);
					else g.arc(16, (k + 0.5) * (h / 4), 6, 0, Math.PI * 2);
					g.fill();
				}
			}
		});
		const mat = chased(m.greyIron, r, 0.9);
		mat.color.set(look === 'black' ? '#2c282c' : '#aab0b6');
		mat.metalness = look === 'black' ? 0.35 : 0.75;
		mat.roughness = look === 'black' ? 0.3 : 0.42;
		return mat;
	});
}

/** Splints (굉갑, 경갑): long narrow strips side by side, laced top and bottom, for forearm and shin. */
export function splints(m: RelicMats, look: PlateLook, cord: string): THREE.MeshPhysicalMaterial {
	return cached(m, `splint:${look}:${cord}`, () => {
		const plate = PLATE[look];
		const r = relief(m.kit, 64, 256, {
			wrap: true,
			strength: 3,
			height: (g, w, h) => {
				const grad = g.createLinearGradient(0, 0, w, 0);
				grad.addColorStop(0, '#3a3a3a');
				grad.addColorStop(0.12, '#b0b0b0');
				grad.addColorStop(0.5, '#eeeeee');
				grad.addColorStop(0.9, '#9a9a9a');
				grad.addColorStop(1, '#3a3a3a');
				g.fillStyle = grad;
				g.fillRect(0, 0, w, h);
				g.fillStyle = '#ffffff';
				for (const y of [0.06, 0.5, 0.94]) g.fillRect(w * 0.3, h * y - 4, w * 0.4, 8);
			},
			color: (g, w, h) => {
				const grad = g.createLinearGradient(0, 0, w, 0);
				grad.addColorStop(0, plate[1]);
				grad.addColorStop(0.5, plate[0]);
				grad.addColorStop(1, plate[1]);
				g.fillStyle = grad;
				g.fillRect(0, 0, w, h);
				g.fillStyle = cord;
				for (const y of [0.06, 0.5, 0.94]) g.fillRect(w * 0.3, h * y - 4, w * 0.4, 8);
			}
		});
		const base = look === 'black' ? (m.lacquer as THREE.MeshPhysicalMaterial) : look === 'gilt' ? m.gold : m.greyIron;
		const mat = chased(base, r, 1);
		mat.metalness = look === 'black' ? 0.15 : 0.7;
		mat.roughness = look === 'black' ? 0.3 : 0.42;
		mat.side = THREE.DoubleSide;
		return mat;
	});
}

/** Leather: belts, straps, boots and the bindings of armour. */
export function leather(m: RelicMats, color: string): THREE.MeshStandardMaterial {
	return cached(m, `leather:${color}`, () => {
		const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, side: THREE.DoubleSide });
		mat.userData.owned = true;
		return mat;
	});
}

/** Fur: sable, bear or white fox, the hair lying in short strokes. */
export function fur(m: RelicMats, color: string): THREE.MeshStandardMaterial {
	return cached(m, `fur:${color}`, () => {
		const [c, g] = paintCanvas(256, 256);
		const base = new THREE.Color(color);
		g.fillStyle = `#${base.getHexString()}`;
		g.fillRect(0, 0, 256, 256);
		let seed = 7;
		const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
		for (let i = 0; i < 2600; i++) {
			const x = rnd() * 256;
			const y = rnd() * 256;
			const k = rnd();
			g.strokeStyle = `#${base.clone().lerp(new THREE.Color(k > 0.5 ? '#ffffff' : '#000000'), 0.1 + rnd() * 0.22).getHexString()}`;
			g.lineWidth = 1 + rnd();
			g.beginPath();
			g.moveTo(x, y);
			g.lineTo(x + (rnd() - 0.5) * 7, y + 7 + rnd() * 12);
			g.stroke();
		}
		const tex = m.kit.own(new THREE.CanvasTexture(c));
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(1 / 0.16, 1 / 0.16);
		const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 1, metalness: 0, side: THREE.DoubleSide });
		mat.userData.owned = true;
		return mat;
	});
}

/** Bands of colour across a sleeve (색동), each `size` metres deep. */
export function banded(m: RelicMats, colors: string[], size = 0.06): THREE.MeshPhysicalMaterial {
	return cached(m, `band:${colors.join()}:${size}`, () => {
		const [c, g] = paintCanvas(8, colors.length * 32);
		colors.forEach((col, i) => {
			g.fillStyle = col;
			g.fillRect(0, i * 32, 8, 32);
		});
		const tex = m.kit.own(new THREE.CanvasTexture(c));
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(1, 1 / (size * colors.length));
		const mat = silkMaterial(m.kit, '#ffffff', '#ffffff', { damask: false, roughness: 0.64 });
		mat.map = tex;
		return mat;
	});
}

/** A band woven with a running key-fret (뇌문). */
export function fret(m: RelicMats, base: string, line: string): THREE.MeshPhysicalMaterial {
	return figured(m, `fret:${base}:${line}`, base, 0.05, (g, w) => {
		g.strokeStyle = line;
		g.lineWidth = w * 0.07;
		g.lineJoin = 'miter';
		g.beginPath();
		const p = (x: number, y: number) => [x * w, y * w] as const;
		g.moveTo(...p(0, 0.82));
		for (const [x, y] of [
			[0.82, 0.82],
			[0.82, 0.18],
			[0.22, 0.18],
			[0.22, 0.6],
			[0.6, 0.6],
			[0.6, 0.4],
			[0.42, 0.4]
		])
			g.lineTo(...p(x, y));
		g.stroke();
		g.beginPath();
		g.moveTo(...p(0.82, 0.82));
		g.lineTo(...p(1, 0.82));
		g.stroke();
	});
}

/**
 * Cloth with figures set at fixed places on the body, not repeated: the canvas is 1.2 m round the
 * body by 1.6 m of height, the front seam down its middle. `at(u, y)` gives canvas pixels for a
 * point `u` metres to the wearer's left of the front centre and `y` metres above the floor.
 */
export function placed(m: RelicMats, key: string, base: string, draw: (g: CanvasRenderingContext2D, at: (u: number, y: number) => [number, number], px: number) => void): THREE.MeshPhysicalMaterial {
	return cached(m, `placed:${key}`, () => {
		const W = 1024;
		const H = 1366;
		const [c, g] = paintCanvas(W, H);
		g.fillStyle = base;
		g.fillRect(0, 0, W, H);
		draw(g, (u, y) => [(u / 1.2 + 0.5) * W, (1 - y / 1.6) * H], W / 1.2);
		const tex = m.kit.own(new THREE.CanvasTexture(c));
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
		tex.repeat.set(1 / 1.2, 1 / 1.6);
		tex.offset.set(0.5, 0);
		tex.anisotropy = 8;
		const mat = silkMaterial(m.kit, '#ffffff', lighten(base, 0.35), { damask: false, roughness: 0.6 });
		mat.map = tex;
		return mat;
	});
}

/** A dragon in thread: a coiled body with a crest, four clawed legs and a horned head. `s` is its length in pixels. */
function dragon(g: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string, flip = 1): void {
	g.save();
	g.translate(cx, cy);
	g.scale(flip, 1);
	g.strokeStyle = color;
	g.fillStyle = color;
	g.lineCap = 'round';
	g.lineJoin = 'round';
	const spine: [number, number][] = [];
	for (let i = 0; i <= 40; i++) {
		const t = i / 40;
		// rising: tail low, two coils, head high and turned back
		spine.push([Math.sin(t * Math.PI * 2.4) * s * 0.3 * (0.5 + t * 0.5), (0.5 - t) * s]);
	}
	for (let i = 1; i < spine.length; i++) {
		const t = i / 40;
		g.lineWidth = s * (0.035 + 0.075 * Math.sin(Math.min(1, t * 1.25) * Math.PI) + 0.02);
		g.beginPath();
		g.moveTo(spine[i - 1][0], spine[i - 1][1]);
		g.lineTo(spine[i][0], spine[i][1]);
		g.stroke();
	}
	// the crest of fins along the back
	g.lineWidth = s * 0.014;
	for (let i = 3; i < 38; i += 2) {
		const [x, y] = spine[i];
		const [px, py] = spine[i - 1];
		const nx = -(y - py);
		const ny = x - px;
		const k = (s * 0.075) / Math.hypot(nx, ny);
		g.beginPath();
		g.moveTo(x, y);
		g.lineTo(x + nx * k, y + ny * k - s * 0.02);
		g.stroke();
	}
	// legs, each ending in three claws
	for (const [i, side] of [
		[9, 1],
		[15, -1],
		[26, 1],
		[31, -1]
	]) {
		const [x, y] = spine[i];
		const ex = x + side * s * 0.2;
		const ey = y + s * 0.07;
		g.lineWidth = s * 0.03;
		g.beginPath();
		g.moveTo(x, y);
		g.quadraticCurveTo(x + side * s * 0.1, y - s * 0.06, ex, ey);
		g.stroke();
		g.lineWidth = s * 0.012;
		for (const a of [-0.5, 0, 0.5]) {
			g.beginPath();
			g.moveTo(ex, ey);
			g.lineTo(ex + side * Math.cos(a) * s * 0.06, ey + Math.sin(a) * s * 0.06 + s * 0.02);
			g.stroke();
		}
	}
	// the head: long jaws, a horn and whiskers
	const [hx, hy] = spine[40];
	g.beginPath();
	g.ellipse(hx + s * 0.05, hy - s * 0.01, s * 0.1, s * 0.055, -0.5, 0, Math.PI * 2);
	g.fill();
	g.lineWidth = s * 0.016;
	for (const [dx, dy] of [
		[-0.1, -0.14],
		[-0.02, -0.17]
	]) {
		g.beginPath();
		g.moveTo(hx, hy - s * 0.03);
		g.lineTo(hx + dx * s, hy + dy * s);
		g.stroke();
	}
	g.lineWidth = s * 0.008;
	for (const dy of [-0.02, 0.05]) {
		g.beginPath();
		g.moveTo(hx + s * 0.13, hy - s * 0.04);
		g.quadraticCurveTo(hx + s * 0.24, hy + dy * s - s * 0.1, hx + s * 0.28, hy + dy * s);
		g.stroke();
	}
	g.restore();
}

/** Crimson silk with one great dragon in gold thread on the breast and one on the back (Munmu). */
export function dragonRobe(m: RelicMats, base: string, gold: string): THREE.MeshPhysicalMaterial {
	return placed(m, `dragon:${base}:${gold}`, base, (g, at, px) => {
		const [fx, fy] = at(0, 1.02);
		dragon(g, fx, fy, px * 0.56, gold);
		const [bx, by] = at(0.6, 1.02);
		dragon(g, bx, by, px * 0.56, gold, -1);
		dragon(g, bx - px * 1.2, by, px * 0.56, gold, -1);
		// clouds scattered between
		g.strokeStyle = gold;
		g.lineWidth = px * 0.006;
		for (const [u, y] of [
			[0.27, 1.3],
			[-0.3, 1.12],
			[0.3, 0.7],
			[-0.26, 0.5],
			[0.22, 0.3],
			[-0.2, 0.86]
		]) {
			const [x, yy] = at(u, y);
			for (let k = 0; k < 3; k++) {
				g.beginPath();
				g.arc(x + (k - 1) * px * 0.022, yy - (k === 1 ? px * 0.012 : 0), px * 0.016, Math.PI, 0);
				g.stroke();
			}
		}
	});
}

/**
 * The upper robe of the gunmian (袞冕), black with eight of the Twelve Ornaments: the sun on the left
 * shoulder, the moon on the right, the stars behind, and in columns down the front and back the
 * dragon, the mountain, the pheasant, the flame and the pair of ritual cups.
 */
export function twelveOrnaments(m: RelicMats): THREE.MeshPhysicalMaterial {
	return placed(m, 'twelve', '#16131a', (g, at, px) => {
		const gold = '#d9aa3a';
		const disc = (u: number, y: number, r: number, fill: string, rim: string) => {
			const [x, yy] = at(u, y);
			g.fillStyle = fill;
			g.beginPath();
			g.arc(x, yy, r * px, 0, Math.PI * 2);
			g.fill();
			g.strokeStyle = rim;
			g.lineWidth = px * 0.006;
			g.stroke();
			return [x, yy] as const;
		};
		// 日: a red sun with the three-legged crow in it
		const [sx, sy] = disc(0.135, 1.385, 0.042, '#c2261c', gold);
		g.fillStyle = '#16131a';
		g.beginPath();
		g.ellipse(sx, sy, px * 0.02, px * 0.012, -0.3, 0, Math.PI * 2);
		g.fill();
		g.fillRect(sx - px * 0.012, sy, px * 0.004, px * 0.022);
		g.fillRect(sx - px * 0.002, sy, px * 0.004, px * 0.024);
		g.fillRect(sx + px * 0.008, sy, px * 0.004, px * 0.022);
		// 月: a white moon with the hare under the cassia
		const [mx, my] = disc(-0.135, 1.385, 0.042, '#ece8dc', gold);
		g.fillStyle = '#7a9a86';
		g.beginPath();
		g.ellipse(mx - px * 0.006, my + px * 0.008, px * 0.016, px * 0.011, 0, 0, Math.PI * 2);
		g.fill();
		g.fillRect(mx + px * 0.004, my - px * 0.02, px * 0.004, px * 0.018);
		// 星辰: three stars joined by a line, behind the neck
		for (const off of [0.6, -0.6]) {
			const pts = [-0.05, 0, 0.05].map((d, i) => at(off + d, 1.36 + (i === 1 ? 0.03 : 0)));
			g.strokeStyle = gold;
			g.lineWidth = px * 0.004;
			g.beginPath();
			pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
			g.stroke();
			g.fillStyle = '#f1e2a6';
			for (const [x, y] of pts) {
				g.beginPath();
				g.arc(x, y, px * 0.011, 0, Math.PI * 2);
				g.fill();
			}
		}
		const column = (u: number, flip: number) => {
			// 龍
			const [dx, dy] = at(u, 1.215);
			dragon(g, dx, dy, px * 0.13, gold, flip);
			// 山: three peaks
			const [hx, hy] = at(u, 1.03);
			g.fillStyle = '#4f8a6a';
			g.strokeStyle = gold;
			g.lineWidth = px * 0.004;
			for (const [o, h] of [
				[-0.03, 0.04],
				[0.03, 0.04],
				[0, 0.07]
			]) {
				g.beginPath();
				g.moveTo(hx + (o - 0.03) * px, hy + px * 0.035);
				g.lineTo(hx + o * px, hy + px * 0.035 - h * px);
				g.lineTo(hx + (o + 0.03) * px, hy + px * 0.035);
				g.closePath();
				g.fill();
				g.stroke();
			}
			// 華蟲: the pheasant, a red breast and a long barred tail
			const [px0, py0] = at(u, 0.9);
			g.fillStyle = '#c2422c';
			g.beginPath();
			g.ellipse(px0, py0, px * 0.026, px * 0.016, -0.4 * flip, 0, Math.PI * 2);
			g.fill();
			g.fillStyle = '#3f7a5a';
			g.beginPath();
			g.arc(px0 + flip * px * 0.024, py0 - px * 0.018, px * 0.009, 0, Math.PI * 2);
			g.fill();
			g.strokeStyle = gold;
			g.lineWidth = px * 0.007;
			g.beginPath();
			g.moveTo(px0 - flip * px * 0.02, py0 + px * 0.006);
			g.quadraticCurveTo(px0 - flip * px * 0.06, py0 + px * 0.01, px0 - flip * px * 0.075, py0 + px * 0.04);
			g.stroke();
			// 火: a flame
			const [fx, fy] = at(u, 0.78);
			g.fillStyle = '#d9522a';
			g.beginPath();
			g.moveTo(fx, fy - px * 0.042);
			g.bezierCurveTo(fx + px * 0.04, fy - px * 0.005, fx + px * 0.026, fy + px * 0.034, fx, fy + px * 0.034);
			g.bezierCurveTo(fx - px * 0.026, fy + px * 0.034, fx - px * 0.04, fy - px * 0.005, fx - px * 0.012, fy - px * 0.016);
			g.closePath();
			g.fill();
			// 宗彝: two ritual cups, a tiger on one and a monkey on the other
			const [cx, cy] = at(u, 0.66);
			g.strokeStyle = gold;
			g.lineWidth = px * 0.005;
			for (const o of [-0.022, 0.022]) {
				g.beginPath();
				g.moveTo(cx + (o - 0.014) * px, cy - px * 0.026);
				g.lineTo(cx + (o - 0.008) * px, cy + px * 0.026);
				g.lineTo(cx + (o + 0.008) * px, cy + px * 0.026);
				g.lineTo(cx + (o + 0.014) * px, cy - px * 0.026);
				g.closePath();
				g.stroke();
				g.fillStyle = gold;
				g.fillRect(cx + (o - 0.005) * px, cy - px * 0.008, px * 0.01, px * 0.012);
			}
		};
		column(0.16, 1);
		column(-0.16, -1);
		column(0.44, 1);
		column(-0.44, -1);
	});
}

/** The crimson skirt of the gunmian with its four ornaments in rows: pondweed, rice, the axe and the 黻 figure. */
export function fourOrnaments(m: RelicMats, base: string): THREE.MeshPhysicalMaterial {
	return figured(m, `four:${base}`, base, 0.3, (g, w) => {
		const s = w / 256;
		for (const [ox, oy] of [
			[0, 0],
			[128, 128]
		]) {
			g.save();
			g.translate(ox, oy);
			// 藻: pondweed
			g.strokeStyle = '#4f9a6a';
			g.lineWidth = 3 * s;
			for (const dx of [-8, 0, 8]) {
				g.beginPath();
				g.moveTo((32 + dx) * s, 50 * s);
				g.quadraticCurveTo((32 + dx * 2.4) * s, 32 * s, (32 + dx) * s, 14 * s);
				g.stroke();
			}
			// 粉米: grains of rice in a ring
			g.fillStyle = '#f1ede2';
			for (let k = 0; k < 8; k++) {
				const a = (k / 8) * Math.PI * 2;
				g.beginPath();
				g.ellipse((96 + Math.cos(a) * 12) * s, (32 + Math.sin(a) * 12) * s, 4 * s, 2.4 * s, a, 0, Math.PI * 2);
				g.fill();
			}
			// 黼: the axe, black blade and white edge
			g.fillStyle = '#16131a';
			g.beginPath();
			g.moveTo(20 * s, 78 * s);
			g.lineTo(44 * s, 78 * s);
			g.lineTo(50 * s, 112 * s);
			g.lineTo(14 * s, 112 * s);
			g.closePath();
			g.fill();
			g.fillStyle = '#f1ede2';
			g.fillRect(14 * s, 106 * s, 36 * s, 6 * s);
			// 黻: two bows back to back
			g.strokeStyle = '#2b4a8a';
			g.lineWidth = 4 * s;
			for (const dir of [1, -1]) {
				g.beginPath();
				g.moveTo((96 + dir * 3) * s, 78 * s);
				g.lineTo((96 + dir * 14) * s, 78 * s);
				g.lineTo((96 + dir * 14) * s, 95 * s);
				g.lineTo((96 + dir * 3) * s, 95 * s);
				g.lineTo((96 + dir * 3) * s, 112 * s);
				g.lineTo((96 + dir * 14) * s, 112 * s);
				g.stroke();
			}
			g.restore();
		}
	});
}

/** A monk's kasaya (가사): the cloth pieced like paddy fields (田相), long strips crossed by short seams. */
export function patched(m: RelicMats, base: string, seam: string): THREE.MeshPhysicalMaterial {
	return figured(m, `patched:${base}:${seam}`, base, 0.36, (g, w) => {
		g.fillStyle = seam;
		// two long strips across the tile, each cut into a long piece and a short one, offset row to row
		for (const x of [0, 0.5]) g.fillRect(x * w, 0, w * 0.035, w);
		for (const [x, y] of [
			[0, 0.0],
			[0, 0.68],
			[0.5, 0.34],
			[0.5, 0.86]
		])
			g.fillRect(x * w, y * w, w * 0.5, w * 0.03);
		// a faint second line inside each seam, the stitching
		g.globalAlpha = 0.35;
		for (const x of [0.06, 0.56]) g.fillRect(x * w, 0, w * 0.008, w);
		g.globalAlpha = 1;
	});
}
