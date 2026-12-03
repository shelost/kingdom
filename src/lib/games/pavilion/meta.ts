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
		en: 'Invention: the yearly meeting at the pavilion, its islet and three waters, the servants and their words are the chronicle’s own. Legend: the gods come from the shaman epics of Jeju and the mainland (the Cheonjiwang bonpuri for Daebyul and Sobyul, the Chasa bonpuri for Kangrim, the Igong bonpuri for Hallakgungi, the Princess Bari epic, the Samsin songs) and from Goguryeo’s founding myth (Haemosu, Habek, Yuhwa). Record: Habek’s daughter as Jumong’s mother is on the Gwanggaeto stele of 414. Their dress and their lines are the chronicle’s.',
		ko: '창작: 정자의 연례 모임, 섬과 세 물줄기, 시종들과 그들의 말은 연대기의 것입니다. 전설: 신들은 제주와 뭍의 무속 서사시(대별왕과 소별왕의 천지왕본풀이, 강림의 차사본풀이, 할락궁이의 이공본풀이, 바리공주 무가, 삼신 노래)와 고구려 건국 신화(해모수, 하백, 유화)에서 왔습니다. 기록: 주몽의 어머니가 하백의 딸이라는 것은 414년 광개토왕비에 새겨져 있습니다. 신들의 옷과 말은 연대기의 것입니다.'
	},
	icon: 'groups',
	tint: '#5a2a82',
	status: 'ready',
	order: 120,
	realm: 'living',
	controls: [
		{ keys: 'W A S D', touch: { en: 'Left thumb', ko: '왼손 엄지' }, en: 'walk (Shift runs)', ko: '걷기 (Shift는 달리기)' },
		{ keys: 'E / Space', touch: { en: 'Greet', ko: '인사' }, en: 'greet the god before you', ko: '앞에 계신 신께 인사' },
		{ keys: 'J', touch: { en: 'Bow', ko: '절' }, en: 'bow (bow before you greet)', ko: '절하기 (인사 전에 절하면 더 반기십니다)' },
		{ keys: 'K', touch: { en: 'Sit', ko: '앉기' }, en: 'sit, or get up', ko: '앉기, 일어나기' },
		{ keys: 'L', touch: { en: 'Wave', ko: '손 인사' }, en: 'raise a hand in greeting', ko: '손 들어 인사' },
		{ keys: 'Drag · Wheel', touch: { en: 'Drag · Pinch', ko: '끌기 · 오므리기' }, en: 'look, and zoom out to the whole islet', ko: '둘러보기, 섬 전체로 멀리 보기' },
		{ keys: 'M', touch: { en: 'Places', ko: '장소' }, en: 'go at once to the pavilion or a court’s bank', ko: '정자나 각 궁의 물가로 바로 가기' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Greet', ko: '인사' },
			{ id: 'b', en: 'Bow', ko: '절' },
			{ id: 'c', en: 'Sit', ko: '앉기' },
			{ id: 'd', en: 'Wave', ko: '손 인사' }
		]
	},
	load: () => import('./game')
};

export default meta;
