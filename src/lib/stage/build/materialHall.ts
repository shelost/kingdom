import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import { buildHall, type ExhibitSpec, type HallSpec } from './hall';
import type { RelicMats } from './relicModels';
import data from '$lib/data/materials.json';

/**
 * The hall of materials: every surface the stage is made of, one ball each, so a reader (and the next
 * builder) can see the whole palette side by side: the gold, the lacquers, the timbers, the stones and
 * tiles, the silks and hemps, skin and hair.
 *
 * Two sources, from `scripts/blender/materials-index.py` (src/lib/data/materials.json):
 *  - baked in Blender: every material in every glb under static/models, one kind per name, its own
 *    colour and normal maps cut to a swatch; the panel lists every model that uses it;
 *  - made in code: the relic materials the halls' makers share (RelicMats, CrownMats), built live.
 * The balls are 30 cm across on the hall's vessel stands.
 */

type Entry = {
	id: string;
	key: string;
	baked: boolean;
	family: string;
	en: string;
	ko: string;
	models?: { glb: string; material: string }[];
	map?: string;
	normal?: string;
	color?: number[];
	metal?: number;
	rough?: number;
	emissive?: number[];
	note?: string;
	type?: string;
	file?: string;
};
const ENTRIES = data as Entry[];

const R = 0.15;
let ball: THREE.SphereGeometry | null = null;
const sphere = () => (ball ??= new THREE.SphereGeometry(R, 64, 32));

const loader = new THREE.TextureLoader();
const texCache = new Map<string, THREE.Texture>();
function tex(url: string, color: boolean): THREE.Texture {
	let t = texCache.get(url);
	if (!t) {
		t = loader.load(url);
		t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
		t.anisotropy = 4;
		t.userData.owned = true;
		texCache.set(url, t);
	}
	return t;
}

/** The ball on its stand: its foot at the piece's y 0. */
function onBall(mat: THREE.Material): THREE.Group {
	const g = new THREE.Group();
	const m = new THREE.Mesh(sphere(), mat);
	m.position.y = R;
	m.castShadow = true;
	g.add(m);
	return g;
}

function bakedBall(e: Entry): THREE.Group {
	const c = e.color ?? [0.8, 0.8, 0.8];
	const mat = new THREE.MeshStandardMaterial({
		// the map carries the colour; with no map the mean colour stands for it
		color: e.map ? '#ffffff' : new THREE.Color(c[0], c[1], c[2]),
		map: e.map ? tex(e.map, true) : null,
		normalMap: e.normal ? tex(e.normal, false) : null,
		metalness: e.metal ?? 0,
		roughness: e.rough ?? 0.8
	});
	if (e.emissive) mat.emissive.setRGB(e.emissive[0], e.emissive[1], e.emissive[2]);
	mat.userData.owned = true;
	return onBall(mat);
}

const FAMILY: Record<string, { en: string; ko: string; sign?: { en: string; ko: string } }> = {
	metal: { en: 'Metals', ko: '금속' },
	lacquer: { en: 'Lacquer and Paint', ko: '칠과 채색', sign: { en: 'Paint', ko: '칠' } },
	wood: { en: 'Timber', ko: '나무' },
	stone: { en: 'Stone, Clay and Tile', ko: '돌·흙·기와', sign: { en: 'Stone', ko: '돌' } },
	cloth: { en: 'Silk, Hemp, Leather and Feather', ko: '비단·삼베·가죽·깃털', sign: { en: 'Cloth', ko: '천' } },
	body: { en: 'Skin and Hair', ko: '살갗과 머리카락', sign: { en: 'Body', ko: '몸' } },
	nature: { en: 'Flowers and Water', ko: '꽃과 물', sign: { en: 'Nature', ko: '자연' } },
	other: { en: 'Other', ko: '기타' }
};

const pct = (v: number | undefined) => `${Math.round((v ?? 0) * 100)}%`;

function exhibit(e: Entry, i: number): ExhibitSpec {
	const models = e.models ?? [];
	const names = [...new Set(models.map((m) => m.glb.split('/').pop()!.replace(/\.glb$/, '')))];
	const shown = names.slice(0, 12).join(', ') + (names.length > 12 ? `, and ${names.length - 12} more` : '');
	return {
		id: e.id,
		nation: 'samhan',
		category: FAMILY[e.family] ? e.family : 'other',
		mount: 'vessel',
		rank: e.baked ? -models.length : 1000 + i,
		unique: e.baked,
		en: e.en,
		ko: e.ko,
		status: 'placed',
		date: e.baked ? 'Baked in Blender' : 'Made in code',
		size: 'A ball 30 cm across',
		where: e.baked
			? `Baked in Blender (scripts/blender/), as the material “${models[0]?.material ?? e.key}”. Used by ${names.length === 1 ? 'one model' : `${names.length} models`}: ${shown}.`
			: `Made in code: ${e.file ?? 'the relic makers'}, the shared material “${e.key}” (THREE.${e.type ?? 'MeshStandardMaterial'}), used by the hand-built relics, crowns and swords.`,
		note: e.baked
			? `Its colour map and${e.normal ? ' normal map' : ' no normal map'} on a ball, cut down from the bake. Metalness ${pct(e.metal)}, roughness ${pct(e.rough)}.`
			: e.note || `A ${e.family === 'other' ? '' : FAMILY[e.family].en.toLowerCase() + ' '}material built live in the page.`,
		make: e.baked ? () => bakedBall(e) : (mats: RelicMats) => onBall((mats as unknown as Record<string, THREE.Material>)[e.key] ?? new THREE.MeshStandardMaterial({ color: '#888' }))
	};
}

const EXHIBITS: ExhibitSpec[] = ENTRIES.map(exhibit);
const FAMILIES = Object.keys(FAMILY);

const MATERIALS: HallSpec = {
	id: 'materials',
	exhibits: EXHIBITS,
	sign: { en: 'Materials', ko: '재질' },
	categories: Object.fromEntries(Object.entries(FAMILY).filter(([k]) => ENTRIES.some((e) => (FAMILY[e.family] ? e.family : 'other') === k))),
	nationRows: [['samhan']],
	kindRows: [
		{ en: 'Baked in Blender', ko: '블렌더에서 구운 것', unique: true, categories: FAMILIES },
		{ en: 'Made in code', ko: '코드로 만든 것', unique: false, categories: FAMILIES }
	],
	marks: { unique: { en: 'Baked in Blender', ko: '블렌더', seal: '烘' }, common: { en: 'Made in code', ko: '코드' } },
	sorts: ['category', 'kind'],
	start: { sort: 'category' }
};

export function buildMaterials(opts: BuildOptions): SiteBuild {
	return buildHall(MATERIALS, opts);
}

/** The hall's pieces by name, for the stage's search: no model is made. */
export const exhibitNames = (): { id: string; en: string; ko: string }[] => EXHIBITS.map(({ id, en, ko }) => ({ id, en, ko }));
