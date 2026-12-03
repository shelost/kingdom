import type { GameMeta } from '../core/types';

/** A real game: Go, against the emperor. Brief: `docs/games/baduk.md`. */
const meta: GameMeta = {
	id: 'baduk',
	en: 'Baduk',
	ko: '바둑',
	blurb: {
		en: 'Chang’an, 648. Kim Chunchu has come to ask for an army, and the emperor sets a Go board between them.',
		ko: '648년 장안. 군사를 청하러 온 김춘추 앞에 황제가 바둑판을 놓습니다.'
	},
	genre: { en: 'Board Game', ko: '판놀이' },
	category: 'real',
	with: { en: 'with Li Shimin', ko: '이세민과 함께' },
	basis: {
		kind: 'mixed',
		en: 'Chunchu’s embassy to Tang in 648 and his audience with the emperor Taizong are in the record, and two poems on Go are kept under Taizong’s name. That the two played is invention, as is everything said over the board.',
		ko: '648년 김춘추의 입당과 태종 알현은 기록에 있고, 태종의 이름으로 바둑을 읊은 시 두 수가 전합니다. 두 사람이 대국했다는 것과 판 위에서 오간 말은 창작입니다.'
	},
	icon: 'grid_on',
	tint: '#4b463f',
	status: 'soon',
	order: 140,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
