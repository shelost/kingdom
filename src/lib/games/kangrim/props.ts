import * as THREE from 'three';
import { painted, speckle } from '../world/kit';
import type { FenceKind, HomeKind, Look, PostKind, TreeKind } from './lands';

/**
 * What stands about in each land of the road, as plain shapes: trees, houses, the post at a roadside
 * and the fence along it. `scene.ts` places them; this file only makes them. Every part is a geometry
 * and a material, so the scene can draw a hundred of one kind as one mesh.
 *
 * The forms follow `lands.ts` and its dating to about 300 BC: pit houses under low thatch in the
 * Three Hans, rammed-earth halls in Yan, felt tents on the steppe, stone towers on the plateau,
 * thatched huts on the Ganga, flat-roofed mud brick in Persia, a Doric temple by the Greek sea.
 */

export type Part = { geo: THREE.BufferGeometry; mat: THREE.Material };

const std = (color: string, rough = 0.9, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...more });

/** Join plain geometries into one, positions and normals only. */
export function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
	const pos: number[] = [];
	const nor: number[] = [];
	for (const p of parts) {
		const g = p.index ? p.toNonIndexed() : p;
		if (!g.getAttribute('normal')) g.computeVertexNormals();
		pos.push(...(g.getAttribute('position').array as Float32Array));
		nor.push(...(g.getAttribute('normal').array as Float32Array));
		if (g !== p) g.dispose();
		p.dispose();
	}
	const out = new THREE.BufferGeometry();
	out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
	return out;
}

const clump = (x: number, y: number, z: number, r: number, sy = 0.4) => new THREE.IcosahedronGeometry(r, 1).scale(1, sy, 0.85).translate(x, y, z);
const bent = (pts: [number, number, number][], r: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z))), 8, r, 6);

/* ------------------------------------------------------------------ trees */

export function treeParts(kind: TreeKind, look: Look): Part[] {
	const bark = std(look.trunk, 0.9);
	const leaf = std(look.leaf, 0.95, { flatShading: true, emissive: new THREE.Color(look.leaf).multiplyScalar(0.35), emissiveIntensity: 0.6 });
	switch (kind) {
		case 'pine': {
			const canopy = join([clump(0.45, 4.5, 0.1, 1.55), clump(-0.75, 3.6, 0, 1.1), clump(1.0, 3.35, -0.2, 0.95)]);
			return [{ geo: bent([[0, -0.4, 0], [0.22, 1.5, 0.05], [-0.12, 3, 0], [0.28, 4.3, 0.08]], 0.14), mat: bark }, { geo: canopy, mat: leaf }];
		}
		case 'broad':
			return [{ geo: bent([[0, -0.4, 0], [0.1, 1.6, 0], [0, 2.8, 0]], 0.18), mat: bark }, { geo: join([clump(0, 3.6, 0, 1.9, 0.75), clump(1.1, 3.1, 0.3, 1.1, 0.7), clump(-1.1, 3.2, -0.2, 1.2, 0.7)]), mat: leaf }];
		case 'poplar':
			return [{ geo: new THREE.CylinderGeometry(0.09, 0.14, 2.4, 6).translate(0, 0.8, 0), mat: bark }, { geo: new THREE.IcosahedronGeometry(1, 1).scale(0.75, 3.1, 0.75).translate(0, 4.4, 0), mat: leaf }];
		case 'palm': {
			// a bare ringed stem leaning, and a crown of long fronds
			const fronds: THREE.BufferGeometry[] = [];
			for (let i = 0; i < 7; i++) {
				const a = (i / 7) * Math.PI * 2;
				const f = new THREE.BoxGeometry(2.3, 0.05, 0.42).translate(1.1, 0, 0).rotateZ(-0.45).rotateY(a).translate(0.5, 5.6, 0);
				fronds.push(f);
			}
			return [{ geo: bent([[0, -0.3, 0], [0.12, 2.2, 0], [0.4, 4.2, 0], [0.5, 5.6, 0]], 0.13), mat: bark }, { geo: join(fronds), mat: leaf }];
		}
		case 'banyan': {
			// a broad low crown on a thick trunk, with roots let down from the boughs
			const roots: THREE.BufferGeometry[] = [];
			for (let i = 0; i < 6; i++) roots.push(new THREE.CylinderGeometry(0.04, 0.05, 3.2, 4).translate(-2.4 + i * 0.95, 1.5, (i % 2) * 0.8 - 0.4));
			return [
				{ geo: join([new THREE.CylinderGeometry(0.35, 0.5, 3.4, 8).translate(0, 1.5, 0), ...roots]), mat: bark },
				{ geo: join([clump(0, 3.8, 0, 3.2, 0.42), clump(2.2, 3.4, 0.6, 1.6, 0.5), clump(-2.3, 3.5, -0.4, 1.7, 0.5)]), mat: leaf }
			];
		}
		case 'olive':
			return [{ geo: bent([[0, -0.3, 0], [0.3, 0.8, 0.1], [-0.1, 1.6, 0]], 0.17), mat: bark }, { geo: join([clump(0, 2.3, 0, 1.3, 0.6), clump(0.8, 2.0, 0.2, 0.8, 0.6), clump(-0.8, 2.1, -0.1, 0.85, 0.6)]), mat: leaf }];
		case 'dead':
			return [{ geo: join([bent([[0, -0.4, 0], [0.2, 1.8, 0], [-0.3, 3.4, 0]], 0.13), bent([[0.15, 1.6, 0], [1.1, 2.6, 0.2], [1.6, 3.4, 0.1]], 0.06), bent([[-0.1, 2.6, 0], [-1.0, 3.3, -0.2], [-1.3, 4.1, 0]], 0.05)]), mat: bark }];
		case 'blossom':
			return [{ geo: bent([[0, -0.4, 0], [0.3, 1.4, 0], [0, 2.4, 0]], 0.15), mat: bark }, { geo: join([clump(0, 3.0, 0, 1.6, 0.7), clump(1.0, 2.6, 0.3, 1.0, 0.7), clump(-1.0, 2.7, -0.2, 1.05, 0.7)]), mat: leaf }];
		default:
			return [];
	}
}

/* ------------------------------------------------------------------ houses */

const straw = () =>
	new THREE.MeshStandardMaterial({
		roughness: 1,
		side: THREE.DoubleSide,
		map: painted(128, (g, s) => {
			g.fillStyle = '#c9a85c';
			g.fillRect(0, 0, s, s);
			speckle(g, s, 500, '#e6cb86', '#93763a', 2, 21);
			g.strokeStyle = 'rgba(110,84,36,0.5)';
			g.lineWidth = 2;
			for (let i = 1; i < 6; i++) {
				g.beginPath();
				g.moveTo(0, (i * s) / 6);
				g.lineTo(s, (i * s) / 6);
				g.stroke();
			}
		})
	});
const walled = (base: string, light: string, dark: string, door: string) =>
	new THREE.MeshStandardMaterial({
		roughness: 0.95,
		map: painted(128, (g, s) => {
			g.fillStyle = base;
			g.fillRect(0, 0, s, s);
			speckle(g, s, 500, light, dark, 2, 9);
			g.fillStyle = door;
			g.fillRect(s * 0.42, s * 0.4, s * 0.16, s * 0.6);
		})
	});

/** One house of a land, standing on its own floor at y 0, about six metres long. */
export function homeParts(kind: HomeKind): Part[] {
	switch (kind) {
		case 'pit':
			// a Mumun pit house: the floor dug down, a low wall of earth, a long roof of thatch nearly to the ground
			return [
				{ geo: new THREE.CylinderGeometry(3.1, 3.3, 0.5, 18).scale(1.25, 1, 0.9).translate(0, 0.15, 0), mat: std('#8a7050', 0.98) },
				{ geo: new THREE.ConeGeometry(3.4, 3.1, 18, 1, true).scale(1.25, 1, 0.9).translate(0, 1.9, 0), mat: straw() },
				{ geo: new THREE.CylinderGeometry(0.08, 0.08, 1.0, 5).translate(0, 3.5, 0), mat: std('#4f3a26') }
			];
		case 'hall':
			// rammed earth on a stamped platform, timber posts, a hipped roof of grey tile
			return [
				{ geo: new THREE.BoxGeometry(7, 0.7, 4.6).translate(0, 0.05, 0), mat: std('#b89a6a', 0.98) },
				{ geo: new THREE.BoxGeometry(6, 2.4, 3.6).translate(0, 1.6, 0), mat: walled('#c4a070', '#d8b888', '#987a50', '#4a3424') },
				{ geo: new THREE.ConeGeometry(4.9, 1.9, 4, 1).rotateY(Math.PI / 4).scale(1.05, 1, 0.66).translate(0, 3.75, 0), mat: std('#55565a', 0.8) }
			];
		case 'tent':
			// a felt tent on a lattice: a drum of white felt and a low dome
			return [
				{ geo: new THREE.CylinderGeometry(2.4, 2.4, 1.7, 18).translate(0, 0.85, 0), mat: std('#e8e0cc', 1) },
				{ geo: new THREE.SphereGeometry(2.5, 18, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.5, 1).translate(0, 1.7, 0), mat: std('#d8ccb0', 1) },
				{ geo: new THREE.TorusGeometry(2.42, 0.06, 4, 24).rotateX(Math.PI / 2).translate(0, 1.2, 0), mat: std('#8a3a2a') }
			];
		case 'tower':
			// a herder's stone tower of the plateau, slabs laid dry, narrow and tall
			return [
				{ geo: new THREE.CylinderGeometry(1.5, 2.1, 7.5, 6).translate(0, 3.75, 0), mat: walled('#9a9284', '#b4ac9c', '#6f685c', '#3a342c') },
				{ geo: new THREE.CylinderGeometry(1.7, 1.6, 0.35, 6).translate(0, 7.6, 0), mat: std('#6f685c') },
				{ geo: new THREE.BoxGeometry(5, 1.4, 3).translate(2.6, 0.7, 0), mat: std('#8a8274') }
			];
		case 'hut':
			// a round hut of wattle and clay under a cone of thatch
			return [
				{ geo: new THREE.CylinderGeometry(2, 2.1, 2, 14).translate(0, 1, 0), mat: walled('#b07a52', '#c89068', '#7a5236', '#3a2418') },
				{ geo: new THREE.ConeGeometry(2.7, 2.3, 14, 1, true).translate(0, 3.1, 0), mat: straw() }
			];
		case 'mudbrick':
			// flat roofs of mud brick, one storey on another
			return [
				{ geo: new THREE.BoxGeometry(5.5, 3, 4).translate(0, 1.5, 0), mat: walled('#c8a878', '#dcc092', '#9a7e56', '#4a3424') },
				{ geo: new THREE.BoxGeometry(3, 1.8, 3).translate(-1, 3.9, 0), mat: walled('#c09e70', '#d4b88a', '#94784e', '#3a2a1c') },
				{ geo: new THREE.BoxGeometry(5.7, 0.2, 4.2).translate(0, 3.05, 0), mat: std('#8a6a48') }
			];
		case 'temple': {
			// a Doric temple: a stepped base, a row of columns, a low gable
			const cols: THREE.BufferGeometry[] = [];
			for (let i = 0; i < 6; i++) for (const z of [-1.6, 1.6]) cols.push(new THREE.CylinderGeometry(0.28, 0.33, 4, 10).translate(-3.5 + i * 1.4, 2.6, z));
			const gable = new THREE.Shape();
			gable.moveTo(-2.4, 0);
			gable.lineTo(0, 1.2);
			gable.lineTo(2.4, 0);
			gable.closePath();
			return [
				{ geo: join([new THREE.BoxGeometry(9.2, 0.3, 5).translate(0, 0.15, 0), new THREE.BoxGeometry(8.6, 0.3, 4.5).translate(0, 0.45, 0), ...cols, new THREE.BoxGeometry(8.4, 0.6, 4.2).translate(0, 4.9, 0)]), mat: std('#e6dfcc', 0.7) },
				{ geo: new THREE.ExtrudeGeometry(gable, { depth: 8.4, bevelEnabled: false }).translate(0, 0, -4.2).rotateY(Math.PI / 2).translate(0, 5.2, 0), mat: std('#b0523a', 0.8) }
			];
		}
		case 'stupa': {
			// one of Ashoka's brick stupas over the relics: a drum, the dome, the railed box on top, the parasol on its staff, a railing round the foot
			const rail: THREE.BufferGeometry[] = [];
			for (let i = 0; i < 28; i++) {
				const a = (i / 28) * Math.PI * 2;
				rail.push(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(Math.cos(a) * 4.1, 0.55, Math.sin(a) * 3.2));
			}
			for (const y of [0.35, 0.8]) rail.push(new THREE.TorusGeometry(4.1, 0.06, 4, 40).rotateX(Math.PI / 2).scale(1, 1, 0.78).translate(0, y, 0));
			return [
				{ geo: new THREE.CylinderGeometry(3.4, 3.5, 0.9, 28).scale(1, 1, 0.78).translate(0, 0.45, 0), mat: walled('#c49a72', '#d8b48a', '#9a7450', '#c49a72') },
				{ geo: new THREE.SphereGeometry(3.1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.92, 0.78).translate(0, 0.9, 0), mat: std('#e6dcc8', 0.85) },
				{ geo: join([new THREE.BoxGeometry(1.1, 0.7, 0.9).translate(0, 4.05, 0), new THREE.CylinderGeometry(0.06, 0.06, 2.2, 6).translate(0, 4.9, 0), new THREE.CylinderGeometry(0.75, 0.75, 0.08, 12).translate(0, 5.3, 0), new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12).translate(0, 5.65, 0), new THREE.CylinderGeometry(0.38, 0.38, 0.08, 12).translate(0, 5.95, 0)]), mat: std('#a8865e', 0.8) },
				{ geo: join(rail), mat: std('#b8a27a', 0.85) }
			];
		}
		case 'tomb': {
			// the tomb of Cyrus at Pasargadae: six steps of pale stone and a gabled house on top
			const steps: THREE.BufferGeometry[] = [];
			const sz = [[6.4, 0.9], [5.6, 0.9], [4.9, 0.9], [4.3, 0.6], [3.9, 0.6], [3.5, 0.6]];
			let y = 0;
			for (const [s, h] of sz) {
				steps.push(new THREE.BoxGeometry(s, h, s * 0.82).translate(0, y + h / 2, 0));
				y += h;
			}
			const gable = new THREE.Shape();
			gable.moveTo(-1.6, 0);
			gable.lineTo(0, 0.9);
			gable.lineTo(1.6, 0);
			gable.closePath();
			return [
				{ geo: join([...steps, new THREE.BoxGeometry(3.0, 2.0, 2.2).translate(0, y + 1.0, 0)]), mat: std('#ddd0b4', 0.85) },
				{ geo: new THREE.ExtrudeGeometry(gable, { depth: 2.3, bevelEnabled: false }).translate(0, 0, -1.15).translate(0, y + 2.0, 0), mat: std('#cfc2a4', 0.85) }
			];
		}
		case 'shrine':
			// a small spirit house: four posts, a plank floor, a dark roof
			return [
				{ geo: join([new THREE.BoxGeometry(2.4, 0.3, 2).translate(0, 0.7, 0), ...[-1, 1].flatMap((x) => [-1, 1].map((z) => new THREE.CylinderGeometry(0.08, 0.08, 2.4, 5).translate(x * 1.05, 1.2, z * 0.85)))]), mat: std('#4a3a2e') },
				{ geo: new THREE.ConeGeometry(2.2, 1.2, 4).rotateY(Math.PI / 4).scale(1.1, 1, 0.9).translate(0, 2.9, 0), mat: std('#2a2a30', 0.8) }
			];
		default:
			return [];
	}
}

/* ------------------------------------------------------------------ roadside posts */

/** A post at the roadside, its foot at 0. Small things, made one at a time. */
export function postGroup(kind: PostKind, seed: number): THREE.Group {
	const g = new THREE.Group();
	const add = (geo: THREE.BufferGeometry, mat: THREE.Material) => {
		const m = new THREE.Mesh(geo, mat);
		m.castShadow = true;
		g.add(m);
		return m;
	};
	switch (kind) {
		case 'sotdae': {
			// a bird pole: a tall bare pole with a carved wooden bird on top, facing the road
			const wood = std('#6b4a2f');
			add(new THREE.CylinderGeometry(0.06, 0.09, 4.2, 6).translate(0, 2.1, 0), wood);
			const bird = add(new THREE.CapsuleGeometry(0.11, 0.42, 3, 6).rotateZ(Math.PI / 2).translate(0, 4.32, 0), wood);
			bird.rotation.y = seed % 2 ? 0.3 : -0.3;
			add(new THREE.ConeGeometry(0.06, 0.2, 5).rotateZ(Math.PI / 2).translate(-0.4, 4.38, 0), wood);
			break;
		}
		case 'beacon': {
			// a beacon mound of rammed earth with a fire stack on it, as Yan's walls had
			add(new THREE.CylinderGeometry(0.9, 1.3, 2.6, 6).translate(0, 1.3, 0), std('#b89a6a', 0.98));
			add(new THREE.ConeGeometry(0.5, 0.9, 6).translate(0, 3.05, 0), std('#5a4630'));
			break;
		}
		case 'deer': {
			// a deer stone: a slab carved with leaping deer
			add(new THREE.BoxGeometry(0.55, 2.4, 0.28).translate(0, 1.2, 0), std('#8a867c', 0.95));
			add(new THREE.BoxGeometry(0.4, 0.08, 0.3).translate(0, 1.6, 0), std('#5e5a52'));
			add(new THREE.BoxGeometry(0.4, 0.08, 0.3).translate(0, 1.15, 0), std('#5e5a52'));
			break;
		}
		case 'stone':
			add(new THREE.BoxGeometry(0.6, 1.9, 0.35).translate(0, 0.95, 0).rotateZ((seed % 3) * 0.04 - 0.04), std('#8f8b80', 0.95, { flatShading: true }));
			break;
		case 'altar': {
			// a fire altar of the magi: a stepped stone stand, the flame kept on top
			add(new THREE.BoxGeometry(0.9, 0.4, 0.9).translate(0, 0.2, 0), std('#c8b898'));
			add(new THREE.BoxGeometry(0.5, 1.1, 0.5).translate(0, 0.95, 0), std('#d8c8a8'));
			add(new THREE.BoxGeometry(0.85, 0.3, 0.85).translate(0, 1.65, 0), std('#c8b898'));
			add(new THREE.ConeGeometry(0.22, 0.7, 7).translate(0, 2.15, 0), new THREE.MeshBasicMaterial({ color: '#ffb040', toneMapped: false }));
			break;
		}
		case 'column':
			add(new THREE.CylinderGeometry(0.3, 0.36, 3.6, 12).translate(0, 1.8, 0), std('#e6dfcc', 0.7));
			add(new THREE.BoxGeometry(0.85, 0.2, 0.85).translate(0, 3.7, 0), std('#e6dfcc', 0.7));
			break;
		case 'pillar': {
			// one of Ashoka's pillars: a polished shaft of one stone, a bell of lotus petals, an abacus, four lions back to back, and the wheel
			const polish = std('#d9c9a2', 0.25, { metalness: 0.05 });
			add(new THREE.CylinderGeometry(0.2, 0.28, 7.2, 14).translate(0, 3.6, 0), polish);
			add(new THREE.CylinderGeometry(0.42, 0.22, 0.6, 14).translate(0, 7.5, 0), polish);
			add(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 16).translate(0, 7.9, 0), polish);
			for (let i = 0; i < 4; i++) {
				const a = (i * Math.PI) / 2 + 0.785;
				add(new THREE.BoxGeometry(0.22, 0.42, 0.3).translate(Math.cos(a) * 0.17, 8.22, Math.sin(a) * 0.17), polish);
				add(new THREE.SphereGeometry(0.13, 8, 6).translate(Math.cos(a) * 0.26, 8.5, Math.sin(a) * 0.26), polish);
			}
			const wheel = add(new THREE.TorusGeometry(0.3, 0.04, 6, 18).translate(0, 9.0, 0), std('#c8a050', 0.4, { metalness: 0.5 }));
			wheel.rotation.y = seed;
			break;
		}
		case 'bull': {
			// a column of the Persian halls: a bell base, a tall fluted shaft, and the double bull on top that bore the beams
			const stone = std('#cdbfa2', 0.75);
			add(new THREE.CylinderGeometry(0.55, 0.7, 0.5, 14).translate(0, 0.25, 0), stone);
			add(new THREE.CylinderGeometry(0.32, 0.36, 6.4, 16).translate(0, 3.7, 0), stone);
			add(new THREE.BoxGeometry(0.6, 0.6, 0.6).translate(0, 7.2, 0), stone);
			for (const s of [-1, 1]) {
				add(new THREE.CapsuleGeometry(0.32, 0.7, 4, 8).rotateZ(Math.PI / 2).translate(s * 0.55, 7.75, 0), stone);
				add(new THREE.SphereGeometry(0.26, 8, 6).scale(1.2, 1, 0.9).translate(s * 1.18, 7.95, 0), stone);
				add(new THREE.ConeGeometry(0.05, 0.3, 5).rotateZ(-s * 0.6).translate(s * 1.28, 8.25, 0.1), std('#8a7a5a'));
				add(new THREE.BoxGeometry(0.12, 0.5, 0.12).translate(s * 0.95, 7.35, 0.18), stone);
			}
			break;
		}
		case 'banner': {
			// a black banner of Qin on a tall pole, a red edge to it
			add(new THREE.CylinderGeometry(0.05, 0.07, 5.2, 6).translate(0, 2.6, 0), std('#3a2a1e'));
			const flag = add(new THREE.PlaneGeometry(1.4, 1.9).translate(0.72, 4.0, 0), std('#141418', 0.9, { side: THREE.DoubleSide }));
			flag.rotation.y = 0.5 + (seed % 3) * 0.2;
			add(new THREE.PlaneGeometry(1.4, 0.16).translate(0.72, 3.0, 0.01), std('#8a1a16', 0.9, { side: THREE.DoubleSide })).rotation.y = flag.rotation.y;
			add(new THREE.ConeGeometry(0.07, 0.4, 5).translate(0, 5.4, 0), std('#b8863a', 0.4, { metalness: 0.5 }));
			break;
		}
		case 'flower': {
			// a flower of the Western field, tall as a man
			add(new THREE.CylinderGeometry(0.04, 0.05, 1.8, 5).translate(0, 0.9, 0), std('#4a8a3a'));
			const colors = ['#f26a8d', '#f6d040', '#7ac0f0', '#ffffff', '#c070e0'];
			add(new THREE.SphereGeometry(0.35, 10, 6).scale(1, 0.45, 1).translate(0, 1.9, 0), std(colors[seed % colors.length], 0.6, { emissive: colors[seed % colors.length], emissiveIntensity: 0.3 }));
			break;
		}
		case 'lamp': {
			// a lamp of the road of the dead: a low stone with a pale flame
			add(new THREE.CylinderGeometry(0.18, 0.28, 1.1, 6).translate(0, 0.55, 0), std('#4a4652'));
			add(new THREE.SphereGeometry(0.16, 8, 6).translate(0, 1.3, 0), new THREE.MeshBasicMaterial({ color: '#cfe4ff', toneMapped: false }));
			break;
		}
	}
	return g;
}

/* ------------------------------------------------------------------ fences */

export function fenceGroup(kind: FenceKind, seed: number): THREE.Group | null {
	const g = new THREE.Group();
	const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, rz = 0) => {
		const m = new THREE.Mesh(geo, mat);
		m.position.set(x, y, 0);
		m.rotation.z = rz;
		m.castShadow = true;
		g.add(m);
	};
	const h = (i: number) => {
		const s = Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453;
		return s - Math.floor(s);
	};
	switch (kind) {
		case 'wattle': {
			const wood = std('#6b4a2f');
			for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(0.07, 1.25, 0.07).translate(0, 0.62, 0), wood, -0.4 + i * 0.2, 0, (h(i) - 0.5) * 0.14);
			for (const y of [0.4, 0.95]) add(new THREE.BoxGeometry(1.04, 0.06, 0.05), wood, 0, y);
			break;
		}
		case 'palisade': {
			const wood = std('#6b4a2f');
			for (let i = 0; i < 6; i++) {
				const tall = 2 + h(i) * 0.4;
				add(new THREE.CylinderGeometry(0.09, 0.1, tall, 6).translate(0, tall / 2, 0), wood, -0.55 + i * 0.22);
				add(new THREE.ConeGeometry(0.1, 0.25, 6).translate(0, tall + 0.12, 0), wood, -0.55 + i * 0.22);
			}
			break;
		}
		case 'earth':
			add(new THREE.BoxGeometry(1.1, 1.3, 0.6).translate(0, 0.65, 0), std('#b89a6a', 0.98));
			break;
		case 'stone':
			add(new THREE.BoxGeometry(1.1, 0.8, 0.5).translate(0, 0.4, 0), std('#a8a294', 0.95, { flatShading: true }));
			break;
		default:
			return null;
	}
	return g;
}
