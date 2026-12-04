import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * The Land of Earth: the Ganga plain under Ashoka Maurya, about 250 BC, some years after the war in
 * Kalinga turned him to the Buddha's teaching. Record: his polished pillars with their lion capitals and
 * edicts along the roads, the brick stupas he raised over the relics, the stone seat he set under the
 * bodhi tree at Bodh Gaya, palm-leaf books, Pataliputra's long timber wall (Megasthenes saw it), the
 * punch-marked silver bars, the war elephants. Ours: the seat that brings up the lotus leaves when he
 * sits still on it, the sutra that keeps the ghosts off him, and the keepers.
 *
 * No weapon here: it is the land of the king who gave up the sword. He is given stillness instead.
 *
 * Built in walk order by a throwaway generator and mirrored, as he walks west; change the rows by hand
 * freely. The marks are explained in `level.ts`.
 */
const chunchuk: LevelFile = {
	id: 'chunchuk',
	stop: 'chunchuk',
	name: L('Land of Earth', '천축'),
	backdrop: 'chunchuk',
	heading: -1,
	guardians: [
		{
			id: 'ascetic',
			name: L('The Wandering Ascetic', '떠도는 수행자'),
			role: L('keeps the road by the banyan', '반얀나무 곁 길을 지킨다'),
			asks: L('I own a bowl and nothing else. The bowl is empty.', '나는 바리때 하나뿐이고, 그것도 비었소.'),
			thanks: L('All that walks the road walks toward an ending. Go gently.', '길을 걷는 모든 것은 끝을 향해 걷소. 살살 가시오.'),
			dress: { kind: 'monk', robe: '#c8a050', height: 1.7, skin: '#9a6a48' }
		},
		{
			id: 'wallwarden',
			name: L('The Warden of the Timber Wall', '나무 성벽지기'),
			role: L('keeps a gate of Pataliputra', '파탈리푸트라의 문을 지킨다'),
			asks: L('Sixty-four gates in this wall, and I keep the hungriest.', '이 성벽엔 문이 예순네 개, 나는 그중 제일 배고픈 문을 지키지.'),
			thanks: L('West, past the deserts, they worship fire.', '서쪽 사막 너머에선 불을 섬기오.'),
			dress: { kind: 'guard', robe: '#e8e0cc', trim: '#c8301e', armour: '#8a6a3a', height: 1.78, skin: '#8a5a3a', beard: true, spear: true },
			gate: 'palisade'
		}
	],
	ending: {
		title: L('Out by the west gate of Pataliputra', '파탈리푸트라의 서문을 나서다'),
		text: L('An edict cut in the last pillar asks every traveller to go gently. West of it the land dries, and the fires of the magi burn.', '마지막 돌기둥에 새긴 칙령이 모든 길손에게 부드럽게 가라고 이른다. 그 서쪽으로 땅이 마르고, 마기의 불이 탄다.')
	},
	sections: [
		{
			id: 'plain',
			name: L('The road of the pillars', '돌기둥의 길'),
			look: 'plain',
			// prettier-ignore
			rows: [
				'                                                                                                                ',
				'                                                                                                                ',
				'                                                                                                                ',
				'                                                                                                                ',
				'                                                                                                                ',
				'                                           o                                                                    ',
				'                 o                        o o                         oooooo                                    ',
				'                o o                                                   ======                                    ',
				'                             B                                                                                  ',
				'       g                     B            ####         g           g             g                              ',
				'   P       u               F B F G P      #### T             H                       P       u          P   S   ',
				'################    ############################################################################################',
				'################    ############################################################################################',
				'################    ############################################################################################',
			]
		},
		{
			id: 'bodhi',
			name: L('Under the bodhi tree', '보리수 아래'),
			look: 'ganga',
			// prettier-ignore
			rows: [
				'                                                                                                                        ',
				'                                                                                                                        ',
				'                                                                                                                        ',
				'                                                                                                                        ',
				'                                                                                                                        ',
				'                                                                                                                        ',
				'                  oooooooooo                                                                                            ',
				'                                                                                                                        ',
				'                                                                                                                        ',
				'                                   g             g              o   o   o   o   o   o   o   o   o                       ',
				'         P             r                 H             T                                                Z          c    ',
				'################~~~~~~~~~~~~~~################################~**~~**~~**~~**~~**~~**~~**~~**~~**~######################',
				'################~~~~~~~~~~~~~~################################~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~######################',
				'################~~~~~~~~~~~~~~################################~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~######################',
			]
		},
		{
			id: 'pataliputra',
			name: L('Pataliputra', '파탈리푸트라'),
			look: 'pataliputra',
			// prettier-ignore
			rows: [
				'                                                   v     v                                              ',
				'                                                                                                        ',
				'                                                                                                        ',
				'                                                                                                        ',
				'                                                                                                        ',
				'                                                                                                        ',
				'                                                                 o      oooooo                          ',
				'                                                                o o     ======                          ',
				'                         B                                                                              ',
				'                         B                   g                                                          ',
				'   E         H     P   F B F G       T                                             P       H       c    ',
				'################################################################    ####################################',
				'################################################################    ####################################',
				'################################################################    ####################################',
			]
		}

	]
};

export default chunchuk;
