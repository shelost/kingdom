/**
 * The 3D map's ground, baked in Blender (scripts/bake-map-ground.mjs → scripts/blender/map-ground.py):
 * one GLB per lens (`FISH_EYES`) and per frame's vertical scale, at static/models/map/ground/<lens>-<frame>.glb
 * (fetched through `modelUrl`, so they can move to the models bucket), listed in
 * static/models/map/ground/index.json with the relief key each was baked from. The index is always read
 * from the site itself.
 *
 * The browser still computes the relief field (`reliefFor`): names, gods and markers stand on it, and the
 * paint is drawn from it. Blender's dissolve only removes vertices on flat ground and never moves one, so
 * the mesh stands exactly where that field does. A mesh is used only while its key is the live field's
 * key; otherwise (a new relief, no bake yet, terrain off) the map builds its mesh in the browser as before.
 */
import { BufferGeometry, type BufferAttribute } from 'three';
import type { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CosmosScope, FishEyeId } from './cosmos';
import { modelUrl } from './stage/modelUrl';

const DIR = '/models/map/ground';

/** Every frame whose vertical scale the ground can take (`reliefFor`'s vertScope). */
export const GROUND_FRAMES: readonly CosmosScope[] = ['cosmos', 'world', 'sphere', 'samhan'];
/** Grid step the bake samples the field at (the live mesh's own step), before Blender dissolves its flat ground. */
export const GROUND_STRIDE = 2;
/** The vertex attributes the ground shader reads, in the order the bake writes them. */
export const GROUND_ATTRS = ['position', 'morphPosition', 'uv', 'morphUv', 'sheet', 'morphSheet', 'shelf'] as const;

type GroundIndex = Record<string, { key: string; v: string }>;
let index: Promise<GroundIndex | null> | null = null;
let loader: Promise<GLTFLoader> | null = null;
const meshes = new Map<string, Promise<BufferGeometry | null>>();

function loadIndex(): Promise<GroundIndex | null> {
	index ??= fetch(`${DIR}/index.json`)
		.then((r) => (r.ok ? (r.json() as Promise<GroundIndex>) : null))
		.catch(() => null);
	return index;
}

function gltf(): Promise<GLTFLoader> {
	loader ??= Promise.all([import('three/examples/jsm/loaders/GLTFLoader.js'), import('three/examples/jsm/loaders/DRACOLoader.js')]).then(
		([{ GLTFLoader }, { DRACOLoader }]) => new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath('/draco/'))
	);
	return loader;
}

/** glTF's names for the bake's attributes (GLTFLoader lower-cases custom ones and calls TEXCOORD_1 `uv1`). */
const RENAME: Record<string, string> = {
	_morphposition: 'morphPosition',
	_sheet: 'sheet',
	_morphsheet: 'morphSheet',
	_shelf: 'shelf',
	uv1: 'morphUv'
};

/**
 * The baked ground for a lens and frame, ready for the ground material (`morphGeometry`'s attributes),
 * or null when there is no bake for that relief `key`. One fetch per mesh per page; the caller must not
 * dispose it (it is shared while the page lives).
 */
export async function bakedGround(lens: FishEyeId, frame: CosmosScope, key: string): Promise<BufferGeometry | null> {
	const name = `${lens}-${frame}`;
	const entry = (await loadIndex())?.[name];
	if (!entry || entry.key !== key) return null;
	const id = `${name}|${entry.v}`;
	let hit = meshes.get(id);
	if (!hit) {
		hit = gltf()
			.then((l) => l.loadAsync(modelUrl(`${DIR}/${name}.glb`) + `?v=${entry.v}`))
			.then((g) => {
				let geo: BufferGeometry | null = null;
				g.scene.traverse((o) => {
					const m = o as unknown as { isMesh?: boolean; geometry?: BufferGeometry };
					if (!geo && m.isMesh && m.geometry) geo = m.geometry;
				});
				return geo ? ground(geo) : null;
			})
			.catch(() => null);
		meshes.set(id, hit);
	}
	return hit;
}

function ground(src: BufferGeometry): BufferGeometry {
	const geo = new BufferGeometry();
	for (const [k, a] of Object.entries(src.attributes)) geo.setAttribute(RENAME[k] ?? k, a);
	geo.setIndex(src.getIndex());
	/* Pangaea's normals: the same mesh, shaped as the one circle. */
	const position = geo.getAttribute('position') as BufferAttribute;
	geo.setAttribute('position', geo.getAttribute('morphPosition'));
	geo.computeVertexNormals();
	geo.setAttribute('morphNormal', geo.getAttribute('normal').clone());
	geo.setAttribute('normal', src.getAttribute('normal'));
	geo.setAttribute('position', position);
	geo.computeBoundingSphere();
	if (geo.boundingSphere) geo.boundingSphere.radius *= 1.08;
	return geo;
}
