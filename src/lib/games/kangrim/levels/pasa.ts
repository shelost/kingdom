import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Land of Fire: Persis under the Seleucid kings, about 240 BC, eighty years after Alexander burned
 * Persepolis, while its own fratarakas keep the fire temples and the Parthians rise in the north. Record:
 * the Royal Road and its post stations (Herodotus), the qanats that carry water under the desert, the
 * walled paradise gardens of Pasargadae with their stone channels, Persepolis on its great terrace with
 * the double-bull capitals, the tomb of Cyrus, the fire altars of the magi, and the fires that burn out of
 * the ground where naphtha seeps (Plutarch tells of them by Ecbatana).
 *
 * Its ways, ours: the ground breathes fire by turns; the qanat is the cool road under the burning
 * ground (either will do); the old mud brick of the terrace gives way under him, so he must keep moving.
 *
 * Built in walk order by a throwaway generator and mirrored, as he walks west; change the rows by hand
 * freely. The marks are explained in `level.ts`.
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
			asks: L('The Greeks burned it eighty years ago. My grandfather stood here. I still do.', '그리스인들이 여든 해 전에 태웠지. 할아버지가 여기 섰고, 나도 아직 서 있다.'),
			thanks: L('West is the sea, and men who build in white stone.', '서쪽은 바다, 흰 돌로 짓는 사람들이다.'),
			dress: { kind: 'guard', robe: '#6a2a4a', trim: '#d8b860', armour: '#8a7a5a', height: 1.8, beard: true, spear: true },
			gate: 'stone'
		}
	],
	ending: {
		title: L('Down the stair of the terrace', '대지의 계단을 내려가다'),
		text: L('The bulls on the broken columns watch him go. West is the sea, and men who build in white stone.', '부러진 기둥 위의 황소들이 그가 가는 것을 지켜본다. 서쪽은 바다, 흰 돌로 짓는 사람들이다.')
	},
	sections: [
		{
			id: 'road',
			name: L('The Royal Road', '왕의 길'),
			look: 'dunes',
			// prettier-ignore
			rows: [
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                                                  ',
				'                                                                                 o     o     o                    ',
				'                 o                                                              o o   o o   o o                   ',
				'                o o                                              oooooo                                           ',
				'                                           B                                                                      ',
				'                                           B                    ########                                          ',
				'     H   P                 f     f       F B   G F   P    ##############         f     f     f                S   ',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
				'################    ##############################################################################################',
			]
		},
		{
			id: 'qanat',
			name: L('The qanat', '카나트'),
			look: 'oasis',
			// prettier-ignore
			rows: [
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'     P       P         l                                                                                                            ',
				'######################                                                                                                              ',
				'######################            o         o         o                                                                             ',
				'######################           o o       o o       o o                                                                            ',
				'######################                                                                                                              ',
				'######################                                                                                                              ',
				'###################### L   G            T      H   T                               f     f     f     f             P           c    ',
				'##################################~~########~~########~~############          #############################   ######################',
				'##################################~~########~~########~~############          #############################   ######################',
				'########################################################################                                      ######################',
				'########################################################################                                      ######################',
				'###########################################################################           oooogooo      oooo      ######################',
				'###########################################################################                                   ######################',
				'###################################################################################~~############~~#################################',
				'###################################################################################~~############~~#################################',
				'####################################################################################################################################',
			]
		},
		{
			id: 'ruins',
			name: L('The terrace of Persepolis', '페르세폴리스의 대지'),
			look: 'ruins',
			// prettier-ignore
			rows: [
				'                                                           v     v                                                                  ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                                                                                                                                    ',
				'                   B                  oooooooooooooooooo                                                                            ',
				'                   B           g                                                           o    o    o    o    o    o               ',
				'     E     H     F B F G                                             P     f     f   P                                         c    ',
				'####################################    iii            iii################################iii  iii  iii  iii  iii  iii##############',
				'####################################         iii  iii     ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
				'####################################                      ##################################                          ##############',
			]
		}

	]
};

export default pasa;
