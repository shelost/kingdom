import { L } from '../../core/types';
import type { LevelFile } from '../level';
import { TUNING } from '../physics';

/**
 * The Twelve Passes: the first road of the dead, from the Chasa bonpuri, where Kangrim's way to the
 * underworld is shown him by the hearth grandmother (Jowang halmang) his wife prayed to. The song is
 * record as song; this road, its ice and its ghosts are ours. Drawn on black, as the realm of the Dead.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const passes: LevelFile = {
	id: 'passes',
	stop: 'passes',
	name: L('Twelve Passes', '열두고개'),
	backdrop: 'passes',
	heading: -1,
	tuning: { decel: TUNING.decel * 0.35, turn: TUNING.turn * 0.55 },
	guardians: [
		{
			id: 'jowang',
			name: L('Jowang Halmang, the Hearth Grandmother', '조왕할망'),
			role: L('keeps the first pass, in the song', '노래 속 첫 고개를 지킨다'),
			asks: L('Your wife fed my hearth every morning. Now feed me, child.', '네 아내가 아침마다 내 부뚜막을 먹였지. 이제 너도 나를 먹여라.'),
			thanks: L('The road is ice from here. Walk soft, and stop early.', '여기서부턴 얼음길이다. 살살 걷고 일찍 멈춰라.'),
			dress: { kind: 'lady', robe: '#e8e0d0', trim: '#8a6a4a', skirt: '#5a5a66', height: 1.52 }
		},
		{
			id: 'wanderer',
			name: L('A Soul Who Lost Count', '고개를 세다 잊은 넋'),
			role: L('keeps the sixth pass', '여섯째 고개를 지킨다'),
			asks: L('Is this the sixth pass or the seventh? I forget when I am hungry.', '여섯째 고개인가 일곱째인가? 배고프면 잊어버린다.'),
			thanks: L('Seventh. Now I know. Go up, go up.', '일곱째다. 이제 알겠다. 올라가라, 올라가.'),
			dress: { kind: 'servant', robe: '#5a5a66', trim: '#8a8a96', legs: '#3a3a44', height: 1.66 }
		},
		{
			id: 'passkeeper',
			name: L('The Keeper of the Twelfth Pass', '열두째 고개지기'),
			role: L('keeps the last pass', '마지막 고개를 지킨다'),
			asks: L('A living man. You smell of rice and smoke.', '산 사람이로군. 쌀과 연기 냄새가 난다.'),
			thanks: L('Three rivers next. Do not drink from any of them.', '다음은 세 강이다. 어느 물도 마시지 마라.'),
			dress: { kind: 'guard', robe: '#2a2a34', trim: '#5a5a66', armour: '#3a3a44', height: 1.82, spear: true },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('Over the twelfth pass', '열두째 고개를 넘다'),
		text: L('The passes of the edge are behind him. Three rivers lie ahead: white, black and red.', '경계의 고개들을 넘었다. 앞에 세 강이 있다. 흰 강, 검은 강, 붉은 강.')
	},
	sections: [
		{
			id: 'passes',
			name: L('The first passes', '첫 고개들'),
			look: 'passes',
			// prettier-ignore
			rows: [
				'                                      v    v                                       ',
				'                                                                                   ',
				'                                                                                   ',
				'                                                                                   ',
				'                                                                                   ',
				'                               o                                                   ',
				'                              o o                                                  ',
				'                                                                                   ',
				'        o     ooo                  oooooooooo     o                                ',
				'  c                                                                                ',
				'##########               o ###   ###################   o     B                     ',
				'##########     g    T      ###   ###################         B                     ',
				'##############################   ########################    B                     ',
				'##############################   ########################  P B P G F     P  P S  F ',
				'##############################   ##################################################',
				'##############################   ##################################################',
				'##############################   ##################################################',
				'##############################   ##################################################',
			]
		},
		{
			id: 'frost',
			name: L('The frozen passes', '얼어붙은 고개'),
			look: 'frost',
			// prettier-ignore
			rows: [
				'        v    v                                                                            ',
				'                                                                                          ',
				'                                                                                          ',
				'                                                                                          ',
				'                                                                                          ',
				'                     o                                                                    ',
				'                    o o    ooo                                                            ',
				'                                                                                          ',
				'       oooooooo                      oo                                                   ',
				'  c                         g    T        l                                               ',
				'####################   ##################                    h                            ',
				'####################   ##################                                                 ',
				'####################   ##################                    oo                   o       ',
				'####################   ##################                  oo  oo                o o      ',
				'####################   ##################                                                 ',
				'####################   ##################                                ooo              ',
				'####################   ################## L     G T                  c   T              P ',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
				'####################   ##################################          ##############   ######',
			]
		},
		{
			id: 'passes2',
			name: L('The twelfth pass', '열두째 고개'),
			look: 'passes',
			// prettier-ignore
			rows: [
				'                                 h                   o                        T  P ',
				'                                                    o o    ooo             o ######',
				'                                 oo                                          ######',
				'                B              oo  oo                                 o ###########',
				'                B                                           g    T      ###########',
				'                B                              o ###   ############################',
				' F  E  P      P B P G F                  c       ###   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
				'#############################          #############   ############################',
			]
		}
	]
};

export default passes;
