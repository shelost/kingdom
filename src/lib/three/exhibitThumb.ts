/**
 * Hall pieces as wiki thumbnails. One WebGL renderer for the whole page draws a piece from the
 * relic hall or a bust from the hall of bodies (the real model, built by the same `make` the hall
 * uses) and copies the frame into
 * each card's own 2D canvas. A grid of thirty cards holds one GL context, not thirty: browsers
 * keep only about sixteen (see `renderer.ts`).
 *
 * Loaded by dynamic import from `ModelThumb.svelte`, so three.js and the hall's builders never
 * ship with the wiki bundle until a card that has a model scrolls into view.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { relic } from '$lib/stage/build/crownHall';
import { vehicle } from '$lib/stage/build/vehicleHall';
import { BUST_COLLAR, HAIR_BEHIND, bodyPiece } from '$lib/stage/build/bodyHall';
import { loadBodies } from '$lib/stage/build/attireBody';
import { crownMaterials } from '$lib/stage/build/crownModels';
import { relicMaterials, type RelicMats } from '$lib/stage/build/relicModels';
import { surfaceKit } from '$lib/stage/build/relicSurface';
import { TOMBS } from '$lib/tombs';
import { RAISE, buildTomb, footprint } from '$lib/stage/build/tombModels';
import { loadSite, siteOf } from '$lib/stage/build/tombSites';
import { loadsDuring } from '$lib/stage/glbSwap';

let renderer: THREE.WebGLRenderer | null = null;
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let mats: RelicMats;
const pieces = new Map<string, { group: THREE.Group; radius: number; half: number; turn: number; tilt?: number }>();

/** A notable tomb (`tomb:<id>`) from the map, built by the same code: a low thing, so it is seen from above. */
function tombPiece(id: string): THREE.Group | null {
	const t = TOMBS.find((x) => `tomb:${x.id}` === id);
	if (!t) return null;
	// the Blender-baked site, when it has loaded: the whole ground, kerbs, stele, hall and trees
	const site = siteOf(t.id);
	if (site) {
		// Muryeong's mound is cut open along its length: turn the cut face toward the reader
		if (t.id === 'muryeongneung') site.rotation.y = -Math.PI / 2;
		return site;
	}
	const fp = footprint(t.shape);
	const mesh = new THREE.Mesh(buildTomb(t), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
	mesh.scale.set(1 / fp, RAISE / fp, 1 / fp);
	const g = new THREE.Group();
	g.add(mesh);
	return g;
}

function setup(): boolean {
	if (renderer) return true;
	try {
		renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
	} catch {
		return false;
	}
	renderer.setPixelRatio(1);
	renderer.outputColorSpace = THREE.SRGBColorSpace;
	renderer.toneMapping = THREE.ACESFilmicToneMapping;
	renderer.toneMappingExposure = 1.05;
	scene = new THREE.Scene();
	const pmrem = new THREE.PMREMGenerator(renderer);
	scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
	scene.environmentIntensity = 0.9;
	pmrem.dispose();
	const key = new THREE.DirectionalLight('#fff4e0', 2.2);
	key.position.set(2, 3, 4);
	const rim = new THREE.DirectionalLight('#cfe0ff', 1.2);
	rim.position.set(-3, 1.5, -2);
	scene.add(key, rim, new THREE.AmbientLight('#ffffff', 0.35));
	camera = new THREE.PerspectiveCamera(28, 1, 0.01, 100);
	const kit = surfaceKit();
	mats = relicMaterials(crownMaterials(kit), kit);
	return true;
}

/** The piece, centred on the origin and stood upright, with its bounding radius. */
/** A relic hall piece, or one of the vehicles hall's (Haemosu's chariot moved there). */
function relicOrVehicle(id: string) {
	try {
		return relic(id);
	} catch {
		return vehicle(id);
	}
}

function piece(id: string): { group: THREE.Group; radius: number; half: number; turn: number; tilt?: number } | null {
	const have = pieces.get(id);
	if (have) return have;
	let built: THREE.Group;
	const body = bodyPiece(id);
	const tomb = id.startsWith('tomb:') ? tombPiece(id) : null;
	if (tomb) built = tomb;
	else
		try {
			const ex = body ?? relicOrVehicle(id);
			built = ex.make(mats);
			built.scale.setScalar(ex.height ? 1 : (ex.scale ?? 1));
		} catch {
			return null;
		}
	const holder = new THREE.Group();
	holder.add(built);
	// a knot on the nape or a braid is turned toward the reader: three-quarters from behind
	if (HAIR_BEHIND.has(id)) {
		built.rotation.y = 2.25;
		built.updateMatrixWorld(true);
	}
	const box = new THREE.Box3().setFromObject(built);
	// a bust is there for its head: the card frames it from the collar up and lets the shoulders run off the sides
	const head = !!body && id.startsWith('hair-');
	if (head) {
		box.min.y = BUST_COLLAR;
		box.min.x = box.min.z = -0.24;
		box.max.x = box.max.z = 0.24;
	}
	const centre = box.getCenter(new THREE.Vector3());
	built.position.sub(centre);
	const size = box.getSize(new THREE.Vector3());
	// half its height, and the radius it sweeps as it turns about the vertical
	const half = size.y / 2 || 0.5;
	const turn = (head ? size.x : Math.hypot(size.x, size.z)) / 2 || 0.5;
	const radius = Math.max(half, turn);
	const out = { group: holder, radius, half, turn, tilt: tomb ? (id === 'tomb:muryeongneung' ? 0.3 : 0.62) : 0 };
	pieces.set(id, out);
	return out;
}

/**
 * Bring in what piece `id` needs before it can be drawn: a bust of the hall of bodies needs the bodies' files;
 * a Blender prop (`relicProps.ts`) needs its glb, or the card is drawn once with the empty stand-in box.
 */
export async function ready(id: string): Promise<void> {
	if (bodyPiece(id)) await loadBodies();
	else if (id.startsWith('tomb:')) await loadSite(id.slice(5));
	else if (setup()) await Promise.all(loadsDuring(() => piece(id)));
}

/** Whether a hall has a piece by this id. */
export function hasPiece(id: string): boolean {
	if (bodyPiece(id)) return true;
	if (id.startsWith('tomb:')) return TOMBS.some((t) => `tomb:${t.id}` === id);
	try {
		relicOrVehicle(id);
		return true;
	} catch {
		return false;
	}
}

/**
 * Draw piece `id` into `target`, turned `turn` radians about the vertical and lifted by `lift`
 * (a fraction of its size), seen from `tilt` radians above (below, when negative) the level.
 * Returns false when WebGL or the piece is not there.
 */
export function drawPiece(id: string, target: HTMLCanvasElement, turn: number, lift = 0, tilt = 0): boolean {
	if (!setup() || !renderer) return false;
	const p = piece(id);
	if (!p) return false;
	tilt += p.tilt ?? 0;
	const w = target.width;
	const h = target.height;
	if (!w || !h) return false;
	if (renderer.domElement.width !== w || renderer.domElement.height !== h) renderer.setSize(w, h, false);
	camera.aspect = w / h;
	// frame the whole turning piece: its height fits the card's height and its sweep the width,
	// so a tall sword fills a tall card instead of shrinking to its own length on every side
	const fov = THREE.MathUtils.degToRad(camera.fov);
	const fit = Math.max(p.half * 1.08, p.turn / camera.aspect);
	const dist = fit / Math.tan(fov / 2) + p.turn;
	// the camera orbits on the piece's centre: up and down by the tilt, never sideways off it
	camera.position.set(0, p.half * 0.12 * Math.cos(tilt) + Math.sin(tilt) * dist, Math.cos(tilt) * dist);
	camera.lookAt(0, 0, 0);
	camera.near = dist / 50;
	camera.far = dist * 4;
	camera.updateProjectionMatrix();
	p.group.rotation.y = turn;
	p.group.position.y = lift * p.half;
	scene.add(p.group);
	renderer.render(scene, camera);
	scene.remove(p.group);
	const ctx = target.getContext('2d');
	if (!ctx) return false;
	ctx.clearRect(0, 0, w, h);
	ctx.drawImage(renderer.domElement, 0, 0);
	return true;
}
