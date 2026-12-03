import type { GameMeta } from '../core/types';

/** A real game: Go, against the emperor. Brief: `docs/games/baduk.md`. */
const meta: GameMeta = {
	id: 'baduk',
	en: 'Baduk',
	ko: '바둑',
	blurb: {
		en: 'Chang’an, 648. Kim Chunchu has come to ask for an army, and the emperor sets a Go board between them: nine lines, the full rules, and a ruler who reads thousands of games ahead.',
		ko: '648년 장안. 군사를 청하러 온 김춘추 앞에 황제가 바둑판을 놓습니다. 아홉 줄 판에 온전한 규칙, 그리고 수천 판을 앞서 읽는 황제.'
	},
	genre: { en: 'Board Game', ko: '판놀이' },
	category: 'real',
	with: { en: 'with Li Shimin', ko: '이세민과 함께' },
	basis: {
		kind: 'mixed',
		en: 'Chunchu’s embassy to Tang in 648 and his audience with the emperor Taizong are in the record (Samguk Sagi; Old Book of Tang), and two poems on Go are kept under Taizong’s name. Go was played in the Three Kingdoms too: the Samguk Sagi tells of the monk Dorim winning the trust of Baekje’s King Gaero over the board. That these two played is invention, as is everything said over the board. Boards of the time had nineteen lines; nine is a teaching size of our day, and the 5.5 points White is given for moving second are a modern custom.',
		ko: '648년 김춘추의 입당과 태종 알현은 기록(삼국사기, 구당서)에 있고, 태종의 이름으로 바둑을 읊은 시 두 수가 전합니다. 삼국에서도 바둑을 두었으니, 삼국사기에는 승려 도림이 바둑으로 백제 개로왕의 신임을 얻은 이야기가 실려 있습니다. 두 사람이 대국했다는 것과 판 위에서 오간 말은 창작입니다. 당시의 바둑판은 열아홉 줄이었고, 아홉 줄 판은 오늘날 익히기 좋은 크기이며, 나중에 두는 백에게 주는 덤 5.5집은 현대의 관습입니다.'
	},
	icon: 'grid_on',
	tint: '#4b463f',
	status: 'ready',
	order: 140,
	realm: 'living',
	controls: [
		{ keys: 'Click', touch: { en: 'Tap, tap', ko: '두 번 누르기' }, en: 'set a stone on an empty crossing (on a phone the first tap shows the stone and the second sets it)', ko: '빈 자리에 돌을 놓습니다 (휴대폰에서는 처음 누르면 돌이 보이고, 한 번 더 누르면 놓입니다)' },
		{
			keys: '● ○',
			touch: { en: '● ○', ko: '● ○' },
			en: 'you are Black and move first. Stones with no empty point beside them are taken. You may not fill your own last liberty unless it takes, nor take straight back in a ko',
			ko: '나는 흑이고 먼저 둡니다. 곁에 빈 자리가 하나도 없는 돌은 따냅니다. 따내는 수가 아니면 내 돌의 마지막 숨 자리를 메울 수 없고, 패는 바로 되따낼 수 없습니다'
		},
		{
			keys: 'Pass · Resign',
			touch: { en: 'Pass · Resign', ko: '쉬기 · 기권' },
			en: 'two passes in a row end the game, and it is counted by area: your stones and the empty points only you surround, with 5.5 to White for moving second. Every stone left on the board counts as alive, so take dead stones off before you pass',
			ko: '둘이 연달아 쉬면 대국이 끝나고 계가합니다. 내 돌과 나만 둘러싼 빈 자리를 세고, 나중에 두는 백에게 덤 5.5집을 줍니다. 판에 남은 돌은 모두 산 돌로 세니, 죽은 돌은 쉬기 전에 따내세요'
		},
		{ keys: 'B', touch: { en: 'Board', ko: '판 보기' }, en: 'look straight down at the board, and back to the table', ko: '판을 위에서 내려다보고, 다시 상으로 돌아옵니다' },
		{ keys: 'Drag · Wheel', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'circle the table, come close or stand back', ko: '상을 돌아보고, 다가서거나 물러섭니다' }
	],
	// every finger on the scene is a tap or a look: the buttons are the HUD's own row, clear of the board
	touch: { look: true },
	load: () => import('./game')
};

export default meta;
