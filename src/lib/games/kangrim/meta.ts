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
		en: 'From the Chasa bonpuri, a shaman song of Jeju: Kangrim, a magistrate’s officer, is sent to bring King Yumla from the land of the dead, and becomes the reaper. The errand, the red cord, the rice cakes his wife steamed and the road money are the song’s. The lands he crosses going west are the chronicle’s own map. This first road and the three who keep it are our invention, after village belief: the carved posts at a village mouth, the cairn and rag tree of a pass. The song’s own helpers wait further west.',
		ko: '제주 무가 「차사본풀이」에서: 원님의 차사 강림은 저승의 염라대왕을 데려오라는 명을 받고, 끝내 저승차사가 됩니다. 받은 명과 붉은 줄, 아내가 쪄 준 시루떡과 노잣돈은 본풀이의 것입니다. 서쪽으로 건너는 땅들은 연대기가 그린 지도입니다. 이 첫 길과 길을 지키는 셋은 마을 어귀의 장승, 고갯마루의 돌무더기와 서낭나무 같은 마을 신앙을 따라 지어낸 것입니다. 본풀이의 조력자들은 더 서쪽에서 기다립니다.'
	},
	icon: 'hiking',
	tint: '#8f1f2c',
	status: 'ready',
	order: 60,
	realm: 'living',
	controls: [
		{ keys: 'A D · ← →', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'run: keep it up and he gathers to a sprint', ko: '달리기: 계속 달리면 점점 빨라집니다' },
		{ keys: 'Space · W', touch: { en: 'Jump', ko: '뛰기' }, en: 'jump: hold longer to leap higher', ko: '뛰기: 길게 누를수록 높이 뜁니다' },
		{ keys: 'J · K', touch: { en: 'Cord', ko: '줄' }, en: 'the red cord: bind a road ghost, or catch a ring in mid-leap and swing', ko: '붉은 줄: 객귀를 묶거나, 뛰는 중에 고리에 걸어 건너갑니다' },
		{ keys: 'E', touch: { en: 'Give', ko: '주기' }, en: 'give a rice cake to a keeper of the road', ko: '길을 지키는 이에게 시루떡을 건넵니다' },
		{ keys: 'S + Space', touch: { en: 'Down + Jump', ko: '아래 + 뛰기' }, en: 'drop through a plank', ko: '널빤지 아래로 내려갑니다' },
		{ keys: 'M', touch: { en: 'Road', ko: '길' }, en: 'the road west: the seventeen stops, and back to a cairn he has reached', ko: '서쪽으로 가는 길: 열일곱 곳을 보고, 지나온 돌무더기로 돌아갑니다' },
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
