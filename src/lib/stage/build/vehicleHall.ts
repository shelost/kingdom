import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import { buildHall, type ExhibitSpec, type HallSpec, hallNames, type HallEntry } from './hall';
import { stoneLantern } from './kit';
import type { HallGrounds } from './hall';
import { fiveDragonChariot } from './relicHeaven';
import { boatModel, type BoatKind, type ShipState } from './boats';
import type { Dress } from './people';
import type { RigUniforms } from './rig';
import { figureGeometry } from './people';
import { swapGlb } from '../glbSwap';

/**
 * The hall of vehicles: the gods' cars and boats, and the ships of every kingdom on the sea, each at
 * true size afloat on a river, so a reader sees a Yamato boat beside a Tang tower ship and knows why
 * Baekje's allies lost at the White River. The ships are the fleets' own models (`boats.ts`), cut to
 * the canon's boards and sizes (the world’s look/canon.json → ships); the hall is `hall.ts`.
 */

/** The flags on the ships wave on this clock. */
const RIG: RigUniforms = { time: { value: 0 }, show: { value: 1 } };

/** What every ship in the hall is told: with the stage's wind off, the sails come down on their booms. */
export const SHIPS: ShipState = { furl: { value: 0 } };

/** One ship of the fleets as a hall piece, afloat: its waterline is the piece's own y 0. */
function ship(kind: BoatKind, dress: Dress, row = false): () => THREE.Group {
	return () => boatModel(kind, dress, RIG, { row, afloat: true, state: SHIPS });
}

/**
 * The gaema, Goguryeo's armoured warhorse, from Blender (scripts/blender/gaema-horse.py): the horse alone
 * in its bard, true size, head to +z. Until it loads, the stage's own armoured rider stands in for it.
 */
function gaemaHorse(): THREE.Group {
	const g = new THREE.Group();
	const stand = new THREE.Mesh(figureGeometry('cavalry', 'goguryeo', { still: true }), new THREE.MeshStandardMaterial({ color: '#3a3430', roughness: 0.8 }));
	stand.castShadow = true;
	g.add(stand);
	return swapGlb(g, '/models/vehicles/gaema-horse.glb');
}

/** How high over the water the gods' car rides, metres to its floor. */
const SKY = 11;

let cloudMat: THREE.MeshStandardMaterial | null = null;
/**
 * A car of the sky on its own small cloud: soft white puffs under and round its wheels, so it reads as
 * riding the air and not hung on a wire. INVENTION of the stage; the musok paintings carry gods on clouds.
 */
function onCloud(car: THREE.Group): THREE.Group {
	const g = new THREE.Group();
	g.add(car);
	const box = new THREE.Box3().setFromObject(car);
	const size = box.getSize(new THREE.Vector3());
	const mat = (cloudMat ??= new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 1, emissive: '#e8eef5', emissiveIntensity: 0.18 }));
	const puff = new THREE.IcosahedronGeometry(1, 3);
	let seed = 11;
	const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const n = 16;
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2 + rand() * 0.4;
		const rx = size.x * (0.35 + rand() * 0.35);
		const rz = size.z * (0.35 + rand() * 0.35);
		const r = 0.45 + rand() * 0.5;
		const m = new THREE.Mesh(puff, mat);
		m.scale.set(r * 1.5, r * 0.75, r * 1.3);
		m.position.set((box.min.x + box.max.x) / 2 + Math.cos(a) * rx, box.min.y + r * 0.1, (box.min.z + box.max.z) / 2 + Math.sin(a) * rz);
		g.add(m);
	}
	for (let i = 0; i < 5; i++) {
		const m = new THREE.Mesh(puff, mat);
		const r = 0.8 + rand() * 0.4;
		m.scale.set(r * 1.6, r * 0.6, r * 1.4);
		m.position.set((box.min.x + box.max.x) / 2 + (rand() - 0.5) * size.x * 0.6, box.min.y - 0.25, (box.min.z + box.max.z) / 2 + (rand() - 0.5) * size.z * 0.6);
		g.add(m);
	}
	return g;
}

/** The river the hall's ships ride, bank to bank across the rows (metres, +z the near bank). */
const RIVER = { front: 18, back: -150 };

/**
 * Both banks of the river: willows leaning over the water and pines behind them, stone lanterns at the
 * head of the jetty, so the ships ride a living river as the fleets did on the Geum and the Daedong.
 */
function riverBanks(o: HallGrounds): void {
	const { b, forest } = o;
	let seed = 7;
	const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	for (let x = -190; x <= 190; x += 6 + rand() * 4) {
		// the near bank stays open in front of the visitor, so the willows there stand only off to the sides
		if (Math.abs(x) > 95) forest.add('willow', x, 0.4, RIVER.front + 2.5 + rand() * 3, 6 + rand() * 3);
		forest.add('willow', x + 3, 0.4, RIVER.back - 2.5 - rand() * 3, 6 + rand() * 3);
		if (Math.abs(x) > 95 && rand() < 0.6) forest.add('pine', x + 2, 0.6, RIVER.front + 10 + rand() * 8, 9 + rand() * 4);
		if (rand() < 0.7) forest.add(rand() < 0.5 ? 'pine' : 'zelkova', x + 1, 0.8, RIVER.back - 10 - rand() * 12, 10 + rand() * 5);
	}
	const jx = -85 + 0.5;
	for (const sx of [-1, 1]) stoneLantern(b, jx + sx * 2.6, 0.35, RIVER.front + 4);
}

/**
 * Bari's Soul Dragon Boat, the Banya Yongseon (반야용선, 般若龍船): the ship of wisdom that carries the
 * dead over the sea of suffering to the other shore. RECORD of the image: Korean temple paintings
 * and the musok songs of Princess Bari both give the dead a dragon ship; its form here is the
 * chronicle's. A black-lacquered hull with a gold gunwale, the prow a dragon's neck and head and the
 * stern its tail curling up; a red pavilion amidships under a green-tiled hip roof, lotus lanterns
 * hung at its eaves, and streamers in the five colours. About 14 m long.
 */
function banyaYongseon(): THREE.Group {
	const g = new THREE.Group();
	const mat = (color: string, o: THREE.MeshStandardMaterialParameters = {}) => {
		const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
		m.userData.owned = true;
		return m;
	};
	const lacquer = mat('#1d1b2a', { roughness: 0.28 });
	const gold = mat('#d9ab45', { roughness: 0.32, metalness: 0.75 });
	const scale = mat('#2f6b52', { roughness: 0.4, metalness: 0.25 });
	const red = mat('#a3231e', { roughness: 0.5 });
	const tile = mat('#2b5b4a', { roughness: 0.6 });
	const deckMat = mat('#6a4a2e', { roughness: 0.85 });
	const lotus = mat('#f3b8c4', { roughness: 0.6, emissive: new THREE.Color('#ff9ab0'), emissiveIntensity: 0.35 });
	const add = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0): THREE.Mesh => {
		const mesh = new THREE.Mesh(geo, m);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		mesh.receiveShadow = true;
		g.add(mesh);
		return mesh;
	};
	const L = 14;
	const B = 3.4;
	const D = 1.5;
	// the hull: the lower half of a long ellipsoid, flattened under the keel so it sits on the cradles
	const hullGeo = new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
	const pos = hullGeo.attributes.position;
	for (let i = 0; i < pos.count; i++) pos.setY(i, Math.max(pos.getY(i), -0.82));
	hullGeo.computeVertexNormals();
	const hull = add(hullGeo, lacquer, 0, D, 0);
	hull.scale.set(L / 2, D, B / 2);
	// the gunwale and the deck
	const rim = add(new THREE.TorusGeometry(1, 0.045, 8, 64), gold, 0, D, 0);
	rim.rotation.x = Math.PI / 2;
	rim.scale.set(L / 2, B / 2, 1);
	const deck = add(new THREE.CircleGeometry(1, 48), deckMat, 0, D - 0.06, 0);
	deck.rotation.x = -Math.PI / 2;
	deck.scale.set(L / 2 - 0.15, B / 2 - 0.12, 1);
	// a band of gold cloud scrolls along each side, below the rim
	for (const s of [1, -1]) {
		const band = add(new THREE.TorusGeometry(1, 0.025, 6, 64, Math.PI * 0.7), gold, 0, D - 0.32, 0);
		band.rotation.x = Math.PI / 2;
		band.rotation.z = s > 0 ? Math.PI * 0.15 : Math.PI * 1.15;
		band.scale.set(L / 2 - 0.1, B / 2 - 0.05, 1);
	}

	// the dragon: its neck rises off the bow in an S and the head looks forward and a little down
	const neck = new THREE.CatmullRomCurve3([
		new THREE.Vector3(L / 2 - 0.9, D - 0.2, 0),
		new THREE.Vector3(L / 2 + 0.2, D + 0.6, 0),
		new THREE.Vector3(L / 2 + 0.4, D + 1.9, 0),
		new THREE.Vector3(L / 2 + 0.05, D + 3.0, 0),
		new THREE.Vector3(L / 2 + 0.5, D + 3.7, 0)
	]);
	const neckGeo = new THREE.TubeGeometry(neck, 40, 0.34, 12, false);
	{
		// thicker at the root than under the jaw
		const p = neckGeo.attributes.position;
		const c = new THREE.Vector3();
		for (let i = 0; i < p.count; i++) {
			const ring = Math.floor(i / 13) / 40;
			neck.getPointAt(Math.min(1, ring), c);
			const k = 1.35 - ring * 0.6;
			p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
		}
		neckGeo.computeVertexNormals();
	}
	add(neckGeo, scale);
	// a gold crest of spines down the back of the neck
	for (let i = 0; i < 9; i++) {
		const t = 0.12 + i * 0.09;
		const p = neck.getPointAt(t);
		const tan = neck.getTangentAt(t);
		const fin = add(new THREE.ConeGeometry(0.1, 0.42 - i * 0.02, 4), gold, p.x - tan.y * 0.32, p.y + tan.x * 0.32, 0);
		fin.rotation.z = Math.atan2(tan.x, -tan.y) * -1 + Math.PI / 2 - 0.4;
	}
	// the head: a long snout, the jaw open on a pearl, horns swept back, whiskers trailing
	const hx = L / 2 + 0.6;
	const hy = D + 3.8;
	const skull = add(new THREE.SphereGeometry(0.5, 20, 14), scale, hx, hy, 0);
	skull.scale.set(1.1, 0.8, 0.85);
	const snout = add(new THREE.BoxGeometry(0.9, 0.34, 0.5), scale, hx + 0.65, hy - 0.06, 0);
	snout.rotation.z = -0.12;
	const jaw = add(new THREE.BoxGeometry(0.8, 0.14, 0.44), scale, hx + 0.55, hy - 0.42, 0);
	jaw.rotation.z = -0.38;
	add(new THREE.SphereGeometry(0.15, 16, 12), mat('#f4efe2', { roughness: 0.15, emissive: new THREE.Color('#bfe6ff'), emissiveIntensity: 0.6 }), hx + 0.85, hy - 0.32, 0);
	for (const s of [1, -1]) {
		add(new THREE.SphereGeometry(0.08, 10, 8), gold, hx + 0.25, hy + 0.14, s * 0.33);
		const horn = add(new THREE.ConeGeometry(0.07, 0.9, 8), gold, hx - 0.35, hy + 0.5, s * 0.22);
		horn.rotation.set(s * 0.25, 0, 0.95);
		const whisker = new THREE.CatmullRomCurve3([
			new THREE.Vector3(hx + 0.95, hy - 0.05, s * 0.2),
			new THREE.Vector3(hx + 0.6, hy - 0.3, s * 0.7),
			new THREE.Vector3(hx - 0.2, hy - 0.5, s * 0.9),
			new THREE.Vector3(hx - 0.9, hy - 0.2, s * 1.0)
		]);
		add(new THREE.TubeGeometry(whisker, 16, 0.025, 5, false), gold);
	}
	// the tail curls up off the stern and over, thinning to a gold flame
	const tail = new THREE.CatmullRomCurve3([
		new THREE.Vector3(-L / 2 + 0.8, D - 0.1, 0),
		new THREE.Vector3(-L / 2 - 0.3, D + 0.9, 0),
		new THREE.Vector3(-L / 2 - 0.4, D + 2.2, 0),
		new THREE.Vector3(-L / 2 + 0.4, D + 2.8, 0),
		new THREE.Vector3(-L / 2 + 0.7, D + 2.2, 0)
	]);
	const tailGeo = new THREE.TubeGeometry(tail, 40, 0.3, 10, false);
	{
		const p = tailGeo.attributes.position;
		const c = new THREE.Vector3();
		for (let i = 0; i < p.count; i++) {
			const ring = Math.floor(i / 11) / 40;
			tail.getPointAt(Math.min(1, ring), c);
			const k = 1.2 - ring * 1.05;
			p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
		}
		tailGeo.computeVertexNormals();
	}
	add(tailGeo, scale);
	const flame = add(new THREE.ConeGeometry(0.22, 0.8, 10), gold, -L / 2 + 0.75, D + 1.85, 0);
	flame.rotation.z = Math.PI;

	// the pavilion amidships: four red pillars, a dancheong lintel, a green hip roof with upturned eaves
	const px = -0.6;
	const ph = 2.4;
	for (const sx of [1, -1])
		for (const sz of [1, -1]) add(new THREE.CylinderGeometry(0.1, 0.11, ph, 12), red, px + sx * 1.6, D + ph / 2, sz * 0.95);
	add(new THREE.BoxGeometry(3.5, 0.22, 2.2), mat('#2f7a6a'), px, D + ph, 0);
	add(new THREE.BoxGeometry(3.52, 0.06, 2.22), red, px, D + ph - 0.14, 0);
	// a four-sided cone turned square to the hull first, then stretched: a hip roof 4.4 m by 2.9 m
	const roof = add(new THREE.ConeGeometry(Math.SQRT2, 1.1, 4, 1).rotateY(Math.PI / 4), tile, px, D + ph + 0.66, 0);
	roof.scale.set(2.2, 1, 1.45);
	add(new THREE.SphereGeometry(0.12, 12, 10), gold, px, D + ph + 1.15, 0);
	// a seat for the souls under it: a low dais with a gold rail
	add(new THREE.BoxGeometry(2.8, 0.3, 1.5), red, px, D + 0.15, 0);
	// lotus lanterns at the four eaves, and two more along each rail
	const lantern = (x: number, y: number, z: number) => {
		const l = add(new THREE.SphereGeometry(0.2, 12, 10), lotus, x, y, z);
		l.scale.set(1, 0.82, 1);
		add(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), gold, x, y + 0.3, z);
	};
	for (const sx of [1, -1]) for (const sz of [1, -1]) lantern(px + sx * 1.75, D + ph - 0.5, sz * 1.1);
	for (const x of [2.8, 4.4, -3.6, -4.8]) for (const sz of [1, -1]) lantern(x, D + 0.55, sz * (B / 2 - 0.35) * Math.sqrt(1 - (x / (L / 2)) ** 2));
	// a mast behind the pavilion, and the five-colour streamers down it
	add(new THREE.CylinderGeometry(0.08, 0.1, 6.2, 10), red, -3.2, D + 3.1, 0);
	add(new THREE.SphereGeometry(0.16, 12, 10), gold, -3.2, D + 6.3, 0);
	['#2f6db8', '#c2361f', '#d9a826', '#ece6d6', '#22201f'].forEach((c, i) => {
		const streamer = add(new THREE.PlaneGeometry(0.22, 3.4 - i * 0.25), mat(c, { side: THREE.DoubleSide, roughness: 0.8 }), -3.2 - 0.25 - i * 0.02, D + 4.4 - i * 0.12, (i - 2) * 0.16);
		streamer.rotation.set(0, Math.PI / 2, -0.35 - i * 0.06);
	});
	// Blender's boat (scripts/blender/banya-yongseon.py) in the same frame, once it loads
	return swapGlb(g, '/models/vehicles/banya-yongseon.glb');
}

/**
 * The Goguryeo ox-cart (우차, 牛車) with its ox, from Blender (scripts/blender/ox-cart.py): true size, the
 * wheels on y 0 and the ox to +z. Nothing in code builds one, so an unseen box of its size holds its place
 * in the row until the model arrives.
 */
function oxCart(): THREE.Group {
	const g = new THREE.Group();
	const hold = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.5, 5.5).translate(0, 1.25, 1.35), new THREE.MeshBasicMaterial({ visible: false }));
	hold.userData.owned = true;
	g.add(hold);
	return swapGlb(g, '/models/vehicles/ox-cart.glb');
}

const EXHIBITS: ExhibitSpec[] = [
	/* -------------------------------------------------- the gods' vehicles */
	{
		id: 'five-dragon-chariot',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'dock',
		rank: 0,
		en: 'Five-Dragon Chariot of Haemosu',
		ko: '해모수의 오룡거 (五龍車)',
		status: 'fictional',
		date: 'The founding myth',
		size: 'The car about 3.3 m long and 2.6 m over the wheels; two wheels 1.4 m high, the breastwork 2.3 m over the ground',
		where: 'Samguk Yusa, Northern Buyeo: the Lord of Heaven came down at Heulseunggol riding a chariot of five dragons (乘五龍車). Yi Gyubo’s Lay of King Dongmyeong (1193), from the lost Old History of the Three Kingdoms: he came down every morning with a hundred followers on white swans and went back up at evening. The records give no form; this one is the chronicle’s board',
		note: 'The car alone, as it rides the air over the river: white lacquer and gold, high in front and open at the back, on two many-spoked wheels. The five dragons are carved into the breastwork, their heads in relief across its face; gold rings, scroll bands and cloud windows run along its sides, and ribbons stream from the back. White is Buyeo’s colour.',
		look: ['White lacquer and gold, on two great wheels', 'Five dragon heads carved across the breastwork', 'Cloud windows and gold ribbons down the sides'],
		story: 'The sun’s car. Haemosu drives it every day of his life and stops it exactly once, at the Amnok, for Yuhwa. Founding myths belong to no one kingdom, so it stands with the myths.',
		board: '/obj_haemosu_chariot.png',
		yaw: 0.7,
		// the sun's car does not swim: it rides the air high over the river, on its own cloud
		seat: SKY,
		make: (m) => onCloud(fiveDragonChariot(m))
	},
	{
		id: 'banya-yongseon',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'dock',
		rank: 1,
		en: 'The Soul Dragon Boat of Bari',
		ko: '바리공주의 반야용선 (般若龍船)',
		status: 'fictional',
		date: 'The song of Princess Bari; the temple paintings of the dragon ship',
		size: 'About 14 m from tail to snout; the dragon’s head 5 m over the cradles',
		where: 'RECORD of the image: the dragon ship of wisdom that ferries the dead to the Pure Land is painted on Korean temple walls (the outer wall of Tongdosa’s Geungnak-jeon is the best known) and sung in the musok rites for the dead, where Bari, the abandoned princess who brought back the water of life, leads the dead on their way. Its form here is the chronicle’s',
		note: 'A black-lacquered hull with a gold gunwale. The prow is a dragon: its scaled neck rises off the bow in an S, the jaw open on a pale pearl, gold horns swept back and whiskers trailing; the stern is its tail, curling up and over into a gold flame. Amidships a red pavilion under a green hip roof shelters a low dais for the souls, lotus lanterns hang at its eaves and along the rails, and five streamers in the five colours run down the mast behind it.',
		look: ['The dragon is the ship: head at the bow, tail at the stern', 'Lotus lanterns, lit pink, at the eaves and the rails', 'Five streamers: blue, red, yellow, white, black'],
		story: 'Bari’s boat. Where it goes, land and sky turn to water under it, so she can carry the dead anywhere: over the sea of suffering, over the fields, through the air.',
		yaw: 0.6,
		// its keel 0.27 m under the model's floor; it draws seventy centimetres
		seat: -0.97,
		make: banyaYongseon
	},
	/* -------------------------------------------------- the kingdoms' ships */
	{
		id: 'ship-tang-tower',
		nation: 'tang',
		category: 'war',
		mount: 'dock',
		rank: 0,
		en: 'Tang tower ship (louchuan)',
		ko: '당 누선 (樓船)',
		status: 'recorded',
		date: '7th century; the type is Han',
		size: '54 m long, 13 m in the beam; three fighting storeys, the top deck 12 m over the water; several hundred men',
		where: 'RECORD: Du You’s Tongdian (801) lists the tower ship (樓船) first among Tang warships: three storeys built on the deck, with parapets and fighting screens, flags set up, crossbow windows and spear holes cut, stone-throwers, stones and molten iron carried, “in form like a walled fort”. The Book of Sui gives Yang Su’s great ships of the 580s five decks and 800 men. Su Dingfang’s fleet of 660 crossed to Baekje in such ships. INVENTION: no hull survives and no text gives a length; 54 m is the chronicle’s reading of what three storeys and several hundred men need',
		note: 'By far the largest ship on any sea in the chronicle, twice the length of Baekje’s finest and seven times its bulk: a broad dark barge of a hull with a vermilion top strake and eighteen oars a side worked through ports, and on it a fort. Three storeys of plank wall, each set in from the one below, every one with crossbow windows under propped shutters, spear holes between them and a crenellated parapet round the deck above. On the top deck stand the commander’s tiled hall, the drum and a stone-thrower with its pile of shot; flags fly from every corner. Three masts of deep red battened sails.',
		look: ['Three fighting storeys, each with its parapet', 'Crossbow windows and spear holes in every wall', 'A stone-thrower and a tiled hall on the top deck', 'A man on its deck is a thirtieth of its length'],
		board: '/ship_tang.png',
		yaw: 0.5,
		make: ship('tangTower', 'tang')
	},
	{
		id: 'ship-tang',
		nation: 'tang',
		category: 'war',
		mount: 'dock',
		rank: 1,
		en: 'Tang junk',
		ko: '당 전선',
		status: 'recorded',
		date: '7th century',
		size: '32 m long, 8 m in the beam; about a hundred and fifty men',
		where: 'RECORD: the Tongdian’s fighting ship (鬥艦): a parapet three feet high on the bulwark with the oar holes under it, and five feet inboard a raised deck level with that parapet, carrying a second parapet, so the men fight in two ranks. The flat-floored, bulkheaded hull is that of the Tang ship found at Rugao. INVENTION: the size, set between the tower ship and the Samhan hulls',
		note: 'The ordinary Tang ship of the line, and still longer than anything the Samhan built: flat-floored and transom-ended, a crenellated parapet all along the bulwark over ten oars a side, and amidships one fighting storey with its own parapet, a drum on its deck. A small tiled house for the helmsman at the stern. Two masts of red battened lug sails.',
		look: ['A parapet on the bulwark, a second on the fighting deck', 'Battened lug sails, red', 'A transom stern, not a pointed one'],
		board: '/ship_tang.png',
		yaw: 0.5,
		make: ship('tang', 'tang')
	},
	{
		id: 'ship-goguryeo',
		nation: 'goguryeo',
		category: 'war',
		mount: 'dock',
		rank: 0,
		en: 'Goguryeo warship',
		ko: '고구려 전선',
		status: 'placed',
		date: '5th–7th century',
		size: '25 m long, 6 m in the beam; about sixty men',
		where: 'Goguryeo’s navy is in the record (Gwanggaeto’s stele: the king led a fleet against Baekje in 396), its ships are not. Flat-bottomed like every Korean hull that survives; the rest is the canon’s board',
		note: 'A long hull of dark oiled timber, its sides sweeping up to a tall stern and a raked bow, a black top strake under a red rail, round hide shields hung along it over ten oars a side. At the stern, on a raised after deck, one storey of castle: a hall of dark red posts and lattice under grey tile, gilt chimi on its ridge. Two masts of tall brown sails of woven mat, a dozen battens across the main, red banners at the stern.',
		look: ['One storey of castle aft, red posts under grey tile', 'Shields along the rail, red and black', 'Two masts, cream sails'],
		board: '/ship_goguryeo.png',
		yaw: 0.5,
		make: ship('goguryeo', 'goguryeo', true)
	},
	{
		id: 'gaema',
		nation: 'goguryeo',
		category: 'land',
		// a horse stands on land: the hall walks it up onto the near bank
		mount: 'ground',
		rank: 1,
		en: 'Gaema, the armoured warhorse',
		ko: '고구려 개마 (鎧馬)',
		status: 'recorded',
		date: '4th–7th century',
		size: 'About 1.35 m at the withers',
		where: 'RECORD: the armoured horses of the Goguryeo tomb murals (Anak tomb 3, 357; Samsilchong; Ssangyeongchong), and the horse armour and chamfrons dug from the Gaya mounds at Okjeon and Haman. The fit of each plate is a READING of both',
		note: 'A small, deep-chested steppe horse armoured from ears to hocks: an iron chamfron over the face, a crinet of long plates down the neck, and a bard of lamellae laced in rows that hangs to the knees. A high-fronted saddle, and a holder rising behind it for the rider’s plume.',
		look: ['Iron plates from the ears to the knees', 'A chamfron over the face', 'The rider sat on it with a lance more than three metres long'],
		story: 'The gaema musa, the armoured horseman on the armoured horse, was Goguryeo’s hammer: the murals show them riding in column for two hundred years.',
		board: '/ref_gaemamusa.png',
		yaw: 0.7,
		make: gaemaHorse
	},
	{
		id: 'ox-cart',
		nation: 'goguryeo',
		category: 'land',
		// a cart stands on land, beside the gaema on the near bank
		mount: 'ground',
		rank: 2,
		en: 'Ox-cart',
		ko: '고구려 우차 (牛車)',
		status: 'recorded',
		date: '4th–7th century',
		size: 'Wheels 1.5 m high; 5.4 m from the ox’s nose to the back of the roof',
		where: 'RECORD: ox-carts stand in the stables and roll in the processions of the Goguryeo tomb murals: Anak tomb 3 (357), Deokheung-ri (408), Ssangyeongchong, Muyongchong and Yaksu-ri. Silla and Gaya cart-shaped stoneware shows the same two wheels, boarded box and paired shafts; iron axle caps and linchpins come from Goguryeo forts (Achasan, Guui-dong). READING: the sizes, against the figures beside them in the murals, and sixteen spokes after Deokheung-ri. INVENTION: the colours, the window lattice and the floor mat',
		note: 'How a noble household travelled: a box body on two tall wheels of sixteen spokes, under a barrel roof that overhangs far in front, red curtains at the windows and the door, a black-lacquered frame, and two long shafts to a yoke on one yellow-brown ox.',
		look: ['Two tall wheels of many spokes', 'A barrel roof reaching far over the ox', 'One ox at the yoke, not a horse'],
		story: 'The murals put the lady of the house in the ox-cart and the lord on horseback beside it: the cart is the household on the move, slow and stately.',
		yaw: 0.7,
		make: oxCart
	},
	{
		id: 'ship-baekje',
		nation: 'baekje',
		category: 'sea',
		mount: 'dock',
		rank: 0,
		en: 'Baekje sea-going ship',
		ko: '백제 배',
		status: 'placed',
		date: '4th–7th century',
		size: '28 m long, 6.8 m in the beam; about eighty men, rowers among them',
		where: 'RECORD: Baekje’s ships carried monks, builders, scribes and the Seven-Branched Sword to Yamato (Nihon Shoki), and Baekje kept the sea lane to the Southern Dynasties open for two centuries. The Nihon Shoki names “Baekje ships” (百濟舶) as a type Yamato had built for itself, under Hakuchi 1 (650); that entry is from memory and not yet checked against the text. No Baekje hull survives. The flat floor and square transoms are those of every Korean hull dug up, from the 8th-century Yeongheungdo wreck on. INVENTION: the size, and every ornament: the phoenix is the one that crowns the Gilt-bronze Incense Burner of Baekje (Neungsan-ri), the lotus roundels are those of Baekje roof tiles, the chimi those of its halls',
		note: 'The finest ship on the southern sea and the largest of Samhan’s: a deep hull of warm oiled timber 28 m long, flat-floored and square-ended, its sides sweeping up to the highest stern and prow of the Samhan’s ships. A gilt phoenix stands on a carved post over the bow. Down both sides a vermilion band carries gilt lotus roundels under a red rail on gilt posts. Aft, on a raised after deck, stands a one-storey red pavilion, lattice-walled, under grey tile with gilt chimi on its ridge, a balustraded veranda round it and lotus lanterns at its eaves; forward of it a gilt parasol shades the envoys’ dais. Two great sails of ochre-dyed woven mat (황포돛) ribbed with fifteen battens, a yellow foresail, yellow pennants at the mastheads, yellow banners at the stern, and oars out for the harbours.',
		look: ['A gilt phoenix over the bow', 'Gilt lotus roundels on a vermilion band', 'One storey of pavilion aft, gilt chimi on its ridge', 'A gilt parasol over the envoys'],
		board: '/ship_baekje.png',
		yaw: 0.5,
		make: ship('baekje', 'baekje')
	},
	{
		id: 'ship-silla',
		nation: 'silla',
		category: 'sea',
		mount: 'dock',
		rank: 0,
		en: 'Silla ship',
		ko: '신라 배',
		status: 'placed',
		date: '6th–8th century',
		size: '20 m long, 5 m in the beam; forty to fifty men',
		where: 'Silla’s ships to Tang left from Danghang (Samguk Sagi); the hull is the flat-bottomed Korean type of the Yeongheungdo wreck. The rest is the canon’s board',
		note: 'A plain, broad, flat-bottomed hull of dark oiled timber, its sides swept up to a high stern under a blue rail, a low tiled cabin between two masts of tan woven-mat sails ribbed with battens, bales of cargo on the foredeck and a blue Silla pennant. Smaller and lighter than the Goguryeo and Tang warships.',
		look: ['Broad and plain, a low cabin', 'Two masts of square cream sails', 'A blue pennant'],
		board: '/ship_silla.png',
		yaw: 0.5,
		make: ship('silla', 'silla')
	},
	{
		id: 'ship-ayuta',
		unique: true,
		nation: 'gaya',
		category: 'sea',
		mount: 'dock',
		rank: 0,
		en: 'Heo Hwang-ok’s Ayuta ship',
		ko: '허황옥의 아유타 배',
		status: 'fictional',
		date: 'The founding of Gaya, 48 by the legend',
		size: '18 m long, 4.4 m in the beam',
		where: 'Samguk Yusa, Garak-guk gi: the princess of Ayuta came over the sea to Suro under a red sail, with a red flag flying, and (book 3) with a stone pagoda aboard to still the waves. The hull is India’s of her age: sewn planks (the Periplus, 1st century), two masts (the Satavahana ship coins, 2nd century), high ends and steering oars (Ajanta, cave 2). The ornament is ours, after Sanchi and Amaravati',
		note: 'The only red sail on the southern sea, and the only foreign hull in the hall: an Indian ship, double-ended, its teak planks sewn edge to edge with coir cord and no nail in them. A gilt makara rears at the stem; the sheer strakes are vermilion with gilt lotus medallions; a stupa railing runs round the deck; the cabin is a barrel-vaulted hall with horseshoe gables; the white parasol of a king’s daughter stands over her seat. Two masts carry tall crimson sails, two steering oars hang at the quarters, and the Pasa stone pagoda rides the foredeck.',
		look: ['Sewn teak planks, a gilt makara at the stem', 'Two crimson sails, as the legend gives the colour', 'A white parasol over the princess, the stone pagoda forward'],
		board: '/ship_ayuta.png',
		yaw: 0.5,
		make: ship('ayuta', 'gaya')
	},
	{
		id: 'ship-tamla',
		nation: 'tamla',
		category: 'sea',
		mount: 'dock',
		rank: 0,
		en: 'Tamla island boat',
		ko: '탐라 배',
		status: 'placed',
		date: '5th–7th century',
		size: '10 m long; a dozen men',
		where: 'Tamla sent envoys to Baekje, Silla, Tang and Yamato (Samguk Sagi, Nihon Shoki); the boat is the canon’s board',
		note: 'A small single-mast island boat of weathered brown timber, flat-floored, its ends lifting, under one woven-mat lug sail.',
		board: '/ship_tamla.png',
		yaw: 0.5,
		make: ship('tamla', 'tamla')
	},
	{
		id: 'ship-teu',
		nation: 'tamla',
		category: 'craft',
		mount: 'dock',
		rank: 1,
		en: 'Teu, the Jeju log raft',
		ko: '테우',
		status: 'recorded',
		date: 'Still built on Jeju',
		size: 'About 5 m long, 2.6 m wide',
		where: 'The teu is Jeju’s own: logs of Korean pine pegged side by side, still made for the island’s festivals',
		note: 'Nine logs of fir pegged side by side under three cross-yokes, the thick butts at the stern and the tops drawn together and lifting at the bow; a raised bench aft for working the net, tholes for the sculling oar, the divers’ gourd floats, a short mast and a small mat sail. It rides over the reef where a hull would break.',
		yaw: 0.5,
		make: ship('teu', 'tamla')
	},
	{
		id: 'ship-yamato',
		nation: 'yamato',
		category: 'sea',
		mount: 'dock',
		rank: 0,
		en: 'Yamato ship',
		ko: '왜 배',
		status: 'placed',
		date: '7th century',
		size: '15 m long, 3 m in the beam; ten to thirty men rowing',
		where: 'Yamato sent its fleet to Baekje’s aid and lost it at the White River in 663 (Nihon Shoki, Old Book of Tang). The white hull is the canon’s board',
		note: 'Long, low and painted white, with a red band under the gunwale: two masts of pale yellow battened sails and an open oared deck, the gunwale only knee-to-waist high over the water. A Tang hull towers over it like a wall.',
		look: ['Painted white, a red band at the rail', 'Rowers standing at an open deck', 'Low enough to step aboard from the water'],
		board: '/ship_yamato.png',
		yaw: 0.5,
		make: ship('yamato', 'yamato', true)
	}
];

const BY_ID = new Map(EXHIBITS.map((e) => [e.id, e]));

/** A piece of this hall by id, for the wiki's cards; throws when there is none. */
export function vehicle(id: string): ExhibitSpec {
	const ex = BY_ID.get(id);
	if (!ex) throw new Error(`No vehicle '${id}'`);
	return ex;
}

const VEHICLES: HallSpec = {
	id: 'vehicles',
	exhibits: EXHIBITS,
	sign: { en: 'Vehicles', ko: '탈것' },
	categories: {
		war: { en: 'Warships', ko: '전선', floor: '#22262c' },
		sea: { en: 'Sea-going Ships', ko: '바다 배', sign: { en: 'Ships', ko: '배' }, floor: '#232a2e' },
		land: { en: 'Horses and Carts', ko: '말과 수레', sign: { en: 'Land', ko: '뭍' }, floor: '#2b2722' },
		craft: { en: 'Rafts and River Craft', ko: '뗏목·강배', sign: { en: 'Craft', ko: '강배' }, floor: '#2a2822' },
		// the gods' at the back, behind every kingdom's hulls
		gods: { en: 'The Gods’ Vehicles', ko: '신들의 탈것', sign: { en: 'Gods', ko: '신' }, floor: '#26232c' },
	},
	// each sea's ships by their kingdom; Tang's hulls stand beside the peninsula's so the sizes compare, and the gods' at the back
	nationRows: [['goguryeo', 'baekje', 'silla'], ['gaya', 'tamla', 'yamato'], ['tang'], ['myth']],
	kindRows: [
		{ en: 'Types of ship', ko: '배의 유형', unique: false, categories: ['war', 'sea', 'craft', 'land'] },
		{ en: 'One of a kind', ko: '단 하나', unique: true, categories: ['sea', 'gods'] }
	],
	marks: { unique: { en: 'Named vehicle', ko: '이름난 탈것', seal: '乘' }, common: { en: 'Type', ko: '유형' } },
	sorts: ['nation', 'category'],
	// a Tang tower ship is 13 m in the beam and its oars reach 7 m more on each side: the rows lie well apart
	pitch: 32,
	step: 0,
	width: 170,
	river: RIVER,
	// from high over the near bank, the whole reach of the river in view: every row, bank to bank
	board: { pos: [0, 52, 112], target: [0, 8, -40], fov: 50 },
	grounds: riverBanks
};

export function buildVehicles(opts: BuildOptions): SiteBuild {
	const site = buildHall(VEHICLES, opts);
	const baseTick = site.tick;
	const baseLayers = site.setLayers;
	SHIPS.furl.value = 0;
	site.setLayers = (on) => {
		baseLayers(on);
		// no wind, no sail: the yards come down
		SHIPS.furl.value = on.wind ? 0 : 1;
	};
	site.tick = (t, dt) => {
		baseTick(t, dt);
		RIG.time.value = t;
	};
	return site;
}

/** The hall's pieces by name, for the stage's search: no model is made. */
export const exhibitNames = (): HallEntry[] => hallNames(VEHICLES);
