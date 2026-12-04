import type { GameMeta } from '../core/types';

/** The side-scrolling platformer: Kangrim’s road west to the land of the dead. Brief: `docs/games/kangrim.md`. */
const meta: GameMeta = {
	id: 'kangrim',
	en: 'Kangrim’s Journey',
	ko: '강림의 길',
	blurb: {
		en: 'Run and leap west across every land there is, the red cord in hand, to fetch the judge of the dead.',
		ko: '붉은 줄을 쥐고 온 세상을 서쪽으로 달리고 뛰어넘어, 저승의 판관을 데리러 갑니다.'
	},
	genre: { en: '2D Platformer', ko: '2D 플랫포머' },
	category: 'other',
	basis: {
		kind: 'legend',
		en: 'From the Chasa bonpuri, a shaman song of Jeju: Kangrim, a magistrate’s officer, is sent to bring King Yumla from the land of the dead, and becomes the reaper. The errand, the red cord, the rice cakes his wife steamed and the road money are the song’s. Seventeen stops in three parts follow the chronicle’s map west: platform levels, a gallop on horseback across the steppe, a duel with Mujangseung, and two brief crossings of the Infinite Pond (the Henggi pond of the Jeju songs) between the parts. The seven living lands are drawn as they stood between 250 and 200 BC (record: Mumun pit houses and bird poles, Yan’s long wall and knife money as Qin comes to take it, Qin’s black and its crossbows, Modu Chanyu’s Xiongnu and their whistling arrows, Ashoka’s pillars and stupas and the seat under the bodhi tree, Persepolis on its terrace, the tomb of Cyrus and the qanats, Macedon’s phalanx and Doric temples under Olympus, Illyrian raiders and lead sling bullets); each land plays its own way (a gallop on the steppe with riders charging, thin air on the plateau, stillness that brings up the lotus, burning ground and crumbling brick in Persia) and some put a weapon of their own in his hand, all of these our invention; the road of the dead after them is the shamans’ songs (the hearth grandmother, the old man of the door, Princess Bari, Mujangseung, Hallakgungi’s flower field). The keepers of the living road, and the shape of every level, are our invention.',
		ko: '제주 무가 「차사본풀이」에서: 원님의 차사 강림은 저승의 염라대왕을 데려오라는 명을 받고, 끝내 저승차사가 됩니다. 받은 명과 붉은 줄, 아내가 쪄 준 시루떡과 노잣돈은 본풀이의 것입니다. 열일곱 판이 연대기의 지도를 따라 서쪽으로 갑니다. 산 자의 일곱 땅은 기원전 250년에서 200년 사이의 모습입니다(기록: 무문토기 시대 움집과 솟대, 진이 삼키려는 연나라의 장성과 명도전, 진의 검은 깃발과 쇠뇌, 묵돌 선우의 흉노와 우는살, 아소카의 돌기둥과 탑과 보리수 아래 자리, 대지 위의 페르세폴리스와 키루스의 무덤과 카나트, 올림포스 아래 마케도니아의 밀집대형과 도리스식 신전, 일리리아 해적과 납 탄환). 땅마다 노는 법이 다르고(달려드는 기병 사이로 달리는 초원, 숨이 가쁜 고원, 고요해야 떠오르는 연잎, 불 뿜는 땅과 무너지는 흙벽돌), 몇몇 땅은 제 무기를 그의 손에 쥐여 주는데, 이는 모두 지어낸 것입니다. 그 뒤의 저승길은 무가에서 왔습니다(조왕할망, 문전, 바리공주, 무장승, 할락궁이의 서천꽃밭). 산 자의 길을 지키는 이들과 모든 판의 생김새는 지어낸 것입니다.'
	},
	icon: 'hiking',
	tint: '#8f1f2c',
	status: 'ready',
	order: 60,
	realm: 'living',
	controls: [
		{ keys: 'A D · ← →', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'run: keep it up and he gathers to a sprint', ko: '달리기: 계속 달리면 점점 빨라집니다' },
		{ keys: 'Space · W', touch: { en: 'Jump', ko: '뛰기' }, en: 'jump: hold longer to leap higher', ko: '뛰기: 길게 누를수록 높이 뜁니다' },
		{ keys: 'J', touch: { en: 'Cord', ko: '줄' }, en: 'the red cord: bind a road ghost, or catch a ring in mid-leap and swing', ko: '붉은 줄: 객귀를 묶거나, 뛰는 중에 고리에 걸어 건너갑니다' },
		{ keys: 'E', touch: { en: 'Give', ko: '주기' }, en: 'give a rice cake to a keeper of the road', ko: '길을 지키는 이에게 시루떡을 건넵니다' },
		{ keys: 'K', touch: { en: 'Cord', ko: '줄' }, en: 'the weapon a land gives him: strike or shoot (on touch, the cord button when nothing is near to bind)', ko: '그 땅이 쥐여 준 무기로 찌르거나 쏩니다 (터치에서는 묶을 것이 없을 때 줄 버튼)' },
		{ keys: 'S + Space', touch: { en: 'Down + Jump', ko: '아래 + 뛰기' }, en: 'drop through a plank', ko: '널빤지 아래로 내려갑니다' },
		{ keys: 'M', touch: { en: 'Road', ko: '길' }, en: 'the road west: any of the seventeen stops, a cairn passed, the world map, and Easy or Hard', ko: '서쪽으로 가는 길: 열일곱 곳 어디든, 지나온 돌무더기, 지도, 쉬움과 어려움' },
		{ keys: 'Wheel', touch: { en: 'Pinch', ko: '오므리기' }, en: 'stand back to see a long stretch of the road', ko: '물러서서 길을 멀리 봅니다' }
	],
	touch: {
		stick: true,
		buttons: [
			{ id: 'a', en: 'Jump', ko: '뛰기' },
			{ id: 'b', en: 'Cord', ko: '줄' },
			{ id: 'c', en: 'Give', ko: '주기' },
			{ id: 'd', en: 'Road', ko: '길' }
		]
	},
	load: () => import('./game')
};

export default meta;
