import * as THREE from 'three';
import { rng } from './geo';
import { beads, commaGeometry, poly } from './crownModels';
import { edgedPlate, type RelicMats } from './relicModels';
import { cordon, thrown } from './relicBronze';
import { chased, relief, taperedTube } from './relicSurface';

/**
 * The south before the kingdoms, at true size (metres): the three Han (Mahan, Jinhan, Byeonhan) as
 * the Records of the Three Kingdoms describe them in the third century, and the Gaya that grew out
 * of Byeonhan. The great tree of the sodo with its bells and drum, the pole-top bells of the one
 * who served Heaven, a duck vessel for the dead, the iron that was their money, the beads they
 * prized over gold, and the mounted warrior of Gaya in fired clay.
 */

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
	const m = new THREE.Mesh(geo, mat);
	m.position.set(x, y, z);
	m.castShadow = true;
	m.receiveShadow = true;
	return m;
};

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ------------------------------------------------------------------ Gaya: the mounted warrior */

/**
 * Horse-rider horn cup (도기 기마인물형 뿔잔, National Treasure 275, Gyeongju National Museum; 23.2 cm
 * tall, said to be from Deoksan-ri, Gimhae; 5th century). An armoured horse stands on a slab over a
 * trumpet foot pierced with slits. Its rider wears a peaked helmet and holds a spear and a shield,
 * and behind him two horn cups rise off the horse's back in a V. It is the best single picture of
 * a Gaya heavy horseman that survives: the bard on the horse is incised plate by plate.
 */
export function riderHornCup(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-rider-horn-cup';
	const clay = mats.stoneware;
	// the bard and the shield carry incised lines: plates on the horse, ribs on the shield
	const plates = chased(
		clay,
		relief(mats.kit, 512, 256, {
			height: (c, w, h) => {
				c.strokeStyle = '#3a3a3a';
				c.lineWidth = 5;
				for (let r = 0; r <= 4; r++) {
					c.beginPath();
					c.moveTo(0, (r * h) / 4);
					c.lineTo(w, (r * h) / 4);
					c.stroke();
				}
				for (let r = 0; r < 4; r++)
					for (let k = 0; k <= 16; k++) {
						const x = ((k + (r % 2) * 0.5) * w) / 16;
						c.beginPath();
						c.moveTo(x, (r * h) / 4);
						c.lineTo(x, ((r + 1) * h) / 4);
						c.stroke();
					}
			},
			strength: 3,
			wrap: true
		}),
		1.4
	);
	const ribs = chased(
		clay,
		relief(mats.kit, 256, 256, {
			height: (c, w, h) => {
				c.strokeStyle = '#3a3a3a';
				c.lineWidth = 5;
				for (let k = 1; k < 9; k++) {
					c.beginPath();
					c.moveTo((k * w) / 9, 0);
					c.lineTo(w / 2 + ((k * w) / 9 - w / 2) * 0.35, h);
					c.stroke();
				}
			},
			strength: 3
		}),
		1.4
	);

	// the trumpet foot with its slits, and the slab the horse stands on
	const slit = (f: number) => (f > 0.08 && f < 0.92 ? 0.13 : 0);
	g.add(
		thrown(
			[
				[0.047, 0],
				[0.045, 0.005],
				[0.036, 0.018],
				[0.027, 0.04],
				[0.022, 0.06],
				[0.021, 0.072]
			],
			clay,
			[{ y0: 0.024, y1: 0.058, count: 8, half: slit }]
		)
	);
	for (const [r, y] of [
		[0.0458, 0.005],
		[0.0372, 0.016],
		[0.0222, 0.062]
	] as const)
		g.add(cordon(r, y, clay));
	const SLAB = 0.076;
	g.add(mesh(new THREE.BoxGeometry(0.098, 0.008, 0.06), clay, 0, SLAB));

	// the horse: +x is its head. Four short legs, a barrel under a bard that hangs to the knees
	const BELLY = 0.118;
	for (const x of [-0.036, 0.034])
		for (const z of [-0.016, 0.016]) g.add(mesh(new THREE.CylinderGeometry(0.0058, 0.0066, 0.03, 10), clay, x, SLAB + 0.019, z));
	const barrel = mesh(new THREE.CapsuleGeometry(0.023, 0.07, 8, 20), clay, -0.002, BELLY + 0.012, 0);
	barrel.rotation.z = Math.PI / 2;
	barrel.scale.set(1, 1, 0.92);
	g.add(barrel);
	// the bard: a skirt of plates, open below, flaring a little at the hem
	const bard = new THREE.CylinderGeometry(0.03, 0.036, 0.046, 4, 1, true, Math.PI / 4);
	const skirt = mesh(bard, plates, -0.002, BELLY - 0.002, 0);
	skirt.scale.set(1.62, 1, 0.78);
	skirt.rotation.y = 0;
	g.add(skirt);
	const lid = mesh(new THREE.BoxGeometry(0.094, 0.004, 0.044), plates, -0.002, BELLY + 0.021, 0);
	g.add(lid);
	// neck and head, the mane a raised crest; the head wears its own plate
	const neck = mesh(taperedTube([v(0.036, BELLY + 0.018, 0), v(0.052, BELLY + 0.04, 0), v(0.06, BELLY + 0.062, 0)], 0.016, 0.0115, { segs: 12, radial: 14, flat: 0.8 }), clay);
	g.add(neck);
	const mane = mesh(new THREE.BoxGeometry(0.005, 0.05, 0.004), clay, 0.043, BELLY + 0.046, 0);
	mane.rotation.z = -0.42;
	g.add(mane);
	const head = mesh(new THREE.CapsuleGeometry(0.0092, 0.03, 6, 14), clay, 0.072, BELLY + 0.058, 0);
	head.rotation.z = Math.PI / 2 - 0.62;
	head.scale.z = 0.86;
	g.add(head);
	for (const s of [1, -1]) {
		const ear = mesh(new THREE.ConeGeometry(0.0034, 0.012, 6), clay, 0.058, BELLY + 0.079, s * 0.0058);
		ear.rotation.z = 0.2;
		g.add(ear);
		g.add(mesh(new THREE.SphereGeometry(0.0017, 8, 6), clay, 0.071, BELLY + 0.064, s * 0.0078));
	}
	g.add(mesh(taperedTube([v(-0.05, BELLY + 0.018, 0), v(-0.06, BELLY + 0.012, 0), v(-0.064, BELLY - 0.004, 0)], 0.0052, 0.003, { segs: 8, radial: 8 }), clay));

	// the rider: legs down the bard, a short body, a peaked helmet with a brim
	const SEAT = BELLY + 0.034;
	g.add(mesh(new THREE.CapsuleGeometry(0.0098, 0.02, 6, 12), clay, 0.008, SEAT + 0.02, 0));
	for (const s of [1, -1]) {
		g.add(mesh(taperedTube([v(0.008, SEAT + 0.004, s * 0.012), v(0.014, SEAT - 0.016, s * 0.031), v(0.016, SEAT - 0.04, s * 0.033)], 0.0052, 0.0042, { segs: 8, radial: 8 }), clay));
		g.add(mesh(new THREE.BoxGeometry(0.014, 0.005, 0.006), clay, 0.021, SEAT - 0.043, s * 0.033));
	}
	g.add(mesh(new THREE.SphereGeometry(0.0088, 14, 12), clay, 0.009, SEAT + 0.048, 0));
	const brim = mesh(new THREE.CylinderGeometry(0.0125, 0.0135, 0.0026, 18), clay, 0.009, SEAT + 0.054, 0);
	g.add(brim);
	g.add(mesh(new THREE.ConeGeometry(0.0084, 0.024, 14), clay, 0.009, SEAT + 0.067, 0));
	// the right hand holds a spear upright; the left holds a broad shield before the body
	g.add(mesh(taperedTube([v(0.008, SEAT + 0.032, -0.009), v(0.02, SEAT + 0.024, -0.018), v(0.028, SEAT + 0.026, -0.02)], 0.0038, 0.0032, { segs: 6, radial: 8 }), clay));
	const spear = mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 0.1, 8), clay, 0.028, SEAT + 0.04, -0.021);
	spear.rotation.z = -0.1;
	g.add(spear);
	const point = mesh(new THREE.ConeGeometry(0.0034, 0.014, 6), clay, 0.033, SEAT + 0.096, -0.021);
	point.rotation.z = -0.1;
	point.scale.z = 0.4;
	g.add(point);
	g.add(mesh(taperedTube([v(0.008, SEAT + 0.032, 0.009), v(0.018, SEAT + 0.026, 0.02), v(0.024, SEAT + 0.022, 0.026)], 0.0038, 0.0032, { segs: 6, radial: 8 }), clay));
	// the shield: a tall board, wider at the top, turned a little outward
	const board = new THREE.Shape();
	board.moveTo(-0.012, -0.03);
	board.lineTo(0.012, -0.03);
	board.lineTo(0.022, 0.03);
	board.quadraticCurveTo(0, 0.038, -0.022, 0.03);
	board.lineTo(-0.012, -0.03);
	const shieldGeo = new THREE.ExtrudeGeometry(board, { depth: 0.003, bevelEnabled: false, curveSegments: 8 });
	// lay the ribs over the board's own face
	const pos = shieldGeo.attributes.position;
	const uv = shieldGeo.attributes.uv;
	for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + 0.022) / 0.044, 1 - (pos.getY(i) + 0.03) / 0.068);
	const shield = mesh(shieldGeo, ribs, 0.028, SEAT + 0.022, 0.03);
	shield.rotation.y = -0.5;
	g.add(shield);

	// the two horn cups: open horns rising off the horse's back behind the rider, leaning back and apart
	const dark = new THREE.MeshStandardMaterial({ color: '#17181a', roughness: 0.9 });
	dark.userData.owned = true;
	for (const s of [1, -1]) {
		const horn = new THREE.Group();
		const len = 0.112;
		const wall = new THREE.CylinderGeometry(0.0165, 0.0062, len, 28, 1, true);
		horn.add(mesh(wall, clay, 0, len / 2, 0));
		const lip = mesh(new THREE.TorusGeometry(0.0165, 0.0017, 8, 28), clay, 0, len, 0);
		lip.rotation.x = Math.PI / 2;
		horn.add(lip);
		const well = mesh(new THREE.CircleGeometry(0.0152, 24), dark, 0, len - 0.004, 0);
		well.rotation.x = -Math.PI / 2;
		well.castShadow = false;
		horn.add(well);
		horn.add(mesh(new THREE.SphereGeometry(0.0064, 12, 10), clay, 0, 0, 0));
		horn.position.set(-0.026, BELLY + 0.03, s * 0.006);
		horn.rotation.set(s * 0.3, 0, 0.32);
		g.add(horn);
	}
	return g;
}

/* ------------------------------------------------------------------ the three Han: sodo */

/** One small bronze bell with a clapper slit, hanging mouth down from `at`. */
function bell(mats: RelicMats, r: number): THREE.Group {
	const b = new THREE.Group();
	const body = mesh(new THREE.SphereGeometry(r, 16, 12), mats.bronze, 0, -r * 1.2, 0);
	body.scale.y = 1.15;
	b.add(body);
	b.add(mesh(new THREE.BoxGeometry(r * 1.5, r * 0.16, r * 0.2), mats.darkIron, 0, -r * 2.2, 0));
	const loop = mesh(new THREE.TorusGeometry(r * 0.3, r * 0.09, 6, 12), mats.bronze, 0, -r * 0.08, 0);
	b.add(loop);
	return b;
}

/**
 * The great tree of a sodo (蘇塗). Records of the Three Kingdoms 30, on the Han: each country has a
 * separate town called sodo, where they set up a great tree, hang bells and a drum on it, and serve
 * the spirits (立大木 縣鈴鼓 事鬼神); any fugitive who reaches it is not handed back. The tree here
 * is a trimmed trunk three metres tall with its lopped branches, bronze bells on cords and a hide
 * drum. The two wooden birds on its fork are the hall's addition, from the forked pole with two
 * birds on the farming-scene bronze found at Daejeon and from the village sotdae of later centuries.
 */
export function sodoTree(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-sodo-tree';
	const bark = mats.wood.clone();
	bark.color.set('#6b4a30');
	bark.roughness = 0.86;
	bark.userData.owned = true;
	const hemp = new THREE.MeshStandardMaterial({ color: '#d8c9a0', roughness: 0.9 });
	const hide = new THREE.MeshStandardMaterial({ color: '#d9c6a2', roughness: 0.7 });
	const stone = new THREE.MeshStandardMaterial({ color: '#8d8a82', roughness: 0.9 });
	const red = new THREE.MeshStandardMaterial({ color: '#7d2218', roughness: 0.6 });
	for (const m of [hemp, hide, stone, red]) m.userData.owned = true;

	// stones heaped round the foot
	const rand = rng(108);
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * Math.PI * 2 + rand() * 0.3;
		const d = 0.12 + rand() * 0.2;
		const s = 0.05 + rand() * 0.06;
		const rock = mesh(new THREE.DodecahedronGeometry(s, 1), stone, Math.sin(a) * d, s * 0.55, Math.cos(a) * d);
		rock.scale.set(1.2, 0.7, 1);
		rock.rotation.y = rand() * 6;
		g.add(rock);
	}
	// the trunk, a little crooked, forking at the top
	const TOP = 2.72;
	g.add(mesh(taperedTube([v(0, 0, 0), v(0.012, 0.9, 0.006), v(-0.01, 1.8, -0.004), v(0.004, TOP, 0)], 0.062, 0.034, { segs: 30, radial: 14 }), bark));
	const forkL = [v(0.004, TOP - 0.04, 0), v(-0.1, TOP + 0.16, 0.01), v(-0.2, TOP + 0.3, 0)];
	const forkR = [v(0.004, TOP - 0.04, 0), v(0.09, TOP + 0.18, -0.01), v(0.17, TOP + 0.36, 0)];
	g.add(mesh(taperedTube(forkL, 0.03, 0.016, { segs: 12, radial: 10 }), bark));
	g.add(mesh(taperedTube(forkR, 0.03, 0.016, { segs: 12, radial: 10 }), bark));
	// lopped branch stubs, and two long boughs left to carry the bells and the drum
	for (const [y, a, len] of [
		[0.9, 2.2, 0.1],
		[1.36, 5.1, 0.12],
		[2.05, 3.6, 0.09]
	]) {
		const out = v(Math.sin(a), 0.5, Math.cos(a)).normalize();
		g.add(mesh(taperedTube([v(0, y, 0), v(0, y, 0).addScaledVector(out, len)], 0.022, 0.016, { segs: 3, radial: 8 }), bark));
	}
	const boughA = [v(0, 2.34, 0), v(0.26, 2.44, 0.03), v(0.56, 2.42, 0.04)];
	const boughB = [v(0, 2.1, 0), v(-0.24, 2.2, 0.04), v(-0.5, 2.16, 0.05)];
	g.add(mesh(taperedTube(boughA, 0.026, 0.013, { segs: 12, radial: 10 }), bark));
	g.add(mesh(taperedTube(boughB, 0.026, 0.013, { segs: 12, radial: 10 }), bark));
	// bells on hemp cords along the first bough
	const cord = (a: THREE.Vector3, b: THREE.Vector3) => g.add(mesh(taperedTube([a, b], 0.0024, 0.0024, { segs: 2, radial: 6 }), hemp));
	[0.2, 0.3, 0.4, 0.5].forEach((x, i) => {
		const top = v(x, 2.4 + x * 0.05, 0.03 + i * 0.002);
		const drop = 0.16 + (i % 2) * 0.1;
		cord(top, v(top.x, top.y - drop, top.z));
		const b = bell(mats, 0.026 + (i % 2) * 0.006);
		b.position.set(top.x, top.y - drop, top.z);
		g.add(b);
	});
	for (const x of [-0.16, -0.26]) {
		const top = v(x, 2.17 - x * 0.1, 0.04);
		cord(top, v(top.x, top.y - 0.12, top.z));
		const b = bell(mats, 0.024);
		b.position.set(top.x, top.y - 0.12, top.z);
		g.add(b);
	}
	// the drum: a wooden hoop with a hide on each face, laced, hung flat to the front from the second bough
	const DY = 1.62;
	const DX = -0.42;
	const drum = new THREE.Group();
	const hoop = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.13, 40, 1, true), red);
	hoop.rotation.x = Math.PI / 2;
	drum.add(hoop);
	for (const s of [1, -1]) {
		const face = mesh(new THREE.CircleGeometry(0.19, 40), hide, 0, 0, s * 0.065);
		if (s < 0) face.rotation.y = Math.PI;
		drum.add(face);
		const rim = mesh(new THREE.TorusGeometry(0.19, 0.008, 8, 40), hemp, 0, 0, s * 0.062);
		drum.add(rim);
	}
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * Math.PI * 2;
		const tack = mesh(new THREE.SphereGeometry(0.0065, 8, 6), mats.bronze, Math.sin(a) * 0.19, Math.cos(a) * 0.19, 0.05);
		drum.add(tack);
	}
	drum.position.set(DX, DY, 0.06);
	g.add(drum);
	for (const s of [1, -1]) cord(v(DX + s * 0.07, 2.17 - (DX + s * 0.07) * 0.1 - 0.012, 0.045), v(DX + s * 0.11, DY + 0.16, 0.06));
	// a straw rope round the trunk at shoulder height, with strips of white hemp
	const rope = mesh(new THREE.TorusGeometry(0.058, 0.009, 8, 28), hemp, 0, 1.38, 0);
	rope.rotation.x = Math.PI / 2;
	g.add(rope);
	for (let i = 0; i < 7; i++) {
		const a = (i / 7) * Math.PI * 2 + 0.3;
		const strip = mesh(new THREE.PlaneGeometry(0.022, 0.2), hemp, Math.sin(a) * 0.066, 1.28, Math.cos(a) * 0.066);
		strip.rotation.y = a;
		(strip.material as THREE.Material).side = THREE.DoubleSide;
		g.add(strip);
	}
	// two birds on the fork, facing the same way
	for (const tip of [forkL[2], forkR[2]]) {
		const bird = new THREE.Group();
		const body = mesh(new THREE.SphereGeometry(0.05, 14, 10), bark);
		body.scale.set(1.5, 0.75, 0.8);
		bird.add(body);
		bird.add(mesh(taperedTube([v(0.05, 0.01, 0), v(0.078, 0.05, 0), v(0.1, 0.066, 0)], 0.018, 0.013, { segs: 6, radial: 8 }), bark));
		const beak = mesh(new THREE.ConeGeometry(0.009, 0.04, 6), bark, 0.126, 0.064, 0);
		beak.rotation.z = -Math.PI / 2;
		beak.scale.z = 1.6;
		bird.add(beak);
		const tail = mesh(new THREE.ConeGeometry(0.02, 0.07, 6), bark, -0.09, 0.02, 0);
		tail.rotation.z = Math.PI / 2 - 0.3;
		tail.scale.z = 0.5;
		bird.add(tail);
		bird.position.set(tip.x, tip.y + 0.036, tip.z);
		bird.rotation.y = -0.25;
		g.add(bird);
	}
	return g;
}

/**
 * Pole-top bells (간두령 竿頭鈴; a pair, about 15 cm tall, from the hoard said to be from Nonsan,
 * National Treasure 146, and from Daegok-ri, Hwasun, National Treasure 143; 3rd–2nd century BCE).
 * Each is a hollow bronze shaped like a pointed bud on a flanged socket, slit down its sides, with a
 * pellet inside: fitted on the head of a staff, it rattled when the staff was struck on the ground.
 * They are found with the eight-branched bells and the fine-lined mirror, the gear of whoever spoke
 * to Heaven for the community. The chronicle sets them on the staff of the Cheongun, the Heaven
 * Lord of the Han countries; the staff stubs are modern.
 */
export function poleTopBells(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-pole-top-bells';
	const wood = mats.wood;
	const slot = (f: number) => (f > 0.1 && f < 0.9 ? 0.2 * Math.sin(f * Math.PI) ** 0.5 : 0);
	for (const s of [1, -1]) {
		const one = new THREE.Group();
		const STUB = 0.09;
		one.add(mesh(new THREE.CylinderGeometry(0.0125, 0.014, STUB, 16), wood, 0, STUB / 2));
		const body = thrown(
			[
				[0.0135, 0],
				[0.0138, 0.02],
				[0.026, 0.024],
				[0.026, 0.03],
				[0.019, 0.036],
				[0.023, 0.06],
				[0.022, 0.09],
				[0.015, 0.128],
				[0.006, 0.148],
				[0.0005, 0.153]
			],
			mats.patina,
			[{ y0: 0.05, y1: 0.128, count: 4, half: slot }],
			0.0024
		);
		body.position.y = STUB - 0.012;
		one.add(body);
		for (const y of [0.027, 0.042, 0.047]) {
			const band = cordon(y === 0.027 ? 0.0262 : 0.0202, STUB - 0.012 + y, mats.patina, 0.0012);
			one.add(band);
		}
		one.add(mesh(new THREE.SphereGeometry(0.006, 10, 8), mats.bronze, 0.004, STUB + 0.045, 0.002));
		one.position.x = s * 0.05;
		one.rotation.y = s * 0.4;
		g.add(one);
	}
	return g;
}

/**
 * Duck vessel (오리모양 토기; the pair from Jungsan-ri, Ulsan stand about 32 cm; 3rd century, Jinhan
 * and Byeonhan). A hollow bird on a trumpet foot: liquid went in through the mouth on its back and
 * was poured from the cut tail. They are found in graves. The Records say of Byeonjin that the dead
 * are sent off with the feathers of great birds, in the wish that they fly.
 */
export function duckVessel(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-duck-vessel';
	const clay = mats.stoneware;
	g.add(
		thrown(
			[
				[0.072, 0],
				[0.069, 0.008],
				[0.05, 0.035],
				[0.036, 0.075],
				[0.031, 0.105],
				[0.032, 0.118]
			],
			clay,
			[{ y0: 0.03, y1: 0.09, count: 4, half: (f) => (f > 0.1 && f < 0.9 ? 0.16 : 0) }]
		)
	);
	g.add(cordon(0.0695, 0.008, clay, 0.0024));
	g.add(cordon(0.0325, 0.108, clay, 0.0022));
	// the body: a full oval, +x toward the head
	const BY = 0.178;
	const body = mesh(new THREE.SphereGeometry(0.072, 36, 24), clay, 0, BY, 0);
	body.scale.set(1.42, 0.9, 0.86);
	g.add(body);
	// the filling mouth on the back and the cut tail it pours from
	const mouth = thrown(
		[
			[0.024, 0],
			[0.026, 0.02],
			[0.032, 0.038]
		],
		clay,
		[],
		0.003
	);
	mouth.position.set(-0.012, BY + 0.058, 0);
	g.add(mouth);
	const tail = thrown(
		[
			[0.022, 0],
			[0.019, 0.03],
			[0.02, 0.05]
		],
		clay,
		[],
		0.003
	);
	tail.position.set(-0.082, BY + 0.01, 0);
	tail.rotation.z = 1.05;
	g.add(tail);
	// neck, head, a broad bill, a comb down the crown, and two round eyes
	g.add(mesh(taperedTube([v(0.07, BY + 0.03, 0), v(0.1, BY + 0.085, 0), v(0.108, BY + 0.14, 0)], 0.03, 0.021, { segs: 14, radial: 16 }), clay));
	const head = mesh(new THREE.SphereGeometry(0.027, 20, 16), clay, 0.112, BY + 0.152, 0);
	head.scale.set(1.2, 0.95, 0.92);
	g.add(head);
	const bill = mesh(new THREE.CapsuleGeometry(0.008, 0.034, 4, 10), clay, 0.156, BY + 0.146, 0);
	bill.rotation.z = Math.PI / 2;
	bill.scale.set(0.55, 1, 1.7);
	g.add(bill);
	const comb = poly([
		[-0.03, 0],
		[-0.022, 0.016],
		[-0.014, 0.008],
		[-0.004, 0.02],
		[0.006, 0.01],
		[0.016, 0.018],
		[0.024, 0]
	]);
	const crest = mesh(new THREE.ExtrudeGeometry(comb, { depth: 0.005, bevelEnabled: false }), clay, 0.106, BY + 0.172, -0.0025);
	g.add(crest);
	for (const s of [1, -1]) {
		g.add(mesh(new THREE.SphereGeometry(0.0052, 10, 8), clay, 0.128, BY + 0.158, s * 0.0205));
		// wings: a low raised leaf on each flank
		const wing = mesh(new THREE.SphereGeometry(0.05, 18, 12), clay, -0.014, BY + 0.01, s * 0.05);
		wing.scale.set(1.3, 0.62, 0.22);
		wing.rotation.z = 0.12;
		g.add(wing);
	}
	return g;
}

/**
 * Iron ingots (덩이쇠 鐵鋌; bundles of ten from the Gimhae and Busan graves, plates of about 25 to
 * 40 cm). Records of the Three Kingdoms 30: the country (Byeonjin) produces iron; the Han, the Ye
 * and the Wa all come to take it, every market buys with iron as China uses coin, and it is
 * supplied to the two commanderies. The plates are thin, waisted and flared at both ends, and they
 * lie in the graves in tens, tied. The cords here are new; the stack is one such ten.
 */
export function ironIngots(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-iron-ingots';
	const L = 0.3;
	const plate = (): THREE.BufferGeometry => {
		const pts: [number, number][] = [];
		for (let i = 0; i <= 20; i++) {
			const t = i / 20;
			pts.push([-L / 2 + t * L, 0.017 + 0.014 * Math.pow(Math.abs(t - 0.5) * 2, 2.2)]);
		}
		const lower = pts.map(([x, y]): [number, number] => [x, -y]).reverse();
		const geo = edgedPlate(poly([...pts, ...lower]), 0.0042, 0.002, 4);
		geo.rotateX(-Math.PI / 2);
		return geo;
	};
	const rand = rng(42);
	for (let i = 0; i < 10; i++) {
		const m = mesh(plate(), mats.rustIron, (rand() - 0.5) * 0.012, 0.004 + i * 0.0052, (rand() - 0.5) * 0.008);
		m.rotation.y = (rand() - 0.5) * 0.07;
		g.add(m);
	}
	const hemp = new THREE.MeshStandardMaterial({ color: '#b9a374', roughness: 0.95 });
	hemp.userData.owned = true;
	for (const x of [-0.07, 0.07]) {
		const tie = mesh(new THREE.TorusGeometry(0.03, 0.0032, 6, 20), hemp, x, 0.029, 0);
		tie.rotation.y = Math.PI / 2;
		tie.scale.set(1, 1, 1);
		tie.scale.y = 1.0;
		g.add(tie);
	}
	return g;
}

/**
 * A necklace of beads on a neck form (after the strings of glass, carnelian and crystal from the
 * 2nd–3rd century graves of Gimhae and Changwon). Records of the Three Kingdoms 30, on the Han: they
 * treasure beads, sew them to their clothes or hang them at the neck and ears, and do not prize
 * gold, silver or silk. The form is modern; the string is blue glass with carnelian between, a
 * curved jade at the breast.
 */
export function beadNecklace(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-bead-necklace';
	const form = mesh(
		new THREE.LatheGeometry(
			[
				[0.085, 0],
				[0.088, 0.02],
				[0.07, 0.07],
				[0.05, 0.12],
				[0.046, 0.19],
				[0.05, 0.2],
				[0, 0.2]
			].map(([x, y]) => new THREE.Vector2(x, y)),
			40
		),
		mats.velvet
	);
	form.scale.z = 0.82;
	g.add(form);
	// the string: round the neck high at the back, hanging to a point at the breast (+z)
	const blue: THREE.Vector3[] = [];
	const redB: THREE.Vector3[] = [];
	const N = 74;
	for (let i = 0; i < N; i++) {
		const a = (i / N) * Math.PI * 2;
		const front = (1 + Math.cos(a)) / 2;
		const y = 0.17 - 0.115 * front ** 1.6;
		// the form's radius at that height, a little proud of it
		const r = (y > 0.12 ? 0.05 - ((y - 0.12) / 0.07) * 0.004 : 0.05 + ((0.12 - y) / 0.05) * 0.02) + 0.0046;
		const p = v(Math.sin(a) * r, y, Math.cos(a) * r * 0.82);
		if (i % 4 === 2) redB.push(p);
		else blue.push(p);
	}
	beads(g, blue, mats.glassBlue, 0.0037);
	beads(g, redB, mats.garnet, 0.0045);
	const jade = mesh(commaGeometry(), mats.jadeGreen, 0, 0.04, 0.066);
	jade.scale.setScalar(1.5);
	jade.rotation.set(0.25, 0, 0);
	g.add(jade);
	return g;
}

/** A cast cash coin's face as a bump map: rim, square hole, four characters read top, bottom, right, left (or as given). */
function cashFace(chars: [string, string, string, string], dots = false): THREE.CanvasTexture {
	const s = 256;
	const c = document.createElement('canvas');
	c.width = c.height = s;
	const g = c.getContext('2d')!;
	g.fillStyle = '#606060';
	g.fillRect(0, 0, s, s);
	g.strokeStyle = '#ffffff';
	g.lineWidth = 16;
	g.beginPath();
	g.arc(s / 2, s / 2, s / 2 - 12, 0, Math.PI * 2);
	g.stroke();
	g.lineWidth = 10;
	g.strokeRect(s / 2 - s * 0.17, s / 2 - s * 0.17, s * 0.34, s * 0.34);
	g.fillStyle = '#ececec';
	g.font = `bold ${s * 0.21}px 'LXGW WenKai TC', serif`;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	const [t, b, r, l] = chars;
	if (t) g.fillText(t, s / 2, s * 0.2);
	if (b) g.fillText(b, s / 2, s * 0.8);
	if (r) g.fillText(r, s * 0.8, s / 2);
	if (l) g.fillText(l, s * 0.2, s / 2);
	if (dots)
		for (const [x, y] of [
			[0.2, 0.36],
			[0.2, 0.5],
			[0.2, 0.64],
			[0.8, 0.36],
			[0.8, 0.5],
			[0.8, 0.64],
			[0.8, 0.22]
		]) {
			g.beginPath();
			g.arc(s * x, s * y, s * 0.03, 0, Math.PI * 2);
			g.fill();
		}
	const tex = new THREE.CanvasTexture(c);
	tex.userData.owned = true;
	return tex;
}

/** One cash coin, radius `r`, lying flat (face up), its face mapped from `face`. */
function cashCoin(r: number, mat: THREE.Material): THREE.Mesh {
	const sh = new THREE.Shape();
	sh.absarc(0, 0, r, 0, Math.PI * 2, false);
	const q = r * 0.3;
	const hole = new THREE.Path();
	hole.moveTo(-q, -q);
	hole.lineTo(-q, q);
	hole.lineTo(q, q);
	hole.lineTo(q, -q);
	hole.lineTo(-q, -q);
	sh.holes.push(hole);
	const geo = new THREE.ExtrudeGeometry(sh, { depth: r * 0.1, bevelEnabled: true, bevelThickness: r * 0.03, bevelSize: r * 0.03, bevelSegments: 1, curveSegments: 32 });
	/* the face's uv from x, y so the bump sits on the coin */
	const pos = geo.getAttribute('position');
	const uv = new Float32Array(pos.count * 2);
	for (let i = 0; i < pos.count; i++) {
		uv[i * 2] = pos.getX(i) / (2 * r) + 0.5;
		uv[i * 2 + 1] = pos.getY(i) / (2 * r) + 0.5;
	}
	geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	geo.rotateX(-Math.PI / 2);
	return new THREE.Mesh(geo, mat);
}

/**
 * A string of Kaiyuan Tongbao (開元通寶), the cash coin of Tang from 621 (Old Book of Tang, treatise on
 * food and money): cast bronze, about 2.5 cm across, a square hole for the cord. Cash was counted and
 * carried strung, a thousand to a string (貫); this is a short string, laid in a curve, with a few
 * loose coins beside it.
 */
export function kaiyuanString(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-kaiyuan-string';
	const mat = mats.bronze.clone();
	mat.bumpMap = cashFace(['開', '元', '通', '寶']);
	mat.bumpScale = 2.4;
	mat.userData.owned = true;
	const r = 0.0125;
	const rand = rng(621);
	/* the string: coins stacked on edge along a gentle arc, tipped a little, a cord through them */
	const N = 46;
	const path: THREE.Vector3[] = [];
	for (let i = 0; i < N; i++) {
		const t = i / (N - 1);
		const a = -0.9 + t * 1.8;
		const R = 0.16;
		const x = Math.sin(a) * R;
		const z = (1 - Math.cos(a)) * R * 0.9 - 0.04;
		path.push(new THREE.Vector3(x, r, z));
		const coin = cashCoin(r, mat);
		coin.rotation.set(Math.PI / 2 - 0.35 + (rand() - 0.5) * 0.12, 0, 0);
		const wrap = new THREE.Group();
		wrap.position.set(x, r + 0.002, z);
		wrap.rotation.y = -a + Math.PI / 2;
		wrap.add(coin);
		g.add(wrap);
	}
	const hemp = new THREE.MeshStandardMaterial({ color: '#a8875a', roughness: 0.95 });
	hemp.userData.owned = true;
	const cord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(path[0].x - 0.03, 0.004, path[0].z + 0.02), ...path, new THREE.Vector3(path[N - 1].x + 0.03, 0.004, path[N - 1].z + 0.02)]), 80, 0.0018, 5), hemp);
	g.add(cord);
	/* a few loose, face up */
	for (let i = 0; i < 4; i++) {
		const coin = cashCoin(r, mat);
		coin.position.set(-0.05 + i * 0.032 + (rand() - 0.5) * 0.008, 0.0012, 0.1 + (rand() - 0.5) * 0.02);
		coin.rotation.y = rand() * 0.6;
		g.add(coin);
	}
	return g;
}

/**
 * A Tang silver ingot (銀鋌): a long flat bar of silver, waisted a little, its weight and the paying
 * office cut into the face. Bars like it come from the Tang hoards of Xi'an (Hejiacun and others);
 * silver went by weight, in the great payments (tribute, salaries, the state's purchases), while the
 * markets used bronze cash. Three bars, one standing on its edge to show the cut writing.
 */
export function tangSilverIngots(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-tang-silver';
	const L = 0.3;
	const bar = (): THREE.BufferGeometry => {
		const top: [number, number][] = [];
		for (let i = 0; i <= 16; i++) {
			const t = i / 16;
			top.push([-L / 2 + t * L, 0.03 + 0.006 * Math.pow(Math.abs(t - 0.5) * 2, 2)]);
		}
		const lower = top.map(([x, y]): [number, number] => [x, -y]).reverse();
		const geo = edgedPlate(poly([...top, ...lower]), 0.012, 0.003, 4);
		geo.rotateX(-Math.PI / 2);
		return geo;
	};
	const writ = document.createElement('canvas');
	writ.width = 512;
	writ.height = 128;
	const w = writ.getContext('2d')!;
	w.fillStyle = '#7a7a7a';
	w.fillRect(0, 0, 512, 128);
	w.fillStyle = '#4a4a4a';
	w.font = `600 46px 'LXGW WenKai TC', serif`;
	w.textBaseline = 'middle';
	w.fillText('銀壹鋌 伍拾兩', 40, 64);
	const tex = new THREE.CanvasTexture(writ);
	tex.userData.owned = true;
	const silver = mats.silver.clone();
	silver.bumpMap = tex;
	silver.bumpScale = 1.6;
	silver.userData.owned = true;
	const plate = bar();
	/* uv over the face, so the cut writing lies along the bar */
	const pos = plate.getAttribute('position');
	const uv = new Float32Array(pos.count * 2);
	for (let i = 0; i < pos.count; i++) {
		uv[i * 2] = pos.getX(i) / L + 0.5;
		uv[i * 2 + 1] = 0.5 - pos.getZ(i) / 0.07;
	}
	plate.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	const a = mesh(plate, silver, 0, 0.007, 0.05);
	const b = mesh(plate.clone(), silver, 0.012, 0.021, 0.045);
	b.rotation.y = 0.06;
	const c = mesh(plate.clone(), silver, 0, 0.04, -0.035);
	c.rotation.x = Math.PI / 2 - 0.2;
	g.add(a, b, c);
	return g;
}

/**
 * Fuhonsen (富本錢), the first cast coins of Yamato, from the mint dug at Asuka-ike (1998), struck about
 * 683, when Tenmu's court ordered bronze coin used (Nihon Shoki, 683). Copper with antimony; 富 above,
 * 本 below, and seven dots in the side fields, the seven luminaries. A small heap, as from the workshop.
 */
export function fuhonsen(mats: RelicMats): THREE.Group {
	const g = new THREE.Group();
	g.name = 'crown-fuhonsen';
	const mat = mats.bronze.clone();
	mat.color.set('#a5764a');
	mat.bumpMap = cashFace(['富', '本', '', ''], true);
	mat.bumpScale = 2.4;
	mat.userData.owned = true;
	const r = 0.0122;
	const rand = rng(683);
	for (let i = 0; i < 11; i++) {
		const coin = cashCoin(r, mat);
		const ring = i < 6 ? 0.03 : 0.012;
		const a = (i / 6) * Math.PI * 2 + rand();
		coin.position.set(Math.cos(a) * ring * (0.6 + rand() * 0.6), 0.001 + (i < 6 ? 0 : 0.004 + (i - 6) * 0.004), Math.sin(a) * ring * (0.6 + rand() * 0.6));
		coin.rotation.set((rand() - 0.5) * 0.25, rand() * 6.28, (rand() - 0.5) * 0.25);
		g.add(coin);
	}
	return g;
}
