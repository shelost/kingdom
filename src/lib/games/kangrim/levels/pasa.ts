import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Land of Fire: Persia under Seleucus I, about 300 BC, thirty years after Alexander burned
 * Persepolis. Fire altars of the magi, qanats under the sand, mud brick and date palms, and silver
 * coin are record. The falling embers, the caravan master and the magus who lifts him are ours.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const pasa: LevelFile = {
	id: 'pasa',
	stop: 'pasa',
	name: L('Land of Fire', '파사'),
	backdrop: 'pasa',
	heading: -1,
	guardians: [
		{
			id: 'caravan',
			name: L('The Caravan Master', '대상 우두머리'),
			role: L('keeps the well in the dunes', '모래 언덕의 우물을 지킨다'),
			asks: L('Forty days of dates. I would kill for bread.', '마흔 날을 대추야자만 먹었소. 빵이라면 뭐든 하겠소.'),
			thanks: L('Keep the sun on your left in the morning, and do not stop.', '아침엔 해를 왼편에 두고, 멈추지 마시오.'),
			dress: { kind: 'official', robe: '#4a6a8a', trim: '#e0c890', height: 1.74, beard: true }
		},
		{
			id: 'magus',
			name: L('The Magus at the Fire Altar', '불 제단의 마구스'),
			role: L('keeps the flame of the oasis', '오아시스의 불을 지킨다'),
			asks: L('The fire is fed every hour. Its keeper, less often.', '불은 시간마다 먹이지만, 그 지기는 덜 먹는다.'),
			thanks: L('The good thought, the good word, the good deed. Up you go.', '좋은 생각, 좋은 말, 좋은 행실. 올라가라.'),
			dress: { kind: 'official', robe: '#f4f0e6', trim: '#c8a040', height: 1.76, beard: true, grey: true }
		},
		{
			id: 'ruinguard',
			name: L('The Guard of the Burned Palace', '불탄 궁의 파수'),
			role: L('keeps the stair of the ruin', '폐허의 계단을 지킨다'),
			asks: L('The Greeks burned it thirty years ago. I still stand here.', '그리스인들이 서른 해 전에 태웠지. 나는 아직 여기 서 있다.'),
			thanks: L('West is the sea, and men who build in white stone.', '서쪽은 바다, 흰 돌로 짓는 사람들이다.'),
			dress: { kind: 'guard', robe: '#6a2a4a', trim: '#d8b860', armour: '#8a7a5a', height: 1.8, beard: true, spear: true },
			gate: 'stone'
		}
	],
	ending: {
		title: L('P', 'a'),
		text: L('불', '탄')
	},
	sections: [
		{
			id: 'dunes',
			name: L('The dunes', '모래 언덕'),
			look: 'dunes',
			// prettier-ignore
			rows: [
				'                                                         v    v                                  ',
				'                                                                                                 ',
				'                                                                                                 ',
				'                          o                                                oo                    ',
				'              B          o o                                              o  o                   ',
				'              B                                  oo                                              ',
				'              B                o     ooo        o  o                             o               ',
				'            P B P G F                                                                            ',
				'        o ###############   #####                     oooooooooo     o ###    #####              ',
				'  c       ###############   #####     g    T                           ###    ##### T  P  P S  F ',
				'#########################   ####################    ######################    ###################',
				'#########################   ####################    ######################    ###################',
				'#########################   ####################    ######################    ###################',
				'#########################   ####################    ######################    ###################',
			]
		},
		{
			id: 'oasis',
			name: L('The oasis', '오아시스'),
			look: 'oasis',
			// prettier-ignore
			rows: [
				'               o                                                                    ',
				'              o o    ooo                                                            ',
				'                                                                                    ',
				'      ooo                      oo                                                   ',
				'  c                   g    T        l                                               ',
				'##############   ##################                                                 ',
				'##############   ##################               oooo                              ',
				'##############   ##################                                                 ',
				'##############   ##################              ======                             ',
				'##############   ##################                                    ooo          ',
				'##############   ##################                                                 ',
				'##############   ################## L     G T           T                         P ',
				'##############   ###################################################    r     ######',
				'##############~~~###################################################~~~~~~~~~~######',
				'##############~~~###################################################~~~~~~~~~~######',
				'##############~~~###################################################~~~~~~~~~~######',
			]
		},
		{
			id: 'ruins',
			name: L('The burned palace', '불탄 궁'),
			look: 'ruins',
			// prettier-ignore
			rows: [
				'                                                                                         v    v         ',
				'                                                                                                        ',
				'                                                                                                        ',
				'                                                                         h                              ',
				'                           v    v                                                                       ',
				'                                                                         oo                             ',
				'                                                  ooo                  oo  oo                           ',
				'                                                                                                        ',
				'                                                                                      oooooooooo        ',
				'                                                   g    T  T                     c                    P ',
				'                B                           o #######################          #########################',
				'                B                             #######################          #########################',
				'                B         oooooooo     o ############################          #########################',
				' F  E  P      P B P G F                  ############################          #########################',
				'#####################################################################          #########################',
				'#####################################################################          #########################',
				'#####################################################################          #########################',
				'#####################################################################          #########################',
				'#####################################################################          #########################',
				'#####################################################################          #########################',
				'#####################################################################          #########################',
			]
		}
	]
};

export default pasa;
