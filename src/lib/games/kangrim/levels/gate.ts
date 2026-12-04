import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Yunchu Gate: the gate of the court of Yeomra, king and judge of the dead, where Kangrim's errand
 * in the Chasa bonpuri ends: song. Haewonmek, the messenger of the dead, keeps it here; the two gate
 * guards are ours. Drawn on black. The end of the road.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const gate: LevelFile = {
	id: 'gate',
	stop: 'gate',
	name: L('Yunchu Gate', '연추문'),
	backdrop: 'gate',
	heading: -1,
	guardians: [
		{
			id: 'guard1',
			name: L('A Guard of the Gate', '문지기 사자'),
			role: L('keeps the outer court', '바깥 뜰을 지킨다'),
			asks: L('A living man at Yeomra\'s door. I have never seen one. What do you bring?', '염라대왕 문 앞에 산 사람이라. 처음 본다. 뭘 가져왔나?'),
			thanks: L('Go in, if you dare. The messenger is waiting.', '감히 들어간다면 들어가라. 사자가 기다린다.'),
			dress: { kind: 'guard', robe: '#141216', trim: '#8a1418', armour: '#2a2830', height: 1.86, spear: true },
			gate: 'spirit'
		},
		{
			id: 'guard2',
			name: L('A Guard of the Gate', '문지기 사자'),
			role: L('keeps the inner court', '안뜰을 지킨다'),
			asks: L('No one has fed the guards of the dead. Ever.', '저승 문지기를 먹인 자는 없었다. 한 번도.'),
			thanks: L('Up, to the last gate. Bow when you see the red register.', '위로, 마지막 문으로. 붉은 명부를 보거든 절하라.'),
			dress: { kind: 'guard', robe: '#141216', trim: '#8a1418', armour: '#2a2830', height: 1.86, spear: true }
		},
		{
			id: 'haewonmek',
			name: L('Haewonmek, Messenger of the Dead', '해원맥'),
			role: L('keeps the Yunchu Gate', '연추문을 지킨다'),
			asks: L('You came here alive, on foot, with rice cakes. The king will want to see you.', '살아서, 걸어서, 떡을 들고 왔구나. 대왕께서 너를 보고자 하실 것이다.'),
			thanks: L('Go in. Your name is already in the register.', '들어가라. 네 이름은 이미 명부에 있다.'),
			cast: 'haewonmek',
			gate: 'spirit'
		}
	],
	ending: {
		title: L('At the Yunchu Gate', '연추문 앞에서'),
		text: L('He stands at Yumla\'s gate with the red cord in his hand. The judge of the dead will come back with him.', '그는 붉은 줄을 쥐고 염라의 문 앞에 선다. 저승의 판관이 그와 함께 돌아갈 것이다.')
	},
	sections: [
		{
			id: 'outer',
			name: L('The outer court', '바깥 뜰'),
			look: 'gate',
			// prettier-ignore
			rows: [
				'                      v    v                                         ',
				'                                                                     ',
				'                                                                     ',
				'                                                                     ',
				'                                                                     ',
				'               o                                                     ',
				'              o o                  B           ooo                   ',
				'                                   B                                 ',
				'      ooo          oooooooooo      B                                 ',
				'  c   T                          P B P G F      g    T  T     P S  F ',
				'##############   ####################################################',
				'##############   ####################################################',
				'##############   ####################################################',
				'##############   ####################################################',
			]
		},
		{
			id: 'inner',
			name: L('The inner court', '안뜰'),
			look: 'gate',
			// prettier-ignore
			rows: [
				'                                  h                                             ',
				'                                                                                ',
				'                                  oo                                            ',
				'                  ooo           oo  oo                                          ',
				'                                                                                ',
				'                                               oo                               ',
				'  c                  m                    c         l                           ',
				'###############          #####          ###########                             ',
				'###############          #####          ###########                             ',
				'###############          #####          ###########                             ',
				'###############          #####          ###########               ooo           ',
				'###############          #####          ###########                             ',
				'###############          #####          ###########                             ',
				'###############          #####          ########### L     G T      g    T       ',
				'###############          #####          ########################################',
				'###############          #####          ########################################',
				'###############          #####          ########################################',
				'###############          #####          ########################################',
			]
		},
		{
			id: 'yunchu',
			name: L('The Yunchu Gate', '연추문'),
			look: 'gate',
			// prettier-ignore
			rows: [
				'                           v    v                                 ',
				'                                                                  ',
				'                                                                  ',
				'                                                                  ',
				'                                                    oooo          ',
				'                                                                  ',
				'                B                       ooo        ======         ',
				'                B                                                 ',
				'                B         oooooooo                                ',
				' F  E  P      P B P G F                  g    T           H  P    ',
				'##################################################################',
				'##################################################################',
				'##################################################################',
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

export default gate;
