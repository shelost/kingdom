import type { GameMeta } from '../core/types';

/** The tower defence: the siege of 645 on the stage’s own fortress. Brief: `docs/games/ansi.md`. */
const meta: GameMeta = {
	id: 'ansi',
	en: 'Ansi Fortress',
	ko: '안시성',
	blurb: {
		en: '645. The emperor’s army comes at the wall by three roads, and a mound of earth is rising against the south-east corner. Man the posts on the wall walk and hold until the snow.',
		ko: '645년. 황제의 군대가 세 갈래 길로 성벽에 다가오고, 동남쪽 모퉁이에는 흙산이 쌓여 올라옵니다. 성벽 위 초소를 채우고 눈이 올 때까지 버팁니다.'
	},
	genre: { en: 'Tower Defense', ko: '타워 디펜스' },
	category: 'other',
	basis: {
		kind: 'mixed',
		en: 'Record (the Old and New Books of Tang and the Zizhi Tongjian, and the Samguk Sagi after them): in 645 Taizong besieged Ansi for about three months, with rams and stone-throwers; his army raised an earthen mound against the south-east corner over some sixty days; it slumped onto the wall, and the defenders took it and held it; with the cold coming and supplies short he withdrew, leaving silk for the fortress’s lord. Not in the record: the lord’s name, for “Yang Manchun” is much later tradition. Ours: the posts, the kinds and numbers of defenders, the ladders and the tower, and the eight waves. The fortress itself is a placed site.',
		ko: '기록(『구당서』·『신당서』와 『자치통감』, 그리고 이를 따른 『삼국사기』): 645년 당 태종은 충차와 포차로 안시성을 석 달가량 에워쌌고, 동남쪽 모퉁이에 예순 날 가까이 흙산을 쌓았습니다. 흙산이 성벽 쪽으로 무너지자 수비군이 이를 빼앗아 지켰고, 추위가 닥치고 군량이 모자라자 황제는 물러나며 성주에게 비단을 남겼습니다. 기록에 없는 것: 성주의 이름. ‘양만춘’은 훨씬 뒤의 전승입니다. 창작: 초소, 수비군의 종류와 수, 사다리와 공성탑, 여덟 차례의 공격. 성의 모습도 추정해 배치한 것입니다.'
	},
	icon: 'fort',
	tint: '#8d3b1e',
	status: 'ready',
	order: 110,
	realm: 'living',
	controls: [
		{ keys: 'Drag', touch: { en: 'Drag', ko: '끌기' }, en: 'turn the view', ko: '시점 돌리기' },
		{ keys: 'Wheel', touch: { en: 'Pinch', ko: '두 손가락 오므리기' }, en: 'from one post to the whole fortress', ko: '초소 하나에서 성 전체까지' },
		{ keys: 'Click', touch: { en: 'Tap', ko: '누르기' }, en: 'choose a post, then what to stand there', ko: '초소를 고르고 세울 병력을 고르기' },
		{ keys: 'Space', touch: { en: 'Next wave', ko: '다음 공격' }, en: 'call the next wave', ko: '다음 공격 부르기' },
		{ keys: 'F', touch: { en: 'Faster', ko: '빠르게' }, en: 'run the siege faster', ko: '시간을 빠르게' },
		{ keys: 'M', touch: { en: 'Places', ko: '장소' }, en: 'jump to the gate, the east wall, the mound, the camp, the summit', ko: '성문·동벽·토산·당군 진영·장대로 바로 가기' },
		{ keys: 'WASD', touch: { en: 'Tap the ground', ko: '땅 누르기' }, en: 'move the view along the wall', ko: '시점을 성벽 따라 옮기기' },
		{ keys: '1–4 · R · X', touch: null, en: 'on a chosen post: archers, crossbows, stone, fire; raise; clear', ko: '고른 초소에서: 궁수, 쇠뇌, 투석기, 불항아리; 보강; 철수' }
	],
	touch: {},
	load: () => import('./game')
};

export default meta;
