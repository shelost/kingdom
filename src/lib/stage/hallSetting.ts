import * as THREE from 'three';
import { loadGlb } from './glbSwap';

/**
 * A museum hall dressed as a Three Kingdoms royal hall from inside, out of the halls builder's kit
 * (scripts/blender/hall-setting.py → static/models/halls/hall-<style>.glb). The kit is one 4 m bay of each
 * part, made for the room toward +Z from a wall whose inner face is at z 0, the bay running along +X from
 * the post at x 0, at a nominal wall height of 8.4 m; the floor (4.32 m patches) and the ceiling (4 m
 * coffers) tile the room. Here the parts are laid round whatever floor the current sort needs: bays
 * stretched to fit each wall, the tall parts stretched to the wall height, all instanced.
 */

const BAY = 4;
const FP = 4.32;

type Foot = { x0: number; x1: number; z0: number; z1: number };
type Part = { geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; local: THREE.Matrix4 };

/** The kit's meshes by module, each relative to its module's anchor. */
function modules(scene: THREE.Object3D): Map<string, Part[]> {
	const out = new Map<string, Part[]>();
	scene.updateMatrixWorld(true);
	for (const mod of scene.children) {
		const inv = new THREE.Matrix4().makeTranslation(-mod.position.x, -mod.position.y, -mod.position.z);
		const parts: Part[] = [];
		mod.traverse((o) => {
			const m = o as THREE.Mesh;
			if (m.isMesh) parts.push({ geometry: m.geometry, material: m.material, local: inv.clone().multiply(m.matrixWorld) });
		});
		out.set(mod.name, parts);
	}
	return out;
}

/** Every module's placings, gathered so each part draws as one instanced mesh. */
class Lay {
	private at = new Map<string, THREE.Matrix4[]>();
	put(mod: string, m: THREE.Matrix4): void {
		let list = this.at.get(mod);
		if (!list) this.at.set(mod, (list = []));
		list.push(m);
	}
	build(kit: Map<string, Part[]>): THREE.Group {
		const g = new THREE.Group();
		g.name = 'hall-setting';
		const tmp = new THREE.Matrix4();
		for (const [mod, list] of this.at) {
			for (const part of kit.get(mod) ?? []) {
				const inst = new THREE.InstancedMesh(part.geometry, part.material, list.length);
				list.forEach((m, i) => inst.setMatrixAt(i, tmp.multiplyMatrices(m, part.local)));
				inst.receiveShadow = true;
				inst.castShadow = mod === 'post' || mod === 'bracket' || mod === 'curtain';
				inst.computeBoundingSphere();
				inst.raycast = () => {};
				g.add(inst);
			}
		}
		return g;
	}
}

const Y = new THREE.Vector3(0, 1, 0);

/** Lay the kit round the floor `f` with walls `wallH` high; the front (z1) gets sills and curtains, not walls. */
export function laySetting(scene: THREE.Object3D, f: Foot, wallH: number): THREE.Group {
	const kit = modules(scene);
	const lay = new Lay();
	const q = new THREE.Quaternion();
	const place = (x: number, z: number, yaw: number, sx: number, y = 0, sy = 1) =>
		new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Y, yaw).clone(), new THREE.Vector3(sx, sy, 1));
	const postSy = (wallH - 1.3) / 7.1;
	const wallSy = (wallH - 1.65 - 1.2) / 5.55;

	// one wall: from (x, z) along the turned +X for `len` metres, the room on its turned +Z
	const wall = (x: number, z: number, yaw: number, len: number, front = false) => {
		const n = Math.max(1, Math.round(len / BAY));
		const bw = len / n;
		const dx = Math.cos(yaw);
		const dz = -Math.sin(yaw);
		for (let i = 0; i <= n; i++) {
			const px = x + dx * bw * i;
			const pz = z + dz * bw * i;
			lay.put('post-base', place(px, pz, yaw, 1));
			lay.put('post', place(px, pz, yaw, 1, 0.1, postSy));
			lay.put('bracket', place(px, pz, yaw, 1, wallH - 1.2));
			if (i === n) break;
			const sx = bw / BAY;
			if (front) {
				lay.put('front-sill', place(px, pz, yaw, sx));
				lay.put('curtain', place(px, pz, yaw, sx, 0, postSy));
			} else {
				lay.put('wall-low', place(px, pz, yaw, sx));
				lay.put('wall', place(px, pz, yaw, sx, 1.2, wallSy));
			}
			lay.put('frieze', place(px, pz, yaw, sx, wallH));
			lay.put('swag', place(px, pz, yaw, sx, wallH));
		}
	};
	const W = f.x1 - f.x0;
	const D = f.z1 - f.z0;
	wall(f.x0, f.z0, 0, W);
	wall(f.x0, f.z1, Math.PI / 2, D);
	wall(f.x1, f.z0, -Math.PI / 2, D);
	wall(f.x1, f.z1, Math.PI, W, true);

	// floor and ceiling, tiled to the room's edges
	const tile = (mod: string, size: number, y: number) => {
		const nx = Math.max(1, Math.ceil(W / size));
		const nz = Math.max(1, Math.ceil(D / size));
		const sx = W / (nx * size);
		const sz = D / (nz * size);
		for (let i = 0; i < nx; i++)
			for (let j = 0; j < nz; j++) lay.put(mod, new THREE.Matrix4().compose(new THREE.Vector3(f.x0 + i * size * sx, y, f.z0 + j * size * sz), new THREE.Quaternion(), new THREE.Vector3(sx, 1, sz)));
	};
	tile('floor', FP, 0.07);
	tile('ceiling', BAY, wallH);
	return lay.build(kit);
}

/**
 * Put the setting at `path` into `shell` for the floor `f` once the kit has loaded, and hide the code room
 * (`code`) it stands for. `still()` says whether the shell is still this one when the kit arrives.
 */
export function settingInto(shell: THREE.Object3D, path: string, f: Foot, wallH: number, code: THREE.Object3D[], still: () => boolean): void {
	void loadGlb(path).then((scene) => {
		if (!scene || !still()) return;
		shell.add(laySetting(scene, f, wallH));
		for (const o of code) o.visible = false;
	});
}

