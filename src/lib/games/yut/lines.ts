import { L, type Text } from '../core/types';

/**
 * What Yeon Soryu says across the mat. He has held Gesomun by the scruff since boyhood and talks
 * like it: familiar, scolding, teasing, and never formal (반말). Goguryeo's old words: kin, folk, oath.
 * Few lines, each for one thing that happens. Every one is a draft for the author.
 */

export type LineKey = 'open' | 'heTakes' | 'heIsTaken' | 'hisMo' | 'yourMo' | 'heWins' | 'youWin';

export const LINES: Record<LineKey, Text[]> = {
	open: [L('First month, first throw. Go on, boy. The sticks will not bite.', '정월 첫 윷이다. 던져라, 이놈아. 윷가락이 물기야 하겠느냐.')],
	heTakes: [
		L('Back to the gate with you. Who taught you this game? I did.', '도로 가서 앉아라. 이 놀이를 누가 가르쳤더냐. 내가 가르쳤다.'),
		L('You always did run ahead of your own kin.', '넌 어릴 적부터 제 식구보다 앞서 뛰었지.')
	],
	heIsTaken: [
		L('Hah! Thirty winters I have known you, and still no mercy for an old man.', '허, 서른 해를 봤는데 늙은이 사정 한 번을 안 봐주는구나.'),
		L('Take it, take it. You would take the mat too if I let you.', '가져가라, 가져가. 가만두면 멍석째 들고 갈 놈.')
	],
	hisMo: [L('Mo! The sticks know an honest hand.', '모다! 윷가락도 사람을 알아보는 게지.')],
	yourMo: [L('Mo. Your father threw like that. He lost too.', '모라. 네 아비도 꼭 그렇게 던졌다. 그러고도 졌지.')],
	heWins: [L('Sit up straight and lose like a Yeon. Again tomorrow?', '허리 펴라, 져도 연가답게 져야지. 내일 또 놀 테냐?')],
	youWin: [L('Well thrown. Do not grin. It does not suit your face.', '잘 던졌다. 웃지는 마라, 그 낯에 안 어울린다.')]
};
