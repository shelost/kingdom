import { L } from '../../core/types';
import type { LevelFile } from '../level';
import { TUNING } from '../physics';

/**
 * Bukjeok: the grass sea north of the Chinese walls, about 209 to 206 BC, when Modu has killed his father
 * Touman, made himself chanyu of the Xiongnu, and rides east to break the Donghu. Record (Sima Qian's
 * Shiji): the whistling arrow Modu trained his riders to follow, the felt tents and wagons, the horn-backed
 * bow, the burial mounds and the old deer stones. The steppe is flat and dry; there is no river on the
 * whole of it.
 *
 * Played like a runner: he is on horseback at a gallop that carries him by itself (he can rein in),
 * jumping what lies across the road, and the chanyu's riders charge down it at him with a whistle. He has
 * a bow of the steppe: shoot them from the saddle, or jump them. The arrows that rain on the gobi are the
 * riders' volleys. The riders, the hurdles and every place here are ours.
 *
 * Built in walk order by a throwaway generator and mirrored, as he rides west; change the rows by hand
 * freely. The marks are explained in `level.ts`.
 */
const bukjeok: LevelFile = {
	id: 'bukjeok',
	stop: 'bukjeok',
	name: L('Bukjeok', '북적'),
	backdrop: 'bukjeok',
	heading: -1,
	mode: 'ride',
	weapon: 'bow',
	tuning: { run: TUNING.run * 1.5, sprint: TUNING.sprint * 1.5, apexSpeed: TUNING.apexSpeed * 1.4 },
	guardians: [],
	ending: {
		title: L('Past the chanyu', '선우를 지나'),
		text: L('Behind him the whistling arrows fall short. Ahead the grass gives out, and the ground goes up into the sky.', '등 뒤로 우는살이 미치지 못하고 떨어진다. 앞에선 풀이 다하고, 땅이 하늘로 솟는다.')
	},
	sections: [
		{
			id: 'steppe',
			name: L('The grass sea', '풀바다'),
			look: 'steppe',
			// prettier-ignore
			rows: [
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'                                                         o                                                                        ',
				'               o               o               o        o o       o                o                   o                          ',
				'              o o             o o             o o                o o              o o                 o o                         ',
				'                                                                                                                                  ',
				'                                                                                                                                  ',
				'       H       x       P       x       H       x         X        x       H        x       P           x             H   P    S   ',
				'##################################################################################################################################',
				'##################################################################################################################################',
				'##################################################################################################################################',
			]
		},
		{
			id: 'riders',
			name: L('The chanyu\'s riders', '선우의 기병'),
			look: 'kurgan',
			// prettier-ignore
			rows: [
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                                                                                                                                                      ',
				'                         o           o                                   o           o                                               o                ',
				'                        o o         o o                                 o o         o o                                             o o               ',
				'                                                                                                                                                      ',
				'                                                          oooooooo                                            oooooooooo                              ',
				'         R               x     P     x             R                     x     P     x           R                           P       x           c    ',
				'######################################################################################################################################################',
				'######################################################################################################################################################',
				'######################################################################################################################################################',
			]
		},
		{
			id: 'gobi',
			name: L('The edge of the gobi', '고비의 가장자리'),
			look: 'gobi',
			// prettier-ignore
			rows: [
				'                                                                                                                                                                ',
				'                                                                                  v    v                                 v    v    v                            ',
				'                                                                                                                                                                ',
				'                                                                                                                                                                ',
				'                                                                                                                                                                ',
				'                                                                                                                                                                ',
				'                                                                                                                                                                ',
				'                                                             o                                             o                                                    ',
				'                   o                             o          o o          o                       o        o o                              o                    ',
				'                  o o                           o o                     o o                     o o                                       o o                   ',
				'                                                                                                                                                                ',
				'                                                                                                                oooooooo                                        ',
				'   E R   H         x           R                 x           X           x                       x         X                               x               c    ',
				'################################################################################################################################################################',
				'################################################################################################################################################################',
				'################################################################################################################################################################',
			]
		}

	]
};

export default bukjeok;
