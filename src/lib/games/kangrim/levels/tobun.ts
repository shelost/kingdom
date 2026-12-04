import { L } from '../../core/types';
import type { LevelFile } from '../level';
import { TUNING } from '../physics';

/**
 * The Land of Air: the high plateau, about 230 BC, a thousand years before any Tibetan empire and before
 * Buddhism came there. Qiang herders, yaks, standing stones: record. Their stone watchtowers are told of
 * from the Han on (record, a little later than here). No prayer flags, which are much later. The whole
 * level stands high, above the cloud: the ground sits high on the screen with the drop below it. The air
 * is thin: his breath runs down, and he slows, until he takes up a goatskin of air (ours); he falls slower
 * here too (tuning, ours), and the gaps are wide.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const tobun: LevelFile = {
	id: 'tobun',
	stop: 'tobun',
	name: L('Land of Air', '토번'),
	backdrop: 'tobun',
	heading: -1,
	thin: true,
	eye: -0.1,
	tuning: { gravityDown: TUNING.gravityDown * 0.8, maxFall: TUNING.maxFall * 0.85 },
	guardians: [
		{
			id: 'yakherd',
			name: L('The Yak Herder', '야크 치는 이'),
			role: L('keeps the high pasture', '높은 풀밭을 지킨다'),
			asks: L('Up here nothing grows but grass and wind. Is that rice?', '여기선 풀과 바람밖에 자라지 않네. 그게 쌀인가?'),
			thanks: L('Jump wide. The air holds you longer up here.', '넓게 뛰게. 이 높이에선 바람이 오래 붙들어 주지.'),
			dress: { kind: 'servant', robe: '#6a4a3a', trim: '#e0d0b0', legs: '#4a3428', height: 1.7, beard: true }
		},
		{
			id: 'towerkeeper',
			name: L('The Keeper of the Stone Tower', '돌탑지기'),
			role: L('keeps the tower under the snow', '눈 아래 돌탑을 지킨다'),
			asks: L('I have watched this pass all winter on dried cheese.', '마른 치즈로 겨우내 이 고개를 지켰소.'),
			thanks: L('The rope basket will take you up the face.', '밧줄 바구니가 벼랑 위로 올려 줄 것이오.'),
			dress: { kind: 'official', robe: '#7a5a48', trim: '#d8c8a8', height: 1.72, beard: true, grey: true }
		},
		{
			id: 'cairnkeeper',
			name: L('The Keeper of the Last Cairn', '마지막 돌무더기지기'),
			role: L('keeps the way down', '내려가는 길을 지킨다'),
			asks: L('Every stone here was carried up by someone who meant to come back.', '여기 돌은 다 돌아오려던 이들이 지고 올라온 것이오.'),
			thanks: L('Below are the rivers of the south, and the elephants.', '아래로는 남쪽의 강, 그리고 코끼리들이오.'),
			dress: { kind: 'servant', robe: '#8a6a4a', trim: '#c8b090', legs: '#5a4430', height: 1.66, beard: true, grey: true },
			gate: 'stone'
		}
	],
	ending: {
		title: L('Down from the roof of the world', '세상의 지붕에서 내려오다'),
		text: L('Below the last cairn the rivers run south, warm and wide, to the land of elephants.', '마지막 돌무더기 아래로 강들이 따뜻하고 넓게 남쪽으로, 코끼리의 땅으로 흐른다.')
	},
	sections: [
		{
			id: 'plateau',
			name: L('The high pasture', '높은 풀밭'),
			look: 'plateau',
			// prettier-ignore
			rows: [
				'         oo                                                                ',
				'        o  o                                                               ',
				'                                       oo                 oo               ',
				'               o     B                o  o    ooo        o  o              ',
				'  c                  B                                                     ',
				'########    #####    B        ooo                                          ',
				'########    #####  P B P G F  H                g    a            H  P S  F ',
				'########    ##########################    ###############    ##############',
				'                 #####################    ###############    ##############',
				'                 #####################    ###############    ##############',
				'                                                                           ',
				'                                                                           ',
				'                                                                           ',
			]
		},
		{
			id: 'snow',
			name: L('The snow pass', '눈 고개'),
			look: 'snow',
			// prettier-ignore
			rows: [
				'                     h                                                                               ',
				'                                                                                                     ',
				'                    ooo                                                                              ',
				'                   o   o                                                                             ',
				'                  o     o                                                                            ',
				'      ooo                         oo                                                                 ',
				'  c        a                 c         l                                                             ',
				'################           ###########                                              h                ',
				'################           ###########                                                               ',
				'################           ###########                           oo                ooo               ',
				'                                                     ooo        o  o              o   o              ',
				'                                                                                 o     o             ',
				'                                                                                                     ',
				'                                       L     G T      g    T              a                 c   T  H ',
				'                                      ##########################    ###########           ###########',
				'                                      ##########################    ###########           ###########',
				'                                      ##########################    ###########           ###########',
				'                                                                                                     ',
				'                                                                                                     ',
				'                                                                                                     ',
				'                                                                                                     ',
				'                                                                                                     ',
			]
		},
		{
			id: 'scree',
			name: L('The scree', '돌 비탈'),
			look: 'scree',
			// prettier-ignore
			rows: [
				'                                                                        v    v              ',
				'                                                                                            ',
				'                                                                                            ',
				'                                                                                            ',
				'                                         v    v                                             ',
				'                                                                                            ',
				'                                                                                            ',
				'                                                           oo                             H ',
				'                                                          o  o       oooooooooo     o ######',
				'                                                                                a     ######',
				'                B           ooo                                  o #########################',
				'                B                                                  ###################      ',
				'                B                     oooooooooo     o ###    ########################      ',
				' F  E  P   a  P B P G F      g    T               a    ###    #####                         ',
				'##########################################################    #####                         ',
				'#######################################################                                     ',
				'#######################################################                                     ',
				'                                                                                            ',
				'                                                                                            ',
				'                                                                                            ',
				'                                                                                            ',
				'                                                                                            ',
				'                                                                                            ',
			]
		}
	]
};

export default tobun;
