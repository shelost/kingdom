import { L, type Text } from '../core/types';

/**
 * What the emperor says over the board. The chronicle's Second Emperor: grand, declaring rather than
 * asking, magnanimous and menacing in one breath, lavish with praise for real talent, amused from a
 * height; anger makes him quiet and terribly courteous. Korean: 짐, and the imperial 하라체 to an
 * envoy (-노라, -도다, -거라); courtesy (하오) only when he is angry.
 *
 * Few lines, each for one thing that happens. Every one is a draft for the author.
 */

export type LineKey = 'open' | 'heTakes' | 'youTake' | 'bigTake' | 'hePasses' | 'heWins' | 'youWin' | 'youResign';

export const LINES: Record<LineKey, Text[]> = {
	open: [
		L(
			'Sit. Under heaven the board has nineteen lines. Today nine will do, so a small kingdom can keep up. Black is yours.',
			'앉거라. 천하의 바둑판은 열아홉 줄이나, 오늘은 아홉 줄이면 족하도다. 작은 나라도 따라올 수 있게. 흑은 그대가 쥐거라.'
		)
	],
	heTakes: [
		L('Mine. Whatever is left undefended under heaven is mine.', '짐의 것이로다. 하늘 아래 지키지 않은 것은 다 짐의 것이니라.'),
		L('Walls fall, envoy. Nearly all of them.', '성은 무너지는 법이다, 사신. 거의 다.')
	],
	youTake: [
		L('Well cut! So Silla does send men who can count. I had begun to doubt it.', '잘 끊었도다! 신라에도 셈할 줄 아는 자가 있었구나. 짐은 의심하던 참이었노라.'),
		L('Ha! Take them. An emperor can spare a few.', '하! 가져가거라. 황제에게 그쯤은 아깝지 않도다.')
	],
	bigTake: [L('How very kind of you, Lord Kim.', '참으로 친절하시구려, 김공.')],
	hePasses: [L('I pass. There is nothing left on this board worth my hand. Count, if you like.', '짐은 손을 거두노라. 이 판에 짐의 손이 갈 곳은 더 없도다. 셈해 보거라.')],
	heWins: [L('Now you see what an army is for. Come, let us talk about your war.', '이제 군대가 무엇에 쓰이는지 알겠느냐. 이리 오라, 그대의 전쟁을 이야기해 보자.')],
	youWin: [L('Beaten at my own table! Good. I would not lend an army to a man who could not do that.', '짐의 상에서 짐이 졌도다! 좋다. 이만한 자가 아니면 군사를 빌려줄 까닭도 없지.')],
	youResign: [L('So soon? Silla gives up a corner more easily than I was told.', '벌써? 신라는 들은 것보다 쉽게 물러서는구나.')]
};
