import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FLOWER, FIVE, type Seed } from './beds';

/**
 * The flowers as shapes, so each is known across the field by its colour and its form, as each
 * person is by their dress. The shapes are the stage's (`bloomParts` in `src/lib/stage/build/realms.ts`,
 * which is private, so they are copied here at a gardener's scale); the colours of the five are the
 * wiki's (`FLOWER_DEFS`).
 *
 *   Bone-Hone      a spire of white florets on an ivory stem like a bone, an orange heart
 *   Flesh-Refresh  a full peach-pink globe
 *   Blood-Flood    a deep red cup that drips
 *   Breath-Undeath a pale blue puff, like air
 *   Soul-Whole     a grey-blue bell that nods, like smoke
 *   Ruin-Human     a magenta thorn on a black stem (the walled bed only)
 *   Kind-Mind      an orange lotus on a black stem, facing it
 */

export type Kind = Seed | 'ruin' | 'kind';
type Shape = 'spire' | 'globe' | 'cup' | 'puff' | 'bell' | 'thorn' | 'lotus';

export const LOOK: Record<Kind, { shape: Shape; petal: string; heart: string; stem: string; stemH: number; head: number }> = {
	bone: { shape: 'spire', petal: FLOWER.bone.color, heart: '#e8922a', stem: '#e8dfc8', stemH: 0.6, head: 0.5 },
	flesh: { shape: 'globe', petal: FLOWER.flesh.color, heart: '#e9b93c', stem: '#5d9446', stemH: 0.44, head: 0.42 },
	blood: { shape: 'cup', petal: FLOWER.blood.color, heart: '#e9b93c', stem: '#5d9446', stemH: 0.46, head: 0.42 },
	breath: { shape: 'puff', petal: FLOWER.breath.color, heart: '#e9b93c', stem: '#5d9446', stemH: 0.5, head: 0.4 },
	// the wiki's pale grey-blue washes to white in the field's sun: shaded a third toward smoke so it reads as written
	soul: { shape: 'bell', petal: `#${new THREE.Color(FLOWER.soul.color).lerp(new THREE.Color('#7f97b4'), 0.35).getHexString()}`, heart: '#f7fbff', stem: '#5d9446', stemH: 0.62, head: 0.46 },
	ruin: { shape: 'thorn', petal: '#e23a78', heart: '#4a1028', stem: '#1a1014', stemH: 0.56, head: 0.46 },
	kind: { shape: 'lotus', petal: '#ff7a1a', heart: '#ffe08a', stem: '#1a1a1a', stemH: 0.5, head: 0.5 }
};

/** Give a part one colour and make it plain triangles, so parts of any kind can be merged. */
function tone(geo: THREE.BufferGeometry, color: string): THREE.BufferGeometry {
	const g = geo.index ? geo.toNonIndexed() : geo;
	if (g !== geo) geo.dispose();
	const c = new THREE.Color(color);
	const n = g.attributes.position.count;
	const arr = new Float32Array(n * 3);
	for (let i = 0; i < n; i++) arr.set([c.r, c.g, c.b], i * 3);
	g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
	g.deleteAttribute('uv');
	return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const g = mergeGeometries(parts)!;
	for (const p of parts) p.dispose();
	return g;
}

/**
 * The head of a flower, its foot at the top of the stalk (y 0), coloured by vertex. The stage's unit
 * flower, less its stem, scaled to `LOOK.head`.
 */
export function headGeometry(kind: Kind): THREE.BufferGeometry {
	const k = LOOK[kind];
	const parts: THREE.BufferGeometry[] = [];
	const petal = (g: THREE.BufferGeometry) => parts.push(tone(g, k.petal));
	const heart = (g: THREE.BufferGeometry) => parts.push(tone(g, k.heart));
	switch (k.shape) {
		case 'spire':
			for (let i = 0; i < 9; i++) {
				const a = i * 2.4;
				const r = 0.2 - i * 0.015;
				petal(new THREE.SphereGeometry(0.17 - i * 0.01, 7, 5).scale(1, 0.6, 1).translate(Math.cos(a) * r, -0.8 + i * 0.12, Math.sin(a) * r));
			}
			heart(new THREE.SphereGeometry(0.1, 7, 5).translate(0, 0.22, 0));
			break;
		case 'globe':
			petal(new THREE.SphereGeometry(0.42, 12, 8).translate(0, 0.3, 0));
			break;
		case 'cup':
			petal(new THREE.CylinderGeometry(0.5, 0.12, 0.55, 10, 1, true).translate(0, 0.25, 0));
			heart(new THREE.SphereGeometry(0.12, 7, 5).translate(0, 0.12, 0));
			// a drop hanging from the rim
			petal(new THREE.SphereGeometry(0.07, 6, 5).scale(0.7, 1.5, 0.7).translate(0.47, 0.38, 0));
			break;
		case 'puff':
			petal(new THREE.IcosahedronGeometry(0.48, 1).translate(0, 0.42, 0));
			break;
		case 'bell':
			petal(new THREE.ConeGeometry(0.36, 0.62, 10, 1, true).translate(0, -0.3, 0));
			heart(new THREE.SphereGeometry(0.08, 6, 4).translate(0, -0.62, 0));
			break;
		case 'thorn':
			petal(new THREE.OctahedronGeometry(0.45).scale(0.7, 1.3, 0.7).translate(0, 0.45, 0));
			petal(new THREE.OctahedronGeometry(0.4).rotateY(Math.PI / 4).scale(1.3, 0.4, 1.3).translate(0, 0.3, 0));
			heart(new THREE.SphereGeometry(0.14, 6, 4).translate(0, 0.5, 0.2));
			break;
		case 'lotus':
			for (let i = 0; i < 8; i++) petal(new THREE.ConeGeometry(0.16, 0.6, 4).rotateZ(-0.7).translate(0.22, 0.25, 0).rotateY((i * Math.PI) / 4));
			heart(new THREE.CylinderGeometry(0.16, 0.12, 0.12, 8).translate(0, 0.12, 0));
			break;
	}
	return merge(parts).scale(k.head, k.head, k.head);
}

/**
 * A stalk one metre tall with two leaves, coloured by vertex: the stem white and the leaves a pale
 * green, so an instance colour makes the stem its kind's and the leaves a shade of it.
 */
export function stalkGeometry(): THREE.BufferGeometry {
	const leaf = (y: number, turn: number) =>
		tone(new THREE.SphereGeometry(0.06, 6, 4).scale(1.9, 0.14, 0.7).translate(0.1, y, 0).rotateY(turn), '#a9d49a');
	return merge([tone(new THREE.CylinderGeometry(0.012, 0.016, 1, 5).translate(0, 0.5, 0), '#ffffff'), leaf(0.28, 0.4), leaf(0.5, 3.4)]);
}

/** A closed bud, coloured by instance. */
export const budGeometry = () => new THREE.SphereGeometry(0.05, 8, 6).scale(0.75, 1.3, 0.75).translate(0, 0.04, 0);
/** A seed's little mound of earth. */
export const moundGeometry = () => new THREE.SphereGeometry(0.075, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1);

/** A tuft of thin blades: weeds, or the wild grass of a bed never worked. */
export function bladesGeometry(n: number, h: number, seed: number): THREE.BufferGeometry {
	const parts: THREE.BufferGeometry[] = [];
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + seed;
		const lean = 0.25 + ((i * 37 + seed * 11) % 7) * 0.05;
		const len = h * (0.7 + ((i * 13) % 5) * 0.08);
		parts.push(
			tone(
				new THREE.ConeGeometry(0.018, len, 3)
					.translate(0, len / 2, 0)
					.rotateZ(lean)
					.rotateY(a),
				'#ffffff'
			)
		);
	}
	return merge(parts);
}

/** Five heads at once, for the meadow and the bouquet: one per seed, in order. */
export const SEED_KINDS: readonly Seed[] = FIVE;
