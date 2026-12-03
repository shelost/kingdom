import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Infinite Pond (Henggi-mot): a pond without a bottom on the road of the dead, in the Jeju songs.
 * Its stepping slabs and the drowned soul who keeps it are ours. Drawn on black.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const pond: LevelFile = {
	id: 'pond',
	stop: 'pond',
	name: L('Infinite Pond', '헹기못'),
	backdrop: 'pond',
	heading: -1,
	guardians: [
		{
			id: 'drowned',
			name: L('A Drowned Soul', '물에 빠진 넋'),
			role: L('keeps the first slab', '첫 디딤돌을 지킨다'),
			asks: L('I fell in. I am still falling. Do you have anything?', '빠졌다. 아직도 빠지는 중이다. 뭐 없나?'),
			thanks: L('The slabs drift. Wait, and they come to you.', '디딤돌이 떠다닌다. 기다리면 너에게 온다.'),
			dress: { kind: 'servant', robe: '#22202a', trim: '#4a4858', legs: '#16141c', height: 1.66 }
		},
		{
			id: 'counter',
			name: L('The Counter of Slabs', '디딤돌 세는 이'),
			role: L('keeps the middle of the pond', '못 한가운데를 지킨다'),
			asks: L('I count the slabs. There are always one fewer than yesterday.', '디딤돌을 센다. 늘 어제보다 하나씩 적다.'),
			thanks: L('The rope goes up from here. The tree is close.', '여기서 밧줄이 올라간다. 나무가 가깝다.'),
			dress: { kind: 'official', robe: '#1e1c24', trim: '#6a6676', height: 1.7, beard: true, grey: true }
		},
		{
			id: 'pondgate',
			name: L('The Keeper of the Far Bank', '건너편 둑지기'),
			role: L('keeps the far bank', '건너편 둑을 지킨다'),
			asks: L('Nobody reaches this bank dry. Dry and hungry, then.', '이 둑에 젖지 않고 닿는 이가 없는데. 그럼 마르고 배고프겠군.'),
			thanks: L('The Weighing Tree is next. Climb it; that is how they weigh you.', '다음은 저울나무다. 올라라. 그렇게 너를 단다.'),
			dress: { kind: 'guard', robe: '#16141c', trim: '#4a4858', armour: '#26242e', height: 1.8, spear: true },
			gate: 'spirit'
		}
	],
	ending: {
		title: L('O', 'v'),
		text: L('바', '닥')
	},
	sections: [
		{
			id: 'pond1',
			name: L('The near bank', '이쪽 둑'),
			look: 'pond',
			// prettier-ignore
			rows: [
				'                   ooo               ooo        B                     ',
				'                                                B                     ',
				'      ooo                                       B                     ',
				'  c   H               m     T           m     P B P G F        P S  F ',
				'###############           ########          ##########################',
				'###############           ########          ##########################',
				'###############           ########          ##########################',
				'###############           ########          ##########################',
			]
		},
		{
			id: 'pond2',
			name: L('The middle of the pond', '못 한가운데'),
			look: 'pond',
			// prettier-ignore
			rows: [
				'         o                                                                   ',
				'        o o           ooo                                                    ',
				'                                                                             ',
				'                               oo                                            ',
				'  c          T           m          l                                        ',
				'########   ########          ######                                          ',
				'########   ########          ######                                          ',
				'########   ########          ######                                          ',
				'########   ########          ######               ooo             ooo        ',
				'########   ########          ######                                          ',
				'########   ########          ######                                          ',
				'########   ########          ###### L     G T      g    T            m       ',
				'########   ########          #################################           ####',
				'########   ########          #################################           ####',
				'########   ########          #################################           ####',
				'########   ########          #################################           ####',
			]
		},
		{
			id: 'pond3',
			name: L('The far bank', '건너편 둑'),
			look: 'pond',
			// prettier-ignore
			rows: [
				'                B           ooo            ooo                ooo        ',
				'                B                                                        ',
				'                B                                                        ',
				' F  E  P      P B P G F      g    T           m                  m       ',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
				'########################################          ########           ####',
			]
		}
	]
};

export default pond;
