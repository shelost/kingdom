import * as THREE from 'three';
import { surface } from '$lib/stage/build/kit';
import { figureGeometry } from '$lib/stage/build/people';
import { piece, merge, rod, type Paint } from '$lib/stage/build/rig';

/**
 * The small boat: a west-coast fishing boat, nine metres, flat-bottomed with raked transoms like
 * every hull on the stage, one battened lug sail with patches in it, and a steering oar over the
 * stern. Two fishermen stand to the oars; Chunchu's figure is seated at the steering oar by the game.
 *
 * The hull and the sail are drawn the way `stage/build/boats.ts` draws them. Those builders are
 * private there, so their shapes are copied here (`hull`, `sail`, `width`, `sheer`, `cap`).
 * Boat space: +z is the bow, +y up.
 */

type HullSpec = {
	L: number;
	B: number;
	D: number;
	draft: number;
	sheerBow: number;
	sheerStern: number;
	bowW: number;
	sternW: number;
	bowRake: number;
	sternRake: number;
	bulwark: number;
	paint: Paint;
	deck: string;
	rail: string;
};

const SPEC: HullSpec = {
	L: 9,
	B: 2.6,
	D: 0.95,
	draft: 0.5,
	sheerBow: 0.62,
	sheerStern: 0.42,
	bowW: 0.42,
	sternW: 0.7,
	bowRake: 0.9,
	sternRake: 0.5,
	bulwark: 0.45,
	deck: '#b8925e',
	rail: '#5a3c24',
	paint: (_x, y, _z, out) => {
		if (y < 0.05) out.set('#2e2620');
		else out.set(((y + 10) % 0.3) / 0.3 < 0.16 ? '#6e4c2e' : '#a27a4c');
	}
};

function width(h: HullSpec, u: number): number {
	const st = THREE.MathUtils.smoothstep(u, 0, 0.42);
	const bw = 1 - THREE.MathUtils.smoothstep(u, 0.55, 1);
	return (h.sternW + (1 - h.sternW) * st) * (h.bowW + (1 - h.bowW) * bw);
}

function sheer(h: HullSpec, u: number): number {
	return h.D + h.sheerStern * Math.pow(1 - u, 2.5) + h.sheerBow * Math.pow(u, 2.5);
}

export const deckAt = (u: number): number => sheer(SPEC, u) - SPEC.bulwark;

function cap(pts: THREE.Vector3[]): THREE.BufferGeometry {
	const c = pts.reduce((a, p) => a.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
	const pos: number[] = [c.x, c.y, c.z];
	for (const p of pts) pos.push(p.x, p.y, p.z);
	const idx: number[] = [];
	for (let j = 1; j < pts.length; j++) idx.push(0, j, j + 1);
	idx.push(0, pts.length, 1);
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setIndex(idx);
	g.computeVertexNormals();
	return g;
}

function hull(p: THREE.BufferGeometry[], h: HullSpec): void {
	const N = 14;
	const rows: THREE.Vector3[][] = [];
	const deckRows: THREE.Vector3[][] = [];
	for (let i = 0; i <= N; i++) {
		const u = i / N;
		const z0 = -h.L / 2 + h.L * u;
		const b = (h.B / 2) * width(h, u);
		const bb = b * 0.62;
		const yt = sheer(h, u);
		const yb = -h.draft * (1 - 0.75 * Math.pow(Math.abs(2 * u - 1), 3));
		const rake = Math.pow(Math.abs(2 * u - 1), 4) * (u < 0.5 ? -h.sternRake : h.bowRake);
		const sec: [number, number][] = [
			[b, yt],
			[b * 1.02, yt - (yt - yb) * 0.35],
			[b * 0.92, yt - (yt - yb) * 0.72],
			[bb, yb + (yt - yb) * 0.08],
			[bb * 0.45, yb],
			[-bb * 0.45, yb],
			[-bb, yb + (yt - yb) * 0.08],
			[-b * 0.92, yt - (yt - yb) * 0.72],
			[-b * 1.02, yt - (yt - yb) * 0.35],
			[-b, yt]
		];
		rows.push(sec.map(([x, y]) => new THREE.Vector3(x, y, z0 + rake * ((y - yb) / (yt - yb || 1)))));
		const yd = yt - h.bulwark;
		const kd = (yd - yb) / (yt - yb || 1);
		deckRows.push([new THREE.Vector3(b * 0.97, yd, z0 + rake * kd), new THREE.Vector3(-b * 0.97, yd, z0 + rake * kd)]);
	}
	const zero = (r: THREE.Vector3[][]) => r.map((row) => row.map(() => [0, 0] as [number, number]));
	p.push(piece(surface(rows, zero(rows), new THREE.Vector3(1, 0, 0)), h.paint, { grad: 0.18 }));
	p.push(piece(cap(rows[0]), h.paint, { grad: 0.18 }));
	p.push(piece(cap(rows[N]), h.paint, { grad: 0.18 }));
	p.push(piece(surface(deckRows, zero(deckRows), new THREE.Vector3(0, 1, 0)), h.deck, { grad: 0 }));
	for (const side of [0, 9]) {
		for (let i = 0; i < N; i++) p.push(piece(rod(0.045, rows[i][side].toArray() as [number, number, number], rows[i + 1][side].toArray() as [number, number, number], 5), h.rail, { grad: 0 }));
	}
}

/** The lug sail with its battens, drawn up from its boom at y 0, to be gathered down by scaling. */
function sailParts(height: number, w: number): THREE.BufferGeometry[] {
	const p: THREE.BufferGeometry[] = [];
	const battens = 5;
	const R = battens * 2 + 1;
	const Cn = 5;
	const fore = 0.28;
	const pt = (r: number, c: number): THREE.Vector3 => {
		const t = r / (R - 1);
		const k = c / (Cn - 1);
		const y = t * height + 0.5 * t * t * k;
		const lz = fore * w - k * w;
		const lx = w * 0.09 * Math.sin(Math.PI * k) * (0.4 + 0.6 * Math.sin(Math.PI * t));
		return new THREE.Vector3(lx, y, lz);
	};
	const rows: THREE.Vector3[][] = [];
	for (let r = 0; r < R; r++) {
		const row: THREE.Vector3[] = [];
		for (let c = 0; c < Cn; c++) row.push(pt(r, c));
		rows.push(row);
	}
	// a hemp sail with patches sewn in where it has torn before
	const patch: Paint = (_x, y, z, out) => {
		const cy = Math.floor((y / height) * 6);
		const cz = Math.floor((z + w) / (w / 3));
		const k = (cy * 7 + cz * 13) % 9;
		out.set(k === 2 ? '#cbb48a' : k === 5 ? '#ddcfae' : '#ece2c9');
	};
	p.push(piece(surface(rows, rows.map((row) => row.map(() => [0, 0] as [number, number])), new THREE.Vector3(1, 0, 0)), patch, { grad: 0.1 }));
	for (let r = 0; r < R; r += 2) {
		for (let c = 0; c < Cn - 1; c++) {
			const a = pt(r, c);
			const b = pt(r, c + 1);
			p.push(piece(rod(0.035, [a.x, a.y, a.z], [b.x, b.y, b.z], 4), '#3a2a1e', { grad: 0 }));
		}
	}
	return p;
}

export type BoatModel = {
	root: THREE.Group;
	/** Where the steersman sits, facing the bow. */
	seat: THREE.Object3D;
	/** The point of the steering oar's loom, in boat space: his hands go here. */
	grip: THREE.Vector3;
	/** Set the sail (0..1), the helm (-1..1, right positive) and the wind's heading in boat space. */
	set(sail: number, helm: number, windYaw: number, t: number): void;
	dispose(): void;
};

const MAST_Z = 1.4;
const BOOM_Y = deckAt(0.65) + 0.9;
const SAIL_H = 6.2;
const SAIL_W = 4.2;

export function makeBoat(): BoatModel {
	const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, side: THREE.DoubleSide });
	const root = new THREE.Group();
	root.name = 'small-boat';

	// the hull, the mast and two fishermen at the oars
	const parts: THREE.BufferGeometry[] = [];
	hull(parts, SPEC);
	parts.push(piece(rod(0.075, [0, deckAt(0.65) - 0.1, MAST_Z], [0, BOOM_Y + SAIL_H + 0.9, MAST_Z], 6), '#5a3b26', { grad: 0.15 }));
	for (const [x, z, yaw, cloth] of [
		[0.62, -0.4, -1.2, '#e9e2d0'],
		[-0.6, 2.4, 1.3, '#ddd3bd']
	] as [number, number, number, string][]) {
		const g = figureGeometry('man', 'silla', { still: true, cloth });
		g.rotateY(yaw);
		g.translate(x, deckAt((z + SPEC.L / 2) / SPEC.L), z);
		parts.push(g);
		// his oar, out over the rail
		const s = x > 0 ? 1 : -1;
		parts.push(piece(rod(0.035, [s * 1.0, deckAt(0.5) + 0.85, z + 0.2], [s * 3.6, -0.15, z - 0.9], 4), '#7a5236', { grad: 0 }));
	}
	const hullGeo = merge(parts);
	const hullMesh = new THREE.Mesh(hullGeo, mat);
	hullMesh.castShadow = true;
	hullMesh.receiveShadow = true;
	root.add(hullMesh);

	// the sail, on a yard that swings to the wind and gathers down to the boom
	const swing = new THREE.Group();
	swing.position.set(0, BOOM_Y, MAST_Z);
	root.add(swing);
	const sailGeo = merge(sailParts(SAIL_H, SAIL_W));
	const sail = new THREE.Mesh(sailGeo, mat);
	sail.castShadow = true;
	swing.add(sail);

	// the steering oar over the stern quarter: it swings about its pin with the helm
	const oarPivot = new THREE.Group();
	const sternY = sheer(SPEC, 0) - 0.05;
	oarPivot.position.set(0.35, sternY, -SPEC.L / 2 - 0.1);
	root.add(oarPivot);
	const oarGeo = merge([piece(rod(0.06, [0, 0.9, 1.3], [0, -1.6, -2.4], 5), '#6b4a2c', { grad: 0.1 }), piece(new THREE.BoxGeometry(0.08, 0.9, 0.5).translate(0, -1.45, -2.25), '#6b4a2c', { grad: 0.1 })]);
	const oar = new THREE.Mesh(oarGeo, mat);
	oar.castShadow = true;
	oarPivot.add(oar);
	const grip = new THREE.Vector3(0.35, sternY + 0.9, -SPEC.L / 2 + 1.2);

	// a blue pennant at the masthead: it streams the way the wind blows
	const pen = new THREE.Group();
	pen.position.set(0, BOOM_Y + SAIL_H + 0.85, MAST_Z);
	root.add(pen);
	const penGeo = new THREE.PlaneGeometry(1.8, 0.32, 8, 1);
	penGeo.translate(0.9, 0, 0);
	penGeo.rotateY(-Math.PI / 2);
	const penMat = new THREE.MeshStandardMaterial({ color: '#2a5fb8', roughness: 0.7, side: THREE.DoubleSide });
	const pennant = new THREE.Mesh(penGeo, penMat);
	pen.add(pennant);
	const penBase = (penGeo.attributes.position.array as Float32Array).slice();

	const seat = new THREE.Group();
	seat.position.set(0, deckAt(0.12), -SPEC.L / 2 + 1.15);
	root.add(seat);

	return {
		root,
		seat,
		grip,
		set(amount, helm, windYaw, t) {
			const k = 0.07 + 0.93 * amount;
			// the yard swings the sail across to catch the wind, and it bellies out to leeward
			const across = Math.sin(windYaw);
			sail.scale.set(across >= 0 ? 1 : -1, k, 1);
			swing.rotation.y = THREE.MathUtils.clamp(-across * 0.9, -1.1, 1.1) * (0.4 + 0.6 * amount);
			oarPivot.rotation.y = helm * 0.45;
			pen.rotation.y = windYaw;
			const arr = penGeo.attributes.position.array as Float32Array;
			for (let i = 0; i < arr.length; i += 3) {
				const along = penBase[i + 2];
				arr[i] = penBase[i] + Math.sin(t * 9 - along * 3.2) * 0.12 * along;
			}
			penGeo.attributes.position.needsUpdate = true;
		},
		dispose() {
			hullGeo.dispose();
			sailGeo.dispose();
			oarGeo.dispose();
			penGeo.dispose();
			penMat.dispose();
			mat.dispose();
			root.removeFromParent();
		}
	};
}
