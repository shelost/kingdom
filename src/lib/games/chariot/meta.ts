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
	realm: 'heaven',
	controls: [
		{ keys: 'W A S D · arrows', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'fly: left and right bank the chariot, up and down tip the nose', ko: '비행: 좌우로 기울여 돌고, 위아래로 기수를 숙이거나 듭니다' },
		{ keys: 'Space · J', touch: { en: 'Bolt', ko: '햇살' }, en: 'sun-bolt: burns a thunderhead open', ko: '햇살: 먹구름을 뚫습니다' },
		{ keys: 'Shift · I', touch: { en: 'Gallop', ko: '질주' }, en: 'gallop: hold it while the dragons have breath', ko: '질주: 용들의 숨이 남아 있는 동안 누르고 있습니다' },
		{ keys: 'K · F', touch: { en: 'Rein', ko: '고삐' }, en: 'rein in: slower, and a tighter turn', ko: '고삐 당기기: 느려지고 더 급하게 돕니다' },
		{ keys: 'L · E', touch: { en: 'Roll', ko: '구르기' }, en: 'roll aside: shrugs one lightning strike off', ko: '옆으로 구르기: 벼락을 한 번 흘립니다' },
		{ keys: 'M', touch: { en: 'The round chart', ko: '둥근 지도' }, en: 'the chart: every place found, and a jump to it', ko: '지도: 찾은 곳들과, 그곳으로 건너뛰기' },
		{ keys: 'Mouse · + −', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'look round; pull far back to see the whole sky', ko: '둘러보기, 멀리 물러나 하늘 전체 보기' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Bolt', ko: '햇살' },
			{ id: 'b', en: 'Rein', ko: '고삐' },
			{ id: 'c', en: 'Roll', ko: '구르기' },
			{ id: 'd', en: 'Gallop', ko: '질주' }
		]
	},
	load: () => import('./game')
};

export default meta;
