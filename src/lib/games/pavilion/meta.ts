import type { GameMeta } from '../core/types';

/** The simulated MMO: the yearly meeting of the three realms, as a lobby to walk about in. Brief: `docs/games/pavilion.md`. */
const meta: GameMeta = {
	id: 'pavilion',
	en: 'Pavilion of the Gods',
	ko: '신들의 정자',
	blurb: {
		en: 'Once a year the gods of the three realms meet on an islet where three rivers join. Walk among them as a servant of one court, bow, and gather their greetings.',
		ko: '한 해에 한 번, 세 강이 만나는 작은 섬에 삼계의 신들이 모입니다. 한 궁의 시종이 되어 그 사이를 거닐며 절하고 인사를 받습니다.'
	},
	genre: { en: 'Simulated MMO', ko: '가상 MMO' },
	category: 'other',
	basis: {
		kind: 'invention',
		en: 'The yearly meeting at the pavilion is the chronicle’s own invention. The gods come from the shaman epics of Jeju and the mainland and from Goguryeo’s founding myth.',
		ko: '정자에서 열리는 연례 모임은 연대기의 창작입니다. 신들은 제주와 뭍의 무속 서사시, 그리고 고구려 건국 신화에서 왔습니다.'
	},
	icon: 'groups',
	tint: '#5a2a82',
	status: 'soon',
	order: 120,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
