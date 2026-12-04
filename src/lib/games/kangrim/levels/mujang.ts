import { L } from '../../core/types';
import type { LevelFile } from '../level';

/**
 * Mujangseung: in the Bari gongju the giant who keeps the water of life at the end of the world, and
 * makes Bari work for it three years each at fetching water, cutting wood and tending fire: song. The
 * duel is ours (the song has her work, not fight): he stamps and sends a wave along the ground to jump,
 * throws rocks from above, then kneels, and that is when the red cord can reach him. Drawn on white,
 * near the realm of Heaven.
 *
 * Written by a throwaway generator from pieces (a keeper and his gate, a raft, a swing, a float, falling
 * stones); change the rows by hand freely. The marks are explained in `level.ts`.
 */
const mujang: LevelFile = {
	id: 'mujang',
	stop: 'mujang',
	name: L('Mujangsung', '무장승'),
	backdrop: 'mujang',
	heading: -1,
	mode: 'fight',
	boss: { name: L('Mujangseung, Keeper of the Spring', '무장승'), role: L('keeps the water of life, in the song', '노래 속 생명수를 지킨다'), hp: 3, scale: 2.3, dress: { kind: 'guard', robe: '#3a5a4a', trim: '#e6dfcc', armour: '#6a7a6a', height: 1.9, beard: true, grey: true } },
	guardians: [

	],
	ending: {
		title: L('Water from the spring', '샘물을 얻다'),
		text: L('The giant kneels and fills a gourd from the spring. The cord has held.', '무장승이 무릎을 꿇고, 샘물을 바가지에 담아 준다. 붉은 줄이 버텼다.')
	},
	sections: [
		{
			id: 'spring',
			name: L('The spring', '샘'),
			look: 'spring',
			// prettier-ignore
			rows: [
				'                                                            ',
				'                                                            ',
				'                                                            ',
				'                                                            ',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                                                      ###',
				'###                              ooo                     ###',
				'###                       ooo           ooo              ###',
				'###                                                      ###',
				'###                   ===                                ###',
				'### TE  P   W                                     S   PT ###',
				'############################################################',
				'############################################################',
				'############################################################',
				'############################################################',
			]
		}
	]
};

export default mujang;
