/**
 * The pieces the home desk borrows from the 3D halls: figures from the hall of dress (in their
 * signature poses, small as action figures) and relics and swords from the relic hall. They are
 * the same makers the halls use, so a sword on the wall is the sword on the stand. Loaded after
 * the desk is up, since the bodies and the halls are a large download.
 */
import * as THREE from 'three';

/** A built piece, scaled so its tallest (or longest) side is `size`, standing on y = 0, centred in x and z. */
export type Piece = { id: string; group: THREE.Group };

function fit(group: THREE.Group, size: number, by: 'height' | 'length' | 'max', lay = false, face = false): THREE.Group {
	if (lay) {
		/* Turn the piece so its longest side runs along x, as a sword lies on a rack. */
		const d = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
		const turn = new THREE.Group();
		turn.add(group);
		if (d.y >= d.x && d.y >= d.z) turn.rotation.z = -Math.PI / 2;
		else if (d.z >= d.x) turn.rotation.y = Math.PI / 2;
		turn.updateMatrixWorld(true);
		group = turn;
	}
	if (face) {
		/* Stand a flat piece (a mirror, a plaque) up on its edge, its face toward us. */
		const d = new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());
		const turn = new THREE.Group();
		turn.add(group);
		if (d.y <= d.x && d.y <= d.z) turn.rotation.x = -Math.PI / 2;
		else if (d.x <= d.z) turn.rotation.y = Math.PI / 2;
		turn.updateMatrixWorld(true);
		group = turn;
	}
	const box = new THREE.Box3().setFromObject(group);
	const dim = box.getSize(new THREE.Vector3());
	const along = by === 'height' ? dim.y : by === 'length' ? Math.max(dim.x, dim.z) : Math.max(dim.x, dim.y, dim.z);
	const k = along > 0 ? size / along : 1;
	group.scale.multiplyScalar(k);
	group.updateMatrixWorld(true);
	const fitted = new THREE.Box3().setFromObject(group);
	const centre = fitted.getCenter(new THREE.Vector3());
	group.position.x -= centre.x;
	group.position.z -= centre.z;
	/* A laid sword keeps its own axis at y = 0, so it rests on its cradles whatever hangs from it. */
	if (!lay) group.position.y -= fitted.min.y;
	const holder = new THREE.Group();
	holder.add(group);
	holder.traverse((o) => {
		if ((o as THREE.Mesh).isMesh) {
			o.castShadow = true;
			o.receiveShadow = true;
		}
	});
	return holder;
}

/** Hall-of-dress figures, posed where they have a signature pose, `height` tall. */
export async function loadFigures(ids: string[], height: number): Promise<Piece[]> {
	const [{ loadBodies }, { castKit }, { castMats }] = await Promise.all([
		import('$lib/stage/build/attireBody'),
		import('$lib/stage/build/attireHall'),
		import('$lib/games/cast/kits')
	]);
	await loadBodies();
	const mats = castMats();
	const out: Piece[] = [];
	for (const id of ids) {
		const found = castKit(id);
		if (!found) continue;
		const make = found.spec.posed ?? found.spec.make;
		out.push({ id, group: fit(make(mats), height, 'height') });
	}
	return out;
}

/** Relic-hall pieces by id, each fitted to its own size and measure. */
export async function loadRelics(want: { id: string; size: number; by: 'height' | 'length' | 'max'; lay?: boolean; face?: boolean }[]): Promise<Piece[]> {
	const [{ relic }, { castMats }] = await Promise.all([import('$lib/stage/build/crownHall'), import('$lib/games/cast/kits')]);
	const mats = castMats();
	const out: Piece[] = [];
	for (const w of want) {
		try {
			const spec = relic(w.id);
			const g = spec.make(mats);
			if (spec.scale) g.scale.multiplyScalar(spec.scale);
			out.push({ id: w.id, group: fit(g, w.size, w.by, w.lay, w.face) });
		} catch (err) {
			console.warn(`home: no relic ${w.id}`, err);
		}
	}
	return out;
}

/**
 * The Seven-Branched Sword is cast satin-bright for the hall's dark cloth; against a paper wall its
 * branches wash out, so the desk's copy is dulled toward old iron. Its materials are its own.
 */
function darken(g: THREE.Group, k: number): THREE.Group {
	g.traverse((o) => {
		const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
		if ((o as THREE.Mesh).isMesh && m?.userData?.owned && m.color) m.color.multiplyScalar(k);
	});
	return g;
}

/**
 * The three swords on their stands, laid along x and `length` long: Yeon Gesomun's own Crow Blade
 * (the East blade of his five, the one he was born to), Yushin's Tiger Sword, and the Seven-Branched
 * Sword. Ids are the relic hall's, so each opens its own case there.
 */
export async function loadSwords(length: number): Promise<Piece[]> {
	const [{ relic }, { crowBlade }, { castMats }] = await Promise.all([
		import('$lib/stage/build/crownHall'),
		import('$lib/stage/build/relicSwords'),
		import('$lib/games/cast/kits')
	]);
	const mats = castMats();
	const makers: [string, () => THREE.Group][] = [
		['gesomun-swords', () => crowBlade(mats, 'east')],
		['saingeom', () => relic('saingeom').make(mats)],
		['chiljido', () => darken(relic('chiljido').make(mats), 0.42)]
	];
	const out: Piece[] = [];
	for (const [id, make] of makers) {
		try {
			out.push({ id, group: fit(make(), length, 'max', true) });
		} catch (err) {
			console.warn(`home: no sword ${id}`, err);
		}
	}
	return out;
}

/** Free a built piece's geometry (materials are the halls' shared ones and stay). */
export function freePiece(p: Piece) {
	p.group.traverse((o) => {
		const m = o as THREE.Mesh;
		if (m.isMesh) m.geometry.dispose();
	});
}
