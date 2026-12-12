import * as THREE from 'three';
import type { ExhibitSpec } from './hall';
import type { RelicMats } from './relicModels';
import { swapGlb } from '../glbSwap';

/**
 * The relic hall's Daily life row: the hearth, the table, the yard and the workshop of the Three Kingdoms
 * (docs/living-world-catalogue.md, sections 3, 4, 5 and 7). Every piece is a Blender model
 * (scripts/blender/<id>.py, manifest scripts/blender/manifest/props-house.json); the well is the stage
 * builder's (static/models/stages, manifest stages.json), shown here as a model. None has a code version,
 * so each stands in as a plain box of its true bounds until its glb arrives: the hall measures and places
 * the box, and `swapGlb` hides it once the model is in.
 */

/** Each model's bounds in its glTF frame (metres, Y up, front +Z): min x, max x, min y, max y, min z, max z. */
const BOUNDS: Record<string, [number, number, number, number, number, number]> = {
	'goguryeo-stove': [-0.661, 0.39, 0, 0.82, -0.205, 0.205],
	siru: [-0.228, 0.228, 0, 0.305, -0.204, 0.204],
	'iron-cauldron': [-0.217, 0.217, 0, 0.263, -0.217, 0.217],
	'storage-jars': [-0.775, 0.835, 0, 0.732, -0.275, 0.275],
	'treadmill-pestle': [-1.6, 2.4, 0, 1.15, -1.1, 1.1],
	querns: [-0.71, 0.7, 0, 0.42, -0.34, 0.34],
	// the stage builder's well (static/models/stages): its shaft runs 2.6 m below y = 0, hidden under the dais
	'goguryeo-well': [-4.32, 3.2, 0, 4.09, -3.2, 3.2],
	'clay-lamp': [-0.077, 0.077, 0, 0.254, -0.077, 0.077],
	'wick-scissors': [-0.138, 0.075, 0, 0.012, -0.028, 0.028],
	'lacquer-table': [-0.301, 0.834, 0, 0.378, -0.214, 0.214],
	'bronze-mirror': [-0.15, 0.15, 0, 0.365, -0.1, 0.06],
	'farm-tools': [-0.751, 0.753, 0, 0.067, -0.475, 0.475],
	juryeonggu: [-0.024, 0.024, 0, 0.048, -0.024, 0.024],
	'lotus-end-tiles': [-0.457, 0.441, 0, 0.164, -0.325, 0.024],
	loom: [-0.834, 0.835, 0, 0.54, -0.29, 0.51]
};

let standIn: THREE.MeshStandardMaterial | null = null;

/** The glb of a prop, standing in as a box of its bounds until it loads. */
export function prop(id: string, glb = `/models/props/${id}.glb`): (m: RelicMats) => THREE.Group {
	return () => {
		const g = new THREE.Group();
		g.name = `prop-${id}`;
		const [x0, x1, y0, y1, z0, z1] = BOUNDS[id];
		standIn ??= Object.assign(new THREE.MeshStandardMaterial({ color: '#6b6258', roughness: 0.9, transparent: true, opacity: 0.25 }), { userData: { shared: true } });
		const box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), standIn);
		box.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
		g.add(box);
		return swapGlb(g, glb);
	};
}

export const DAILY_LIFE: ExhibitSpec[] = [
	{
		id: 'goguryeo-stove',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'floor',
		rank: 1,
		en: 'Goguryeo stove with chimney, cauldron and steamer',
		ko: '고구려 부뚜막과 솥·시루',
		status: 'excavated',
		date: '4th–6th century',
		size: 'The stove 78 cm long; the chimney 82 cm high',
		where: 'After the iron stove of Unsan Yongho-dong tomb 1 (National Museum of Korea), the clay stoves of the Ji’an tombs and the stoves dug with their cauldrons in the Goguryeo forts on the Han; the kitchen of Anak tomb 3 (357)',
		note: 'Every Goguryeo kitchen cooks on one plan: a long box with the fire mouth at one end under a standing plate, one round hole on top where the iron cauldron hangs by its flange, and the smoke led out of the far end up a chimney. On the cauldron stands the siru, the steamer with a pierced floor, sealed to it with a band of paste. The Anak tomb mural paints a cook at exactly this, a second woman feeding the fire. The measures here are the chronicle’s reading of the tomb models.',
		look: ['The plate standing over the fire mouth', 'The cauldron hanging by its flange in the hole', 'The steamer on the cauldron, its strap handles'],
		story: 'The fire of every house in Pyongyang. A rice cake steamed in a siru is the period’s feast food.',
		yaw: 0.5,
		make: prop('goguryeo-stove')
	},
	{
		id: 'siru',
		nation: 'samhan',
		category: 'daily',
		mount: 'vessel',
		rank: 2,
		en: 'Siru, the earthenware steamer',
		ko: '시루',
		status: 'excavated',
		date: '1st–7th century',
		size: '30 cm tall, 38 cm across',
		where: 'Dug in every kingdom’s houses, forts and kilns; this one after the grey stoneware siru of Silla and Baekje',
		note: 'A wide open pot whose flat floor is pierced with holes: set on a cauldron of boiling water, it steams grain and rice cake. The southern ones carry two bull-horn handles; Baekje’s often have one hole in the middle and a ring of holes round it. The siru is in every house, which is why rice cake (떡) is Korea’s oldest festive food.',
		look: ['The holes in the floor', 'The two bull-horn handles', 'Two incised lines round the shoulder'],
		yaw: 0.3,
		make: prop('siru')
	},
	{
		id: 'iron-cauldron',
		nation: 'samhan',
		category: 'daily',
		mount: 'vessel',
		rank: 3,
		en: 'Iron cauldron (sot)',
		ko: '쇠솥 (鐵釜)',
		status: 'excavated',
		date: '4th–7th century',
		size: '33 cm across the belly, 43 cm across the flange',
		where: 'After the cast-iron cauldrons of the Goguryeo forts on the Han (Guui-dong, Achasan) and of Silla and Gaya tombs',
		note: 'Cast iron, round-bellied, with a broad flat flange round the shoulder: the flange hangs the pot in the stove’s hole and keeps the fire under it. The lid of boards is our reading; lids of wood do not survive.',
		look: ['The flange', 'The mould seam under it'],
		yaw: 0.3,
		make: prop('iron-cauldron')
	},
	{
		id: 'storage-jars',
		nation: 'samhan',
		category: 'daily',
		mount: 'floor',
		rank: 4,
		en: 'Storage jars of three kingdoms',
		ko: '삼국의 항아리',
		status: 'excavated',
		date: '4th–7th century',
		size: 'The Silla jar 72 cm tall',
		where: 'Silla and Gaya great jars (대호) of grey stoneware; Goguryeo four-lugged jars of buff ware; Baekje short-necked jars (단경호). Records of the Three Kingdoms 30: Goguryeo is good at brewing and storing (善藏釀)',
		note: 'Grain, water, salt, wine and the fermented pastes were kept in jars, and a reader can tell a kingdom by its jar. In the middle, Silla’s great round-bottomed jar of hard grey stoneware, its neck combed with wave bands and its shoulder flecked with ash glaze from the kiln, standing on a straw ring because it has no foot. To the right, Goguryeo’s flat-based jar with four strap handles on the shoulder. To the left, Baekje’s short-necked jar, its body beaten with a paddle.',
		look: ['The combed waves on the Silla neck', 'Goguryeo’s four strap handles', 'The round bottoms on their straw rings'],
		yaw: 0.2,
		make: prop('storage-jars')
	},
	{
		id: 'treadmill-pestle',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'floor',
		rank: 5,
		scale: 0.5,
		en: 'Treadmill pestle and stone mortar (model, 1 : 2)',
		ko: '디딜방아와 확',
		status: 'recorded',
		date: '4th century',
		size: 'The model 1.6 m; the beam 2.7 m',
		where: 'Anak tomb 3 (357), the mill-house on the west wall of the east side chamber; the same single-beam type at the Goguryeo forts of Mount Acha',
		note: 'A long beam pivots on an axle between two posts. The miller treads its short end, holding the rail; the long end rises, and when she steps off the pestle drops into the stone mortar sunk in the floor. The mural paints a second woman winnowing beside it. This is the one-legged pestle; the forked pestle of later Korea is not yet.',
		look: ['The axle between two posts', 'The pestle in the mortar', 'The rail the treader holds'],
		yaw: 0.6,
		make: prop('treadmill-pestle')
	},
	{
		id: 'querns',
		nation: 'samhan',
		category: 'daily',
		mount: 'floor',
		rank: 6,
		en: 'Saddle quern and rotary quern',
		ko: '갈판·갈돌과 맷돌',
		status: 'placed',
		date: 'Saddle quern from the Neolithic; the rotary quern’s arrival to verify',
		size: 'The rotary quern 40 cm across',
		where: 'Saddle querns from the peninsula’s village sites into the first centuries AD; rotary querns in Han China and its commanderies',
		note: 'Two ways of grinding grain. On the left the old one: a stone rubbed to and fro along a slab worn hollow. On the right the rotary quern: the upper stone turned by a peg on a lower one, grain fed through the hole, flour falling out round the edge. That the households of the Three Kingdoms ground with rotary querns is assumed here; when the rotary quern spread on the peninsula is still to be checked.',
		look: ['The hollow worn in the slab', 'The feed hole in the upper stone'],
		yaw: 0.4,
		make: prop('querns')
	},
	{
		id: 'goguryeo-well',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'floor',
		rank: 7,
		scale: 1 / 6,
		en: 'Well with a sweep (model, 1 : 6)',
		ko: '고구려 우물과 두레박틀',
		status: 'recorded',
		date: '4th century',
		size: 'The model 1.25 m across; the sweep 4 m high in life',
		where: 'Anak tomb 3 (357), the well scene; Goguryeo wells round Pyongyang, shafts lined with stone',
		note: 'A square curb of crossed timbers over a stone-lined shaft; a long pole balanced on a forked post, weighted at the tail with a stone in a net, lifts the bucket; a stone trough and the household’s jars beside it. The mural paints women drawing water at it. The paved apron and the dipper are ours.',
		look: ['The crossed timbers of the curb (井)', 'The stone weight on the sweep’s tail', 'The trough'],
		yaw: 0.7,
		make: prop('goguryeo-well', '/models/stages/goguryeo-well.glb')
	},
	{
		id: 'clay-lamp',
		nation: 'silla',
		category: 'daily',
		mount: 'vessel',
		rank: 8,
		en: 'Clay oil lamp on its stand',
		ko: '토기 등잔',
		status: 'excavated',
		date: '7th–8th century',
		size: '26 cm high; the dish 11 cm across',
		where: 'Clay lamp dishes from Wolji, the palace pond at Gyeongju, found with the gilt-bronze wick scissors',
		note: 'A shallow stoneware dish of oil with a hemp wick laid in it, its end over a pinched lip where the flame sits; the rim is blackened by it. The footed stand is our reading, after Silla’s pedestal dishes with their cut windows. Light after dark costs oil, so a lamp is a sign of a house that can afford it.',
		look: ['The pinched lip and the charred wick', 'The windows cut in the foot'],
		yaw: 0.4,
		make: prop('clay-lamp')
	},
	{
		id: 'wick-scissors',
		nation: 'silla',
		category: 'daily',
		mount: 'vessel',
		rank: 9,
		unique: true,
		en: 'Gilt-bronze wick scissors of Wolji',
		ko: '월지 금동가위',
		status: 'excavated',
		date: '7th–8th century',
		size: '25.5 cm long',
		where: 'Wolji (Anapji), Gyeongju, dug 1975; Gyeongju National Museum; a Treasure (its number to confirm)',
		note: 'Scissors for trimming the wicks of the palace lamps and candles. Each blade carries a raised half-round wall along its outer edge, so that when they close the two walls make a little box and the cut wick drops into it instead of onto the floor. The arms are chased with vine scrolls on a ground of punched rings. Most of the gilding has worn away.',
		look: ['The two half-round walls that catch the wick', 'The vine scroll on the arms'],
		story: 'The chronicle’s sign of the palace at night: a lamp-girl trimming wicks at Wolji while the court drinks.',
		yaw: 0.2,
		make: prop('wick-scissors')
	},
	{
		id: 'lacquer-table',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'floor',
		rank: 10,
		en: 'Low lacquered table laid for one, and a tray',
		ko: '옻칠 소반과 쟁반',
		status: 'placed',
		date: '5th–7th century',
		size: 'The table 60 × 40 cm, 26 cm high',
		where: 'Muyongchong and Gakjeochong murals (each diner at his own small table); lacquerware from Hwangnam Daechong and Wolji; bronze spoons and chopsticks from King Muryeong’s tomb',
		note: 'In the Goguryeo murals each person eats at his own little table, sitting on the floor or on a platform bed. Lacquered wood, black outside and red inside, is dug from Silla tombs and from Wolji; King Muryeong’s tomb gave the oldest chopsticks found in Korea, of bronze, with a spoon. The table’s form is read from the murals; the dishes are Silla stoneware.',
		look: ['One table to one diner', 'Black lacquer outside, red inside', 'Spoon and chopsticks of bronze'],
		yaw: 0.4,
		make: prop('lacquer-table')
	},
	{
		id: 'bronze-mirror',
		nation: 'baekje',
		category: 'daily',
		mount: 'vessel',
		rank: 11,
		unique: true,
		en: 'King Muryeong’s beast-band mirror on a stand',
		ko: '무령왕릉 의자손수대경',
		status: 'excavated',
		date: 'Buried 525',
		size: '23.2 cm across',
		where: 'King Muryeong’s tomb, Gongju (opened 1971); Gongju National Museum. The stand is the chronicle’s',
		note: 'A round plate of cast bronze, polished bright on its face to see by; its back carries a knob for the cord, a ring of small bosses round it, a band of beasts in low relief, and the wish 宜子孫, “may it profit sons and grandsons”. No mirror stand of the period survives on the peninsula: this lacquer frame, after Han and Tang stands, is ours.',
		look: ['The knob and its red cord', 'The ring of bosses', 'The polished face, seen from behind'],
		yaw: 0.3,
		make: prop('bronze-mirror')
	},
	{
		id: 'farm-tools',
		nation: 'samhan',
		category: 'daily',
		mount: 'floor',
		rank: 12,
		en: 'Iron farm tools',
		ko: '쇠 농기구',
		status: 'excavated',
		date: '3rd–7th century',
		size: 'The spade 1 m long',
		where: 'Gaya, Silla and Goguryeo graves and forts. Samguk Sagi 4: in 502 King Jijeung orders ox-ploughing (始用牛耕)',
		note: 'Iron went on only where the earth wears the tool, and the rest was wood. A spade shod with a U-shaped iron edge, a V-shaped plough share, a hoe, a three-pronged rake and a sickle whose tang is bent to take its grip. A country that could put iron in every farmer’s hand could feed an army.',
		look: ['The U-shaped edge on the wooden spade', 'The plough share', 'The sickle’s bent tang'],
		yaw: 0.3,
		make: prop('farm-tools')
	},
	{
		id: 'loom',
		nation: 'samhan',
		category: 'daily',
		mount: 'floor',
		rank: 13,
		en: 'Backstrap loom and spindle whorls',
		ko: '허리틀과 가락바퀴',
		status: 'placed',
		date: 'The whorls 1st–7th century; the loom read',
		size: 'The warp 1.2 m long',
		where: 'Spindle whorls from every village site; Records of the Three Kingdoms 30 (the Samhan weave silk and hemp); Samguk Sagi 1, the gabae spinning contest under King Yuri',
		note: 'Cloth was the household’s tax and much of its trade. The whorls are dug everywhere: a disc of clay or stone on a spindle to keep it turning. No loom of the period survives, so this is the oldest kind, read from later finds: the warp stretched between a beam tied to two stakes and a breast beam held taut by a strap round the weaver’s back, the heddle rod lifting every other thread.',
		look: ['The heddle rod and its leashes', 'The strap where the weaver sits', 'Whorls of three shapes in the dish'],
		yaw: 0.4,
		make: prop('loom')
	},
	{
		id: 'lotus-end-tiles',
		nation: 'samhan',
		category: 'daily',
		mount: 'floor',
		rank: 14,
		en: 'Lotus end-tiles of the three kingdoms, and the face tile',
		ko: '연화문 수막새와 얼굴무늬 수막새',
		status: 'excavated',
		date: '6th–7th century',
		size: 'Each about 14–16 cm across',
		where: 'Goguryeo and Baekje palace and temple sites; the face tile from the Yeongmyosa site, Gyeongju (Gyeongju National Museum, Treasure 2010)',
		note: 'The round tile that capped each row at the eaves, moulded with a lotus once Buddhism came, and each kingdom’s lotus is its own. From the left: Goguryeo’s sharp ridged petals split by raised lines round a big boss, in red-fired clay; Baekje’s eight soft petals with their tips curled up; Silla’s ridged petals inside a ring of beads. Last, Silla’s smiling face, “the smile of Silla”, its lower right broken off.',
		look: ['Sharp against soft: Goguryeo beside Baekje', 'Silla’s ring of beads', 'The smile, and the break'],
		yaw: 0.0,
		make: prop('lotus-end-tiles')
	},
	{
		id: 'juryeonggu',
		nation: 'silla',
		category: 'daily',
		mount: 'vessel',
		rank: 15,
		unique: true,
		en: 'Juryeonggu, the fourteen-sided drinking die',
		ko: '주령구 (酒令具)',
		status: 'excavated',
		date: '7th–8th century',
		size: 'About 4.8 cm (to confirm)',
		where: 'Wolji (Anapji), Gyeongju, dug 1975. The original burned during conservation; the copy in the Gyeongju National Museum was made from its records',
		note: 'An oak die with six square faces and eight six-sided ones, cut so each comes up about as often, and on each a forfeit for the drinker who broke the rules of the feast: dance without a sound (禁聲作舞), let everyone flick your nose (衆人打鼻), drain the cup and laugh aloud (飮盡大笑), three cups at one go (三盞一去), sit still whatever they do (有犯空過), sing alone and drink alone (自唱自飮), arms linked, drain it (曲臂則盡), sit still while your face is played with (弄面孔過), call on anyone to sing (任意請歌), sing the moon-mirror song (月鏡一曲), recite a poem (空詠詩過), two cups and you are let off (兩盞則放), hold still under the dirty thing (醜物莫放), sing Goeraeman yourself (自唱怪來晩). Which forfeit sits on which face is our reading.',
		look: ['Squares and hexagons of one size', 'Fourteen forfeits, four or five characters each'],
		story: 'The Silla court at play. Wolji was dug in 674, so the die belongs to the years after the wars: in the chronicle King Munmu’s court throws it by the new pond, and a rolled face decides who sings.',
		yaw: 0.3,
		make: prop('juryeonggu')
	}
];
