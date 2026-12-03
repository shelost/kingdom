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
		en: 'From the Chasa bonpuri, a shaman epic of Jeju: Kangrim, a magistrate’s officer, is sent to bring King Yumla from the land of the dead, and becomes the reaper. The lands he crosses going west are the chronicle’s own map.',
		ko: '제주 무속 서사시 「차사본풀이」에서: 원님의 차사 강림은 저승의 염라대왕을 데려오라는 명을 받고, 끝내 저승차사가 됩니다. 서쪽으로 건너는 땅들은 연대기가 그린 지도입니다.'
	},
	icon: 'hiking',
	tint: '#8f1f2c',
	status: 'soon',
	order: 60,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
