import type { GameMeta } from '../core/types';

/** The open world by air: the sun god’s chariot of five dragons over the isles of heaven. Brief: `docs/games/chariot.md`. */
const meta: GameMeta = {
	id: 'chariot',
	en: 'Haemosu’s Chariot',
	ko: '해모수의 오룡거',
	blurb: {
		en: 'Fly the sun god’s chariot of five dragons wherever you like among the isles of heaven, through rings of light and round the thunderheads.',
		ko: '해의 신 해모수의 오룡거를 몰아 하늘 섬들 사이를 마음껏 날며, 빛의 고리를 지나고 먹구름을 피해 갑니다.'
	},
	genre: { en: 'Open World · Air', ko: '열린 세계 · 하늘' },
	category: 'open',
	medium: { en: 'Air', ko: '하늘' },
	basis: {
		kind: 'legend',
		en: 'Yi Gyubo’s Lay of King Dongmyeong (1193) has Haemosu come down from heaven in a chariot drawn by five dragons. The isles of heaven as built here, the rings and the storm are ours.',
		ko: '이규보의 「동명왕편」(1193)은 해모수가 다섯 용이 끄는 수레를 타고 하늘에서 내려왔다고 전합니다. 이곳의 하늘 섬과 빛의 고리, 폭풍은 창작입니다.'
	},
	icon: 'sunny',
	tint: '#d99a1c',
	status: 'soon',
	order: 50,
	realm: 'heaven'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
