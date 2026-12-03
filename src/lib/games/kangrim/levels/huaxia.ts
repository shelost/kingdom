import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * Huaxia: Yan in the Warring States, about 300 BC. He crosses the loess of Liaodong, walks the top of
 * Yan's long wall of rammed earth (built in the 290s BC: record), goes through the millet fields and
 * comes to the gate of a walled city. Yan paid in knife money (mingdao): record. The keepers are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const huaxia: LevelFile = {
	id: 'huaxia',
	stop: 'huaxia',
	name: L('Huaxia', '화하'),
	backdrop: 'huaxia',
	heading: -1,
	guardians: [
		{
			id: 'warden',
			name: L('The Warden of the Long Wall', '장성 파수꾼'),
			role: L('keeps the wall of Yan', '연의 장성을 지킨다'),
			asks: L('A man from the east, alone, on the king of Yan\'s wall? Something to eat, and I saw nothing.', '동쪽 사람이 홀로 연왕의 성 위에? 먹을 것을 주면 못 본 걸로 하지.'),
			thanks: L('Rice, in a cake. You eat well over there. Pass.', '쌀로 찐 떡이라. 그쪽은 잘 먹는구나. 지나가라.'),
			dress: { kind: 'guard', robe: '#2e3a4a', trim: '#b89a6a', armour: '#5a4a3a', height: 1.76, beard: true, spear: true },
			gate: 'pass'
		},
		{
			id: 'farmer',
			name: L('The Millet Farmer', '조 농사꾼'),
			role: L('keeps the ford by his field', '밭가 나루를 지킨다'),
			asks: L('The tax men took the millet. Nothing is left but the stalks.', '세리가 조를 다 걷어 갔소. 남은 건 대궁뿐이오.'),
			thanks: L('Go up the ladder I leave by the bank. The road is above.', '둑에 둔 사다리로 올라가시오. 길은 위에 있소.'),
			dress: { kind: 'servant', robe: '#a08c64', trim: '#d8cfb6', legs: '#6a5236', height: 1.66, beard: true }
		},
		{
			id: 'citygate',
			name: L('The Keeper of the City Gate', '성문지기'),
			role: L('keeps the west gate of the city', '성의 서문을 지킨다'),
			asks: L('Knives of bronze are the coin here. Have you a cake instead?', '여기선 청동 칼돈을 쓰지. 대신 떡이라도 있나?'),
			thanks: L('The west road runs to the grass sea. Mind the riders.', '서쪽 길은 풀바다로 이어진다. 말 탄 자들을 조심해라.'),
			dress: { kind: 'guard', robe: '#4a2a26', trim: '#c9b36a', armour: '#6a6f77', height: 1.8, beard: true, grey: true, spear: true },
			gate: 'stone'
		}
	],
	ending: {
		title: L('T', 'h'),
		text: L('연', '나')
	},
	sections: [
		{
			id: 'loess',
			name: L('The loess', '황토 언덕'),
			look: 'loess',
			// prettier-ignore
			rows: [
				'                          o                                     ',
				'                         o o                                    ',
				'                                                                ',
				'                 ooo           o     ooo                        ',
				'                    H                                           ',
				'              o #########   #####               o               ',
				'        c       #########   #####     g    T                    ',
				'#########################   ######################              ',
				'#########################   ######################    H  P S  F ',
				'#########################   ####################################',
				'#########################~~~####################################',
				'#########################~~~####################################',
				'#########################~~~####################################',
			]
		},
		{
			id: 'rampart',
			name: L('The long wall', '장성'),
			look: 'rampart',
			// prettier-ignore
			rows: [
				'                    v    v                                   v    v    v                         ',
				'                                                                                                 ',
				'                                                                                                 ',
				'                                                                                                 ',
				'                                                                                                 ',
				'                                 o                       o                                       ',
				'                                o o    ooo              o o                                      ',
				'                                                                                                 ',
				'                 oooooooooo                     ooo          oooooooooooo     o                  ',
				'                                        g    T     H                                             ',
				'             o #################   #####################   #####################   o     B       ',
				'               #################   #####################   #####################         B       ',
				'        o ######################   #####################   ##########################    B       ',
				'  c       ######################   #####################   ##########################  P B P G F ',
				'################################   #####################   ######################################',
				'################################   #####################   ######################################',
				'################################   #####################   ######################################',
				'################################~~~#####################~~~######################################',
				'################################~~~#####################~~~######################################',
				'################################~~~#####################~~~######################################',
			]
		},
		{
			id: 'millet',
			name: L('The millet fields', '조밭'),
			look: 'millet',
			// prettier-ignore
			rows: [
				'               o                                                                         ',
				'              o o    ooo                                                                 ',
				'                                                                                         ',
				'      ooo                      oo                                                        ',
				'  c   T               g    T        l                                    oooo            ',
				'##############   ##################                                                      ',
				'##############   ##################                                     ======           ',
				'##############   ##################                                                      ',
				'##############   ##################                                                      ',
				'##############   ##################                        ooo                      T  H ',
				'##############   ##################                                  ####################',
				'##############   ################## L     G T  T                     ####################',
				'##############   #######################################    r     #######################',
				'##############~~~#######################################~~~~~~~~~~#######################',
				'##############~~~#######################################~~~~~~~~~~#######################',
				'##############~~~#######################################~~~~~~~~~~#######################',
			]
		},
		{
			id: 'city',
			name: L('The walled city', '성읍'),
			look: 'city',
			// prettier-ignore
			rows: [
				'                                        oooo                      ',
				'                                                                  ',
				'                B           ooo        ======                   H ',
				'                B                                       o ########',
				'                B                                  o      ########',
				' F  E  P      P B P G F      g    T                  #############',
				'##################################################################',
				'##################################################################',
				'##################################################################',
				'##################################################################',
				'##################################################################',
				'##################################################################',
				'##################################################################',
				'##################################################################',
			]
		}
	]
};

export default huaxia;
