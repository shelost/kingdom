import * as THREE from 'three';
import type { Mats } from './mats';

/**
 * Things in the palace that can be walked up to and read. Each says what it stands on:
 * `excavated` came out of the ground (most from Wolseong's own moat and yard), `standing` still
 * exists, `recorded` is in the annals, `placed` is ours.
 */

export type Basis = 'survey' | 'standing' | 'excavated' | 'recorded' | 'placed' | 'fictional';

export const BASIS: Record<Basis, { en: string; ko: string; color: string }> = {
	survey: { en: 'Surveyed outline', ko: '측량', color: '#6fc3a8' },
	standing: { en: 'Still standing', ko: '현존', color: '#7fd08a' },
	excavated: { en: 'Excavated', ko: '발굴', color: '#8fc7ff' },
	recorded: { en: 'In the annals', ko: '기록', color: '#f2c14e' },
	placed: { en: 'Our reconstruction', ko: '추정', color: '#e8907a' },
	fictional: { en: 'Invented for the chronicle', ko: '창작', color: '#c9a0f0' }
};

export type RelicInfo = {
	id: string;
	en: string;
	ko: string;
	basis: Basis;
	/** When it was made and where it was found or is kept. */
	date: string;
	note: string;
	noteKo: string;
};

export const RELICS: Record<string, RelicInfo> = {
	mokgan: {
		id: 'mokgan',
		en: 'Wooden tablets',
		ko: '목간',
		basis: 'excavated',
		date: '6th–7th century · Wolseong moat',
		note: 'Before paper was cheap the palace wrote on slips of pine: orders, tallies, labels tied to goods. Well over a hundred came out of the mud of the moat, some still naming offices and village levies.',
		noteKo: '종이가 귀하던 때 궁에서는 소나무 쪽에 명령과 장부, 물품 꼬리표를 썼다. 월성 해자 뻘에서 백여 점이 넘게 나왔고, 관청 이름과 지방의 부역을 적은 것도 있다.'
	},
	inkstone: {
		id: 'inkstone',
		en: 'Clay inkstones',
		ko: '토제 벼루',
		basis: 'excavated',
		date: '7th–8th century · Wolseong, central yard',
		note: 'More than fifty inkstones were found among the buildings in the middle of the crescent, which is why they are read as offices. Round, on a ring of little legs, with a moat for the ink.',
		noteKo: '월성 한가운데 건물터에서 벼루가 쉰 점 넘게 나와, 그곳을 관청으로 본다. 둥근 몸에 다리가 빙 둘러 달리고 먹물 고이는 홈이 있다.'
	},
	tile: {
		id: 'tile',
		en: 'Lotus roof-end tile',
		ko: '연화문 수막새',
		basis: 'excavated',
		date: '6th–7th century · Wolseong and Hwangnyongsa',
		note: 'Every row of roof tile ends in one of these at the eave: eight plump petals round a seeded heart. In 651 only the round tiles are patterned; the curved drip tiles between them come a generation later.',
		noteKo: '기왓골 끝마다 처마에 이 막새가 물린다. 통통한 여덟 꽃잎과 씨방. 651년에는 수막새에만 무늬가 있고, 그 사이 암막새는 한 세대 뒤에 나온다.'
	},
	face: {
		id: 'face',
		en: 'The smiling tile',
		ko: '얼굴무늬 수막새',
		basis: 'excavated',
		date: '7th century · Yeongmyosa site, Gyeongju',
		note: 'A roof-end tile with a face instead of a lotus, pressed by hand rather than from a mould. It comes from Yeongmyosa, the temple Queen Seondeok founded in 635. Called the smile of Silla.',
		noteKo: '연꽃 대신 얼굴을 넣은 수막새. 틀로 찍지 않고 손으로 빚었다. 선덕왕이 635년에 세운 영묘사 터에서 나왔다. 신라의 미소라 부른다.'
	},
	tou: {
		id: 'tou',
		en: 'Clay figurines',
		ko: '토우',
		basis: 'excavated',
		date: '6th century · Wolseong moat',
		note: 'Finger-high people of clay, thrown into the moat. One wears a turban and a belted coat with a wide lapel, the dress of a Sogdian from the far west: the road to Silla was already long.',
		noteKo: '손가락만 한 흙 인형. 해자에 던져 넣은 것이다. 하나는 터번을 쓰고 깃 넓은 옷에 띠를 맸다. 먼 서역 소그드 사람의 차림이다.'
	},
	shield: {
		id: 'shield',
		en: 'Wooden shield',
		ko: '나무 방패',
		basis: 'excavated',
		date: '4th–5th century · Wolseong moat',
		note: 'Two shields of pine came out of the moat, the oldest Silla shields known: a long board painted with red and black bands and concentric squares. One kept its handle. Already old in 651.',
		noteKo: '해자에서 소나무 방패 두 점이 나왔다. 가장 오래된 신라 방패다. 긴 판에 붉고 검은 띠와 겹친 네모를 그렸고, 하나는 손잡이가 남았다. 651년에는 이미 옛 물건이다.'
	},
	boat: {
		id: 'boat',
		en: 'Miniature boat',
		ko: '배 모양 목제품',
		basis: 'excavated',
		date: '4th–5th century · Wolseong moat',
		note: 'A boat about forty centimetres long, hollowed from one piece of wood and scorched: a ritual model, set on the water of the moat and left there.',
		noteKo: '길이 사십 센티미터쯤 되는 통나무 배. 불에 그을린 자국이 있다. 의례에 쓰고 해자 물에 띄워 둔 모형이다.'
	},
	sword: {
		id: 'sword',
		en: 'Ring-pommel sword',
		ko: '환두대도',
		basis: 'excavated',
		date: '5th–6th century · Gyeongju tombs',
		note: 'The straight single-edged sword every kingdom of the peninsula carried, with a ring at the end of the grip. Rank showed in the ring: plain, three-lobed, or holding a dragon.',
		noteKo: '삼국이 모두 쓰던 곧은 외날 칼. 손잡이 끝에 고리가 달린다. 고리가 민고리인지, 세 잎인지, 용을 품었는지로 신분을 알았다.'
	},
	zither: {
		id: 'zither',
		en: 'Gaya zither',
		ko: '가야금',
		basis: 'recorded',
		date: 'Brought to Silla in 551',
		note: 'Ureuk carried the twelve-string zither out of dying Gaya and played for King Jinheung in 551. The oldest that survive are the Silla zithers kept at the Shōsōin in Nara, with the ram’s-horn tail this one has.',
		noteKo: '우륵이 망해 가는 가야에서 열두 줄 금을 안고 와 551년 진흥왕 앞에서 탔다. 가장 오래 남은 것은 나라 쇼소인의 신라금으로, 이처럼 양 뿔 모양 꼬리가 있다.'
	},
	jar: {
		id: 'jar',
		en: 'Stoneware cups and jar',
		ko: '굽다리 접시와 긴목 항아리',
		basis: 'excavated',
		date: '5th–7th century · Gyeongju',
		note: 'Grey stoneware fired hard enough to ring: cups on tall pierced feet, and a long-necked jar. The slots in the feet are cut in alternating rows, which is how a Silla cup is told from a Gaya one.',
		noteKo: '쇳소리가 나도록 단단히 구운 잿빛 토기. 굽에 구멍을 엇갈리게 뚫은 것이 신라, 줄을 맞춘 것이 가야다.'
	},
	buddha: {
		id: 'buddha',
		en: 'Pensive bodhisattva',
		ko: '금동 반가사유상',
		basis: 'standing',
		date: 'Early 7th century · National Museum of Korea (National Treasure 83)',
		note: 'Maitreya waiting: one leg over the other, a finger at the cheek, a plain three-peaked crown. Gilt bronze, 93.5 cm in the original; a smaller one is set here. Where it first stood is not known.',
		noteKo: '기다리는 미륵. 한 다리를 올리고 손가락을 뺨에 댔다. 민무늬 삼산관. 원래 높이 93.5cm의 금동상이며, 여기에는 작은 것을 두었다. 처음 모신 곳은 알 수 없다.'
	},
	bell: {
		id: 'bell',
		en: 'Wind bell',
		ko: '풍탁',
		basis: 'excavated',
		date: '7th century · Hwangnyongsa and Gameunsa',
		note: 'A small bronze bell hung from the tip of each hip rafter, with a leaf on the clapper to catch the wind. Listen at the corners of the great hall.',
		noteKo: '추녀 끝마다 다는 작은 청동 방울. 바람을 받도록 치게에 잎을 달았다. 큰 전각 모퉁이에서 귀를 기울여 보라.'
	},
	ball: {
		id: 'ball',
		en: 'Chukguk ball',
		ko: '축국 공',
		basis: 'recorded',
		date: 'The story is set about 626',
		note: 'Kicking a stuffed leather ball in front of his house, Kim Yushin trod on Chunchu’s robe tie and tore it, then sent him indoors to have it sewn by his sister Munhee. That is how the two houses were joined. The ball is yours to kick.',
		noteKo: '김유신이 집 앞에서 공을 차다 일부러 춘추의 옷고름을 밟아 뜯고, 누이 문희에게 꿰매게 했다. 두 집안은 그렇게 맺어졌다. 공은 마음껏 차도 좋다.'
	},
	bear: {
		id: 'bear',
		en: 'Bearskin standard',
		ko: '곰 가죽 깃발',
		basis: 'excavated',
		date: '5th–7th century · bones from the Wolseong moat',
		note: 'Bear bones from the moat are mostly paws and jaws with knife marks: skins were being dressed in the palace. The annals’ list of army standards has several trimmed with bearskin.',
		noteKo: '해자에서 나온 곰 뼈는 발과 턱이 많고 칼자국이 있다. 궁 안에서 가죽을 다뤘다는 뜻이다. 사기의 군기 조항에 곰 가죽으로 꾸민 깃발이 여럿 있다.'
	},
	sacrifice: {
		id: 'sacrifice',
		en: 'Under the west wall',
		ko: '서쪽 성벽 아래',
		basis: 'excavated',
		date: 'Mid-4th century · found 2017 and 2021',
		note: 'When the rampart was begun, two people of about fifty were laid in its footing, and beside them a woman of about twenty, 135 cm tall, with jars at their heads. No wounds. The wall was raised over them between the mid-4th and early 5th century, not in 101 as the annals have it.',
		noteKo: '성을 쌓기 시작할 때 쉰 살쯤의 두 사람과 스무 살쯤, 키 135cm의 여성을 기초에 눕혔다. 머리맡에 항아리를 두었고 상처는 없다. 성벽은 사기의 101년이 아니라 4세기 중엽에서 5세기 초 사이에 그 위로 올라갔다.'
	},
	throne: {
		id: 'throne',
		en: 'The royal seat',
		ko: '어좌',
		basis: 'placed',
		date: 'Reconstruction',
		note: 'On the first day of 651 Queen Jindeok sat in Jowonjeon and received the New Year greetings of all her officials, the first time that rite is recorded. No Silla throne survives; this dais, seat and screen are ours.',
		noteKo: '651년 정월 초하루, 진덕왕이 조원전에 나와 백관의 새해 하례를 받았다. 이 의식의 첫 기록이다. 신라의 어좌는 남은 것이 없어, 이 단과 자리, 병풍은 추정이다.'
	},
	stove: {
		id: 'stove',
		en: 'Hearth and cauldron',
		ko: '부뚜막과 쇠솥',
		basis: 'excavated',
		date: '5th–7th century · Silla house sites and tomb models',
		note: 'A clay range with a fire mouth in front, an iron cauldron sunk in the top and a flue out the side. The same shape is found full size in house floors and in miniature in tombs.',
		noteKo: '앞에 아궁이를 내고 위에 쇠솥을 건 흙 부뚜막. 연기는 옆으로 뺀다. 집터에서는 실물이, 무덤에서는 작은 모형이 나온다.'
	},
	well: {
		id: 'well',
		en: 'Stone-lined well',
		ko: '돌우물',
		basis: 'excavated',
		date: 'Silla · Gyeongju',
		note: 'A shaft lined with river stones under a square timber curb. Silla wells were closed with ritual when they went out of use: jars, animal bones, sometimes a whole deer were sent down first.',
		noteKo: '강돌로 벽을 쌓고 네모난 나무 틀을 얹은 우물. 신라 사람들은 우물을 닫을 때 제사를 지내고 항아리와 짐승 뼈를 넣었다.'
	}
};

/* ------------------------------------------------------------------ models */

const mesh = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Mesh => {
	const o = new THREE.Mesh(g, m);
	o.position.set(x, y, z);
	o.castShadow = o.receiveShadow = true;
	parent.add(o);
	return o;
};

function paint(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.MeshStandardMaterial {
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	draw(c.getContext('2d')!);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = THREE.SRGBColorSpace;
	t.anisotropy = 8;
	return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
}

/** Build a relic's model with its foot at the origin. */
export function relicModel(id: string, mats: Mats): THREE.Group {
	const g = new THREE.Group();
	g.name = `relic:${id}`;
	switch (id) {
		case 'mokgan': {
			const ink = paint(64, 256, (c) => {
				c.fillStyle = '#c9a877';
				c.fillRect(0, 0, 64, 256);
				c.fillStyle = '#2a2018';
				c.font = '22px serif';
				'兵部村主大舍典'.split('').forEach((ch, i) => c.fillText(ch, 20, 34 + i * 32));
			});
			for (let i = 0; i < 5; i++) {
				const m = mesh(new THREE.BoxGeometry(0.03, 0.006, 0.22), ink, g, -0.1 + i * 0.045, 0.004 + (i % 2) * 0.006, (i % 3) * 0.015);
				m.rotation.y = (i - 2) * 0.09;
				const uv = m.geometry.attributes.uv;
				for (let k = 8; k < 12; k++) uv.setXY(k, k % 2 ? 1 : 0, k < 10 ? 1 : 0);
			}
			mesh(new THREE.CylinderGeometry(0.004, 0.003, 0.2, 6), mats.timberDark, g, 0.16, 0.012, 0).rotation.x = Math.PI / 2;
			break;
		}
		case 'inkstone': {
			mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.035, 20), mats.stoneware, g, 0, 0.04, 0);
			mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.004, 20), mats.black, g, 0, 0.059, 0);
			mesh(new THREE.TorusGeometry(0.066, 0.008, 6, 20), mats.stoneware, g, 0, 0.058, 0).rotation.x = Math.PI / 2;
			for (let i = 0; i < 10; i++) mesh(new THREE.CylinderGeometry(0.008, 0.006, 0.03, 6), mats.stoneware, g, Math.cos((i / 10) * 6.283) * 0.07, 0.012, Math.sin((i / 10) * 6.283) * 0.07);
			break;
		}
		case 'tile': {
			const t = mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.02, 24), mats.lotus, g, 0, 0.09, 0);
			t.rotation.x = Math.PI / 2 - 0.3;
			const tube = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 16, 1, true, 0, Math.PI), mats.tile, g, 0, 0.06, -0.17);
			tube.rotation.set(Math.PI / 2 - 0.3, 0, Math.PI / 2);
			break;
		}
		case 'face': {
			const m = paint(128, 128, (c) => {
				c.fillStyle = '#9a7a5e';
				c.fillRect(0, 0, 128, 128);
				c.fillStyle = '#b8977a';
				c.beginPath();
				c.arc(64, 64, 60, 0, 7);
				c.fill();
				c.strokeStyle = '#5c4532';
				c.lineWidth = 4;
				c.lineCap = 'round';
				for (const s of [-1, 1]) {
					c.beginPath();
					c.arc(64 + s * 22, 52, 12, Math.PI * 1.1, Math.PI * 1.9);
					c.stroke();
					c.beginPath();
					c.ellipse(64 + s * 22, 58, 9, 4, 0, 0, 7);
					c.stroke();
				}
				c.beginPath();
				c.moveTo(60, 60);
				c.lineTo(56, 80);
				c.lineTo(68, 80);
				c.stroke();
				c.beginPath();
				c.arc(64, 84, 22, 0.25, Math.PI - 0.25);
				c.stroke();
				// the corner the original has lost
				c.fillStyle = '#3a3028';
				c.beginPath();
				c.moveTo(128, 80);
				c.lineTo(128, 128);
				c.lineTo(70, 128);
				c.fill();
			});
			const disc = mesh(new THREE.CylinderGeometry(0.057, 0.057, 0.02, 24), m, g, 0, 0.075, 0);
			disc.rotation.set(Math.PI / 2 - 0.35, 0, 0);
			mesh(new THREE.BoxGeometry(0.14, 0.02, 0.1), mats.wood, g, 0, 0.01, 0);
			break;
		}
		case 'tou': {
			for (let i = 0; i < 4; i++) {
				const f = new THREE.Group();
				f.position.set(-0.09 + i * 0.06, 0, (i % 2) * 0.03);
				mesh(new THREE.CapsuleGeometry(0.011, 0.03, 3, 6), mats.clay, f, 0, 0.035, 0);
				mesh(new THREE.SphereGeometry(0.012, 8, 6), mats.clay, f, 0, 0.07, 0);
				for (const s of [-1, 1]) {
					mesh(new THREE.CapsuleGeometry(0.004, 0.022, 2, 4), mats.clay, f, s * 0.014, 0.045, 0.004).rotation.z = s * (0.5 + i * 0.3);
					mesh(new THREE.CapsuleGeometry(0.005, 0.018, 2, 4), mats.clay, f, s * 0.007, 0.01, 0);
				}
				// the turbaned one
				if (i === 1) mesh(new THREE.TorusGeometry(0.011, 0.006, 5, 10), mats.clay, f, 0, 0.08, 0).rotation.x = Math.PI / 2;
				g.add(f);
			}
			break;
		}
		case 'shield': {
			const m = paint(128, 256, (c) => {
				c.fillStyle = '#7a5a3a';
				c.fillRect(0, 0, 128, 256);
				c.lineWidth = 7;
				for (let k = 0; k < 5; k++) {
					c.strokeStyle = k % 2 ? '#1c1814' : '#8e2a20';
					c.strokeRect(10 + k * 11, 14 + k * 20, 108 - k * 22, 228 - k * 40);
				}
			});
			const s = mesh(new THREE.BoxGeometry(0.33, 0.73, 0.015), m, g, 0, 0.42, 0);
			s.rotation.x = -0.18;
			mesh(new THREE.BoxGeometry(0.03, 0.16, 0.03), mats.wood, g, 0, 0.42, -0.03);
			break;
		}
		case 'boat': {
			const shape = new THREE.Shape();
			shape.moveTo(-0.2, 0);
			shape.quadraticCurveTo(0, 0.07, 0.2, 0);
			shape.quadraticCurveTo(0, -0.07, -0.2, 0);
			const hull = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, bevelSegments: 2 });
			hull.rotateX(Math.PI / 2);
			mesh(hull, mats.timberDark, g, 0, 0.06, 0);
			mesh(new THREE.BoxGeometry(0.26, 0.012, 0.07), mats.black, g, 0, 0.062, 0);
			break;
		}
		case 'sword': {
			const s = new THREE.Group();
			mesh(new THREE.BoxGeometry(0.03, 0.72, 0.006), mats.iron, s, 0, 0.36 + 0.16, 0);
			mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.14, 8), mats.gilt, s, 0, 0.08, 0);
			mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 16), mats.gilt, s, 0, -0.012, 0);
			mesh(new THREE.BoxGeometry(0.045, 0.012, 0.02), mats.gilt, s, 0, 0.155, 0);
			s.rotation.z = Math.PI / 2 - 0.12;
			s.position.set(-0.4, 0.14, 0);
			g.add(s);
			for (const x of [-0.25, 0.25]) mesh(new THREE.BoxGeometry(0.03, 0.14, 0.12), mats.lacquer, g, x, 0.07, 0);
			break;
		}
		case 'zither': {
			const body = mesh(new THREE.BoxGeometry(1.45, 0.05, 0.22), mats.wood, g, 0, 0.09, 0);
			body.rotation.z = 0.03;
			for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(0.06, 0.018, 6, 12, Math.PI), mats.wood, g, 0.75, 0.1, s * 0.07).rotation.set(0, Math.PI / 2, -Math.PI / 2);
			for (let i = 0; i < 12; i++) {
				const z = -0.09 + i * 0.0165;
				mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 1.3, 4), mats.silkWhite, g, -0.02, 0.135, z).rotation.z = Math.PI / 2;
				mesh(new THREE.ConeGeometry(0.012, 0.04, 4), mats.ivory, g, -0.5 + i * 0.075, 0.125, z);
			}
			for (const x of [-0.5, 0.5]) mesh(new THREE.BoxGeometry(0.04, 0.07, 0.2), mats.timberDark, g, x, 0.035, 0);
			break;
		}
		case 'jar': {
			const cup = (x: number, z: number) => {
				const pts = [
					[0.05, 0],
					[0.03, 0.02],
					[0.022, 0.075],
					[0.03, 0.085],
					[0.066, 0.1],
					[0.07, 0.135]
				].map(([r, y]) => new THREE.Vector2(r, y));
				mesh(new THREE.LatheGeometry(pts, 16), mats.stoneware, g, x, 0, z);
				for (let k = 0; k < 4; k++) mesh(new THREE.BoxGeometry(0.008, 0.03, 0.01), mats.black, g, x + Math.cos(k * 1.57) * 0.026, 0.045, z + Math.sin(k * 1.57) * 0.026);
			};
			cup(-0.2, 0.05);
			cup(-0.05, 0.1);
			const jar = [
				[0.06, 0],
				[0.13, 0.08],
				[0.15, 0.17],
				[0.1, 0.27],
				[0.07, 0.3],
				[0.075, 0.42],
				[0.1, 0.47]
			].map(([r, y]) => new THREE.Vector2(r, y));
			mesh(new THREE.LatheGeometry(jar, 20), mats.stoneware, g, 0.17, 0, 0);
			break;
		}
		case 'buddha': {
			const s = 0.55;
			const f = new THREE.Group();
			f.scale.setScalar(s);
			mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.3, 16), mats.gilt, f, 0, 0.15, 0);
			mesh(new THREE.CapsuleGeometry(0.11, 0.2, 4, 12), mats.gilt, f, 0, 0.52, 0).scale.set(1, 1, 0.75);
			mesh(new THREE.SphereGeometry(0.085, 14, 12), mats.gilt, f, 0, 0.84, 0.01);
			for (let i = -1; i <= 1; i++) mesh(new THREE.SphereGeometry(0.045, 8, 6, 0, 6.3, 0, 1.6), mats.gilt, f, i * 0.055, 0.9, 0);
			// the pendant leg and the leg laid across it
			mesh(new THREE.CapsuleGeometry(0.045, 0.3, 4, 8), mats.gilt, f, -0.08, 0.14, 0.2);
			const across = mesh(new THREE.CapsuleGeometry(0.045, 0.26, 4, 8), mats.gilt, f, 0.04, 0.36, 0.2);
			across.rotation.z = Math.PI / 2 - 0.15;
			// the arm raised to the cheek
			const arm = mesh(new THREE.CapsuleGeometry(0.028, 0.2, 4, 8), mats.gilt, f, 0.13, 0.6, 0.1);
			arm.rotation.set(-0.5, 0, 0.35);
			mesh(new THREE.CapsuleGeometry(0.024, 0.14, 4, 8), mats.gilt, f, 0.1, 0.74, 0.09).rotation.z = 0.5;
			mesh(new THREE.CapsuleGeometry(0.028, 0.2, 4, 8), mats.gilt, f, -0.13, 0.5, 0.12).rotation.x = -0.9;
			g.add(f);
			break;
		}
		case 'bell': {
			mesh(new THREE.CylinderGeometry(0.035, 0.06, 0.11, 12, 1, true), mats.bronze, g, 0, 0.22, 0);
			mesh(new THREE.SphereGeometry(0.035, 10, 6, 0, 6.3, 0, 1.57), mats.bronze, g, 0, 0.275, 0);
			mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.16, 4), mats.iron, g, 0, 0.15, 0);
			mesh(new THREE.CircleGeometry(0.04, 3), mats.bronze, g, 0, 0.06, 0);
			mesh(new THREE.BoxGeometry(0.02, 0.3, 0.02), mats.wood, g, 0.12, 0.15, 0);
			mesh(new THREE.BoxGeometry(0.16, 0.02, 0.02), mats.wood, g, 0.05, 0.3, 0);
			break;
		}
		case 'bear': {
			mesh(new THREE.CylinderGeometry(0.025, 0.03, 3.4, 8), mats.wood, g, 0, 1.7, 0);
			mesh(new THREE.ConeGeometry(0.04, 0.3, 4), mats.iron, g, 0, 3.55, 0);
			const fur = new THREE.MeshStandardMaterial({ color: '#2b2119', roughness: 1 });
			mesh(new THREE.SphereGeometry(0.2, 10, 8), fur, g, 0, 3.2, 0).scale.set(1, 0.7, 1);
			for (let i = 0; i < 6; i++) mesh(new THREE.ConeGeometry(0.05, 0.5, 5), fur, g, Math.cos(i) * 0.14, 2.9, Math.sin(i) * 0.14).rotation.x = Math.PI;
			break;
		}
		case 'sacrifice': {
			mesh(new THREE.DodecahedronGeometry(0.28, 0), mats.granite, g, 0, 0.14, 0).scale.set(1.3, 0.6, 1);
			const pts = [
				[0.05, 0],
				[0.11, 0.07],
				[0.12, 0.14],
				[0.07, 0.2],
				[0.08, 0.24]
			].map(([r, y]) => new THREE.Vector2(r, y));
			mesh(new THREE.LatheGeometry(pts, 14), mats.clay, g, 0.42, 0, 0.1);
			mesh(new THREE.LatheGeometry(pts, 14), mats.stoneware, g, -0.36, 0, 0.2).scale.setScalar(0.7);
			break;
		}
		default:
			mesh(new THREE.BoxGeometry(0.2, 0.2, 0.2), mats.wood, g, 0, 0.1, 0);
	}
	return g;
}
