/**
 * The pieces the home desk borrows from the 3D halls: figures from the hall of dress (in their
 * signature poses, small as action figures) and relics and swords from the relic hall. They are
 * the same makers the halls use, so a sword on the wall is the sword on the stand. Loaded after
 * the desk is up, since the bodies and the halls are a large download.
 */
import * as THREE from 'three';

/** A built piece standing on y = 0, centred in x and z: at its true size, or scaled so its tallest (or longest) side is `size`. */
export type Piece = { id: string; group: THREE.Group };

function fit(group: THREE.Group, size: number | undefined, by: 'height' | 'length' | 'max', lay = false, face = false, receive = true): THREE.Group {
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
	const k = size && along > 0 ? size / along : 1;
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
			/* Gold sheet a fraction of a millimetre thick shades itself black: small pieces only cast. */
			o.receiveShadow = receive;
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
	// the children's bodies are fetched only if one of these figures is a child
	await loadBodies(undefined, ids.some((id) => castKit(id)?.kit.build === 'child'));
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

/** Relic-hall pieces by id, at the hall's true size unless one is given a `size` to be fitted to. */
export async function loadRelics(want: { id: string; size?: number; by: 'height' | 'length' | 'max'; lay?: boolean; face?: boolean }[]): Promise<Piece[]> {
	const [{ relic }, { castMats }] = await Promise.all([import('$lib/stage/build/crownHall'), import('$lib/games/cast/kits')]);
	const mats = castMats();
	const out: Piece[] = [];
	for (const w of want) {
		try {
			const spec = relic(w.id);
			const g = deskGold(spec.make(mats));
			if (spec.mount === 'crown') g.add(headForm(g, spec.seat ?? 0));
			if (spec.scale) g.scale.multiplyScalar(spec.scale);
			out.push({ id: w.id, group: fit(g, w.size, w.by, w.lay, w.face, false) });
		} catch (err) {
			console.warn(`home: no relic ${w.id}`, err);
		}
	}
	return out;
}

/**
 * Sheet gold as a lamp on a desk shows it. In the hall a pure metal has a bright studio room to
 * reflect; in a shelf case it has only a dim study, and reads black. So the desk's copy keeps a
 * little of its own colour under the lamp. The hall's materials are shared, so these are clones.
 */
const DESK_GOLD = new Map<THREE.Material, THREE.Material>();
function deskGold(g: THREE.Group): THREE.Group {
	g.traverse((o) => {
		const mesh = o as THREE.Mesh;
		const m = mesh.material as THREE.MeshPhysicalMaterial | undefined;
		if (!mesh.isMesh || !m || Array.isArray(m) || !m.userData?.owned || !(m.metalness >= 0.95)) return;
		let mine = DESK_GOLD.get(m) as THREE.MeshPhysicalMaterial | undefined;
		if (!mine) {
			mine = m.clone();
			mine.userData = { ...m.userData };
			mine.metalness = 0.62;
			mine.envMapIntensity = 2.2;
			DESK_GOLD.set(m, mine);
		}
		mesh.material = mine;
	});
	return g;
}

/**
 * A dark silk head form under a crown, as in the hall: the band rests on its shoulder, `seat`
 * above the crown's own origin, and the pendants hang clear down to the shelf.
 */
function headForm(crown: THREE.Group, seat: number): THREE.Group {
	const foot = new THREE.Box3().setFromObject(crown).min.y;
	const top = -seat;
	const h = Math.max(0.04, top - foot);
	const silk = new THREE.MeshStandardMaterial({ color: '#2b2433', roughness: 0.86 });
	const form = new THREE.Group();
	const col = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.096, h, 40), silk);
	col.position.y = top - h / 2;
	const dome = new THREE.Mesh(new THREE.SphereGeometry(0.082, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), silk);
	dome.scale.y = 0.42;
	dome.position.y = top;
	form.add(col, dome);
	return form;
}

/**
 * The Seven-Branched Sword's own iron, as it is: dark and dull, so the gold of its inscription
 * shows. The hall lights it bright to read the plate; on a wall it would read as white.
 */
function rust(g: THREE.Group): THREE.Group {
	g.traverse((o) => {
		const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
		if (!(o as THREE.Mesh).isMesh || !m?.userData?.owned || !m.color) return;
		m.color.set('#4a423b');
		m.metalness = 0.4;
		m.roughness = 0.62;
	});
	return g;
}

/** Centre an upright sword on its blade, not on the ribbons that stream to one side of the hilt. */
function onBlade(holder: THREE.Group): THREE.Group {
	holder.updateMatrixWorld(true);
	const top = new THREE.Box3().setFromObject(holder).max.y;
	const blade = new THREE.Box3();
	holder.traverse((o) => {
		if (!(o as THREE.Mesh).isMesh) return;
		/* The blade is what reaches the point. */
		const b = new THREE.Box3().setFromObject(o);
		if (b.max.y > top * 0.92) blade.union(b);
	});
	if (blade.isEmpty()) return holder;
	const c = blade.getCenter(new THREE.Vector3());
	const inner = holder.children[0];
	inner.position.x -= c.x;
	inner.position.z -= c.z;
	return holder;
}

/**
 * The three swords for the wall rack, standing point up at their true lengths (the desk is built
 * life size): Yeon Gesomun's own Crow Blade (the East blade of his five, the one he was born to),
 * Yushin's Treasure Sword, and the Seven-Branched Sword (74.9 cm). Ids are the relic hall's.
 */
export async function loadSwords(): Promise<Piece[]> {
	const [{ relic }, { crowBlade }, { castMats }] = await Promise.all([
		import('$lib/stage/build/crownHall'),
		import('$lib/stage/build/relicSwords'),
		import('$lib/games/cast/kits')
	]);
	const mats = castMats();
	const makers: [string, number, () => THREE.Group][] = [
		['gesomun-swords', 0.86, () => crowBlade(mats, 'east')],
		['saingeom', 0.86, () => relic('saingeom').make(mats)],
		['chiljido', 0.75, () => rust(relic('chiljido').make(mats))]
	];
	const out: Piece[] = [];
	for (const [id, length, make] of makers) {
		try {
			out.push({ id, group: onBlade(fit(make(), length, 'height', false, false, false)) });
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
