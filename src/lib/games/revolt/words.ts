import { L, type Text } from '../core/types';

/**
 * Every word the game shows, in both languages, in one place so the tone can be read at a sitting.
 * It is grave: the record condemns what was done here, and nothing on the screen cheers it.
 * Yeon speaks plainly and roughly; the cards speak as the wiki does and say what is record.
 */

export const W = {
	place: L('South of the fortress', '성 남쪽 열병장'),
	/** The same, for the top of a phone held upright, where the shell's tools need the room. */
	placeShort: L('Review ground', '성 남쪽 열병장'),
	year: L('642, the tenth month', '642년 10월'),
	yeon: L('Yeon Gesomun', '연개소문'),
	yeonRole: L('Eastern Commander', '동부 대가'),
	gukmu: L('The Gukmu', '국무'),
	captain: L('Captain', '대장'),
	glaive: L('Guardsman', '근위병'),
	sword: L('Foot soldier', '보병'),
	crows: L('Five Crows', '다섯 까마귀'),
	ranks: [L('First rank', '제1진'), L('Second rank', '제2진'), L('Third rank', '제3진')],

	/** His one line, as the feast ends behind him and the gate watch looks up. */
	opening: L(
		'The king and his great men sat in the dark and agreed that I should die. So I laid them a feast.',
		'왕과 대가들이 어둠 속에 모여 나를 죽이기로 했다. 그래서 잔치를 차려 줬지.'
	),
	/** The blade checks before the Gukmu. */
	spared: L('The blade stops. He will not cut the Gukmu.', '칼이 멈춘다. 국무는 베지 않는다.'),
	ready: L('The five are loose in their rings. A heavy blow throws them.', '다섯 자루가 고리에서 운다. 강타로 던진다.'),
	readyKey: L('Five Crows: throw all five', '다섯 까마귀: 다섯 자루 던지기'),
	silence: L('Nothing moves on the ground.', '열병장에 움직이는 것이 없다.'),
	gateOpens: L('The gate opens from within.', '성문이 안에서 열린다.'),

	places: L('Places', '둘러보기'),
	placesTitle: L('Look over the ground', '열병장 둘러보기'),
	placesText: L('The fight holds while you look.', '둘러보는 동안 싸움은 멈춥니다.'),
	back: L('Back to Yeon Gesomun', '연개소문에게 돌아가기'),
	backNote: L('Take up the fight again', '싸움을 잇습니다'),
	awnings: L('The banquet awnings', '잔치 차일'),
	awningsNote: L('The feast still laid, and nobody at it', '차려진 채 비어 있는 잔칫상'),
	altar: L('The altar', '제단'),
	altarNote: L('The Gukmu, under the five colours', '오색 천 아래의 국무'),
	gate: L('The south gate', '남문'),
	gateNote: L('The way into the fortress and the palace', '성과 궁궐로 드는 길'),
	whole: L('The whole ground', '열병장 전체'),
	wholeNote: L('From above', '위에서 내려다보기'),

	wonTitle: L('The gate is open', '성문이 열렸다'),
	wonText: L(
		'This fight is ours: the record tells of no battle on the review ground. What it tells is this. In the winter of 642 Yeon Gesomun called the ministers to a review and a feast south of the fortress, and when they had come he killed them all, more than a hundred. He rode into the palace and killed King Youngryu, set the king’s nephew on the throne as King Bojang, and made himself mangniji. The Samguk Sagi, which records it, calls it high treason.',
		'이 싸움은 창작입니다. 기록에는 열병장의 전투가 없습니다. 기록이 전하는 것은 이렇습니다. 642년 겨울, 연개소문은 성 남쪽에 열병과 잔치를 벌여 대신들을 불렀고, 그들이 오자 모두 죽였습니다. 백여 명이었습니다. 그는 궁궐로 달려 들어가 영류왕을 죽이고 왕의 조카를 보장왕으로 세운 뒤 스스로 막리지가 되었습니다. 이를 적은 『삼국사기』는 그 일을 대역이라 했습니다.'
	),
	lostTitle: L('He falls on the review ground', '열병장에 쓰러지다'),
	lostText: L(
		'The record has no such ending. In it the plot against him leaked, the feast was laid, and the ministers who came to it were killed, more than a hundred; then he rode into the palace and killed the king. Yeon Gesomun lived, and ruled Goguryeo for more than twenty years.',
		'기록에는 이런 결말이 없습니다. 기록에서는 그를 죽이려던 모의가 새어 나갔고, 잔치가 차려졌으며, 거기 온 대신 백여 명이 죽었습니다. 그는 궁궐로 달려 들어가 왕을 죽였습니다. 연개소문은 살아남아 스무 해 넘게 고구려를 다스렸습니다.'
	)
} as const;

export const standing = (rank: number, n: number): Text => {
	const r = W.ranks[rank] ?? W.ranks[0];
	return L(`${r.en} · ${n} standing`, `${r.ko} · ${n}명`);
};
