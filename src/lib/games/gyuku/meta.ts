import type { GameMeta } from '../core/types';

/** A real game: polo, with the hwarang. Brief: `docs/games/gyuku.md`. */
const meta: GameMeta = {
	id: 'gyuku',
	en: 'Gyuku',
	ko: '격구',
	blurb: {
		en: 'Polo on the field below the palace. Ride hard with the hwarang, swing the long stick, and drive the ball through the posts.',
		ko: '궁성 아래 마당에서 벌이는 격구. 화랑들과 말을 달리며 장시를 휘둘러 공을 구문 사이로 몰아넣습니다.'
	},
	genre: { en: 'Sport · Polo', ko: '마상 경기' },
	category: 'real',
	with: { en: 'with the Hwarang', ko: '화랑과 함께' },
	basis: {
		kind: 'mixed',
		en: 'Polo is recorded at the Tang court from the seventh century, among Balhae’s envoys in 822, and in Goryeo. No record puts it in Silla: hwarang at polo in Surabol are our invention.',
		ko: '격구는 7세기 당 조정과 822년 발해 사신, 고려의 기록에 보입니다. 신라에서 했다는 기록은 없으며, 서라벌에서 화랑이 격구를 하는 모습은 창작입니다.'
	},
	icon: 'sports_hockey',
	tint: '#2f7d4f',
	status: 'soon',
	order: 150,
	realm: 'living'
	// controls, touch and load are added by the game's builder; see the brief
};

export default meta;
