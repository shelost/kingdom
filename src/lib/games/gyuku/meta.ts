import type { GameMeta } from '../core/types';

/** A real game: polo, with the hwarang. Brief: `docs/games/gyuku.md`. */
const meta: GameMeta = {
	id: 'gyuku',
	en: 'Gyuku',
	ko: '격구',
	blurb: {
		en: 'Polo on the field below Wolseong, two hwarang a side. Ride hard, swing the long stick on the side the ball is on, and drive it through the other band’s posts: first to three.',
		ko: '월성 아래 마당에서 화랑이 둘씩 겨루는 격구. 말을 달려 공이 있는 쪽으로 장시를 휘두르고, 상대 무리의 구문 사이로 몰아넣으세요. 먼저 세 골을 넣는 쪽이 이깁니다.'
	},
	genre: { en: 'Sport · Polo', ko: '마상 경기' },
	category: 'real',
	with: { en: 'with the Hwarang', ko: '화랑과 함께' },
	basis: {
		kind: 'mixed',
		en: 'Record: polo was played at the Tang court from the seventh century, Balhae’s envoys played it at the Japanese court in 822, and in Goryeo it was a sport of the court and the army; the stick (jangsi) and the goal gate (gumun) carry their later Joseon names. Ours: no record puts the game in Silla, so hwarang at polo below Wolseong, the Blue and Red bands, and these rules (two a side, boards round the field, first to three) are invention.',
		ko: '기록: 격구는 7세기부터 당 조정에서 행해졌고, 822년에는 발해 사신이 일본 조정에서 격구를 했으며, 고려에서는 궁중과 군대의 경기였습니다. 장시와 구문이라는 이름은 조선 때의 것입니다. 창작: 신라에서 격구를 했다는 기록은 없습니다. 월성 아래에서 격구를 하는 화랑, 청과 홍 두 무리, 그리고 이 규칙(편마다 둘, 경기장을 두른 널판, 먼저 세 골)은 창작입니다.'
	},
	icon: 'sports_hockey',
	tint: '#2f7d4f',
	status: 'ready',
	order: 150,
	realm: 'living',
	controls: [
		{ keys: 'W · S', touch: { en: 'Left thumb, up and down', ko: '왼손 엄지 위아래' }, en: 'spur on, rein in: let go and the horse keeps going', ko: '달리기, 고삐 당기기: 놓아도 말은 계속 달립니다' },
		{ keys: 'A · D', touch: { en: 'Left thumb, left and right', ko: '왼손 엄지 좌우' }, en: 'turn: tight at a walk, wide at a gallop', ko: '돌기: 걸을 때는 좁게, 달릴 때는 넓게' },
		{ keys: 'Space · J', touch: { en: 'Strike', ko: '치기' }, en: 'strike when the ball shines gold; hold to whirl the stick for a harder, wilder stroke', ko: '공이 금빛일 때 치기; 누르고 있으면 장시를 휘돌려 더 세게, 더 거칠게 칩니다' },
		{ keys: 'Shift', touch: { en: 'Spur', ko: '채찍' }, en: 'a burst of speed', ko: '잠깐 더 빨리' },
		{ keys: 'Mouse', touch: { en: 'Drag · pinch', ko: '끌기 · 오므리기' }, en: 'look about; the wheel goes from the saddle to the whole field', ko: '둘러보기; 휠로 안장에서 경기장 전체까지' },
		{ keys: 'M', touch: { en: 'Places', ko: '장소' }, en: 'look at the centre or either gumun', ko: '한가운데나 양쪽 구문 보기' }
	],
	touch: {
		stick: true,
		look: true,
		buttons: [
			{ id: 'a', en: 'Strike', ko: '치기' },
			{ id: 'd', en: 'Spur', ko: '채찍' }
		]
	},
	load: () => import('./game')
};

export default meta;
