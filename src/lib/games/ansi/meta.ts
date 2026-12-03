import type { GameMeta } from '../core/types';

/** The tower defence: the siege of 645 on the stage’s own fortress. Brief: `docs/games/ansi.md`. */
const meta: GameMeta = {
	id: 'ansi',
	en: 'Ansi Fortress',
	ko: '안시성',
	blurb: {
		en: '645. The emperor’s army is at the wall and a mound of earth is rising against it. Place your archers and hold until the cold comes.',
		ko: '645년. 황제의 군대가 성벽 앞에 이르고 흙산이 쌓여 올라옵니다. 궁수를 배치하고 추위가 올 때까지 버팁니다.'
	},
	genre: { en: 'Tower Defense', ko: '타워 디펜스' },
	category: 'other',
	basis: {
		kind: 'mixed',
		en: 'The Tang histories and the Samguk Sagi record the siege of 645: about three months, an earthen mound raised over sixty days that collapsed and was taken by the defenders, and the emperor’s withdrawal as the cold came. The commander’s name is not in the histories; “Yang Manchun” is later tradition. The posts, the numbers and the waves are ours.',
		ko: '당의 사서와 『삼국사기』는 645년의 포위를 기록합니다. 석 달가량의 공방, 예순 날 동안 쌓았다가 무너져 수비군에게 빼앗긴 토산, 추위가 닥치자 물러난 황제. 성주의 이름은 사서에 없으며 ‘양만춘’은 후대의 전승입니다. 배치 자리와 병력 수, 공격의 물결은 창작입니다.'
	},
	icon: 'fort',
	tint: '#8d3b1e',
	status: 'soon',
	order: 110,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
