import type { GameMeta } from '../core/types';

/** The 2D fighter: a platform fighter on a fortress wall top. Brief: `docs/games/brawl.md`. */
const meta: GameMeta = {
	id: 'brawl',
	en: 'Samhan Brawl',
	ko: '삼한 난투',
	blurb: {
		en: 'A fight on top of a fortress wall at dusk. Every blow you take makes the next one throw you further, and a fighter thrown off the screen three times is out. Kim Yushin, Gyebek, Yeon Gesomun and Jumong, against the computer or a friend at one keyboard.',
		ko: '해 질 녘 산성 성벽 위의 난투입니다. 맞을수록 다음 일격에 더 멀리 날아가고, 화면 밖으로 세 번 날아가면 집니다. 김유신, 계백, 연개소문, 주몽. 컴퓨터와, 또는 한 자판에서 친구와 겨룹니다.'
	},
	genre: { en: '2D Fighter', ko: '2D 대전' },
	category: 'fighters',
	basis: {
		kind: 'invention',
		en: 'Invention. None of this happened, and these four never met: Jumong lived in the first century BC, the other three in the seventh century AD. Their dress and arms are the chronicle’s. The five fires on the beacon tower are the alarm of the later Joseon beacon network (all five lit: battle joined), lent here to an older wall.',
		ko: '지어낸 이야기입니다. 이 넷은 만난 적이 없습니다. 주몽은 기원전 1세기, 나머지 셋은 7세기 사람입니다. 복식과 무기는 연대기를 따랐습니다. 봉수대의 다섯 불은 후대 조선 봉수제의 신호(다섯 개가 모두 오르면 접전)로, 여기서는 더 오래된 성벽에 빌려 왔습니다.'
	},
	icon: 'sports_kabaddi',
	tint: '#b5482a',
	status: 'ready',
	order: 20,
	realm: 'living',
	controls: [
		{ keys: 'A D', touch: { en: 'Stick', ko: '스틱' }, en: 'Run', ko: '달리기' },
		{ keys: 'W', touch: { en: 'Stick up', ko: '스틱 위로' }, en: 'Jump, and once more in the air', ko: '뛰기, 공중에서 한 번 더' },
		{ keys: 'S', touch: { en: 'Stick down', ko: '스틱 아래로' }, en: 'Drop through a hoarding, or fall fast', ko: '나무 마루 아래로 내려서기, 빨리 떨어지기' },
		{ keys: 'J / Space', touch: { en: 'Quick', ko: '빠른' }, en: 'Quick string: press again for the next cut', ko: '빠른 연속 베기: 다시 누르면 이어 벱니다' },
		{ keys: 'K', touch: { en: 'Strong', ko: '강타' }, en: 'Strong blow, aimed with the stick: to the side, up or down', ko: '강한 일격, 스틱으로 겨눕니다: 옆, 위, 아래' },
		{ keys: 'L', touch: { en: 'Special', ko: '특기' }, en: 'Special. With up held, the way back to the wall', ko: '특기. 위를 누른 채면 성벽으로 돌아오는 길' },
		{ keys: 'Shift', touch: { en: 'Guard', ko: '막기' }, en: 'Guard. It wears down while held, and breaks', ko: '막기. 누르는 동안 닳고, 다 닳으면 깨집니다' },
		{ keys: 'Wheel', touch: { en: 'Pinch', ko: '두 손가락' }, en: 'Closer or farther', ko: '가까이, 멀리' },
		{ keys: 'W A S D, F G H R · arrows, , . / M', touch: null, en: 'Two at one keyboard: the left hand and the right', ko: '한 자판에 두 사람: 왼손과 오른손' }
	],
	touch: {
		stick: true,
		buttons: [
			{ id: 'a', en: 'Quick', ko: '빠른' },
			{ id: 'b', en: 'Strong', ko: '강타' },
			{ id: 'c', en: 'Special', ko: '특기' },
			{ id: 'd', en: 'Guard', ko: '막기' }
		]
	},
	load: () => import('./game')
};

export default meta;
