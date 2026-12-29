/**
 * Kingdom of the Lord: the forty who ruled, and the sides they took.
 * The verdict on each ruler is the book’s own, at the verse named. Regnal years follow
 * Edwin Thiele’s chronology; older co-regencies are left out, so a reign can be shorter here
 * than the number the text gives. Where the sides sit on the graph is our reading.
 */
import { originalName } from './names';

/**
 * right: “did that which was right”, and the high places came down. partly: did right, but
 * the high places or the calves stayed. evil: “did evil in the sight of the LORD”, or its like.
 * none: the text gives no verdict.
 */
export type Verdict = 'right' | 'partly' | 'evil' | 'none';

export const VERDICTS: { id: Verdict; en: string; ko: string }[] = [
	{ id: 'right', en: 'Did right', ko: '정직히 행했다' },
	{ id: 'partly', en: 'Did right, but the shrines stayed', ko: '정직했으나 산당은 남았다' },
	{ id: 'evil', en: 'Did evil', ko: '악을 행했다' },
	{ id: 'none', en: 'No verdict given', ko: '평가 없음' }
];

export type Realm = 'israel' | 'judah';

export type SideId = 'david' | 'calves' | 'omri' | 'yehu' | 'altars' | 'reform' | 'mantle' | 'yoke' | 'broken';

export type Side = {
	id: SideId;
	en: string;
	ko: string;
	/** What they hold to, in one line. */
	lineEn: string;
	lineKo: string;
	/** Names in `$lib/kings/names`. */
	people: string[];
	/** 0 fights the empires, 100 pays them. */
	pays: number;
	/** 0 has every god, 100 has the LORD alone. */
	alone: number;
};

export const SIDES: Side[] = [
	{
		id: 'mantle',
		en: 'The mantle',
		ko: '겉옷',
		lineEn: 'One God, and no king is too big to be told so.',
		lineKo: '하나님은 한 분이고, 그 말을 못 들을 만큼 큰 왕은 없다.',
		people: ['Eliyahu', 'Elisha', 'Mikayehu'],
		pays: 41,
		alone: 95
	},
	{
		id: 'yoke',
		en: 'The yoke',
		ko: '멍에',
		lineEn: 'God sent Babel, so pay it and live.',
		lineKo: '바벨론은 하나님이 보내셨으니, 섬기고 살라.',
		people: ['Yirmeyahu', 'Baruk', 'Gedalyahu'],
		pays: 86,
		alone: 90
	},
	{
		id: 'reform',
		en: 'The scroll',
		ko: '두루마리',
		lineEn: 'Pull down every shrine, and stop paying.',
		lineKo: '산당을 다 헐고, 조공도 끊는다.',
		people: ['Hizqiyahu', 'Yoshiyahu', 'Hulda'],
		pays: 13,
		alone: 82
	},
	{
		id: 'david',
		en: 'The lamp',
		ko: '등불',
		lineEn: 'Dawid’s family keeps the throne, whatever it takes.',
		lineKo: '무슨 일이 있어도 왕위는 다윗의 집에 둔다.',
		people: ['Shelomo', 'Asa', 'Yehoshapat'],
		pays: 58,
		alone: 66
	},
	{
		id: 'broken',
		en: 'The broken yoke',
		ko: '꺾은 멍에',
		lineEn: 'God is on our side, and it’ll be over in two years.',
		lineKo: '하나님은 우리 편이고, 두 해면 끝난다.',
		people: ['Hananya', 'Yehoyaqim', 'Tsidqiyahu'],
		pays: 16,
		alone: 60
	},
	{
		id: 'yehu',
		en: 'The chariot',
		ko: '병거',
		lineEn: 'Kill Baal’s people, keep the calves, and pay Ashur.',
		lineKo: '바알의 사람들은 죽이고, 송아지는 두고, 앗수르에는 바친다.',
		people: ['Yehu', 'Yehonadab'],
		pays: 82,
		alone: 35
	},
	{
		id: 'calves',
		en: 'The calves',
		ko: '송아지',
		lineEn: 'It’s the same God, only closer to home.',
		lineKo: '같은 하나님이다. 집에서 더 가까울 뿐이다.',
		people: ['Yarobam', 'Basha', 'Hoshea'],
		pays: 45,
		alone: 29
	},
	{
		id: 'omri',
		en: 'The painted eye',
		ko: '눈 화장',
		lineEn: 'Marry the sea trade, and give its gods a house.',
		lineKo: '바다 장사와 혼인하고, 그 신들에게 집을 지어 준다.',
		people: ['Ahab', 'Izebel', 'Atalya'],
		pays: 24,
		alone: 12
	},
	{
		id: 'altars',
		en: 'The new altar',
		ko: '새 제단',
		lineEn: 'Whatever the empire worships, build one here.',
		lineKo: '제국이 섬기는 것이면 여기에도 하나 짓는다.',
		people: ['Ahaz', 'Menashe', 'Amon'],
		pays: 87,
		alone: 10
	}
];

export type Ruler = {
	id: string;
	/** In `$lib/kings/names`. */
	name: string;
	/** “II”, for the second Yarobam. */
	nth?: string;
	realm: Realm;
	from: number;
	to: number;
	/** The reign, when it is easier to say than to subtract. */
	reign?: { en: string; ko: string };
	verdict: Verdict;
	/** Where the text says so. */
	ref: string;
	side: SideId;
	/** Killed in office, or by the one who took it. */
	killed?: boolean;
	en: string;
	ko: string;
};

export const RULERS: Ruler[] = [
	{ id: 'shelomo', name: 'Shelomo', realm: 'judah', from: 970, to: 931, verdict: 'evil', ref: '1 Melakim 11:6', side: 'david', en: 'Asked for wisdom, built the Temple, and then built shrines for his wives’ gods.', ko: '지혜를 구하고 성전을 지었고, 그다음에는 아내들의 신당을 지었다.' },

	{ id: 'rehavam', name: 'Rehabam', realm: 'judah', from: 931, to: 913, verdict: 'evil', ref: '1 Melakim 14:22; 2 Dibre-Hayamim 12:14', side: 'david', en: 'Lost ten tribes with one answer, and the gold shields five years later.', ko: '대답 하나로 열 지파를, 다섯 해 뒤에는 금 방패를 잃었다.' },
	{ id: 'aviyam', name: 'Abiyam', realm: 'judah', from: 913, to: 911, verdict: 'evil', ref: '1 Melakim 15:3', side: 'david', en: 'Three years, doing what his father did.', ko: '세 해 동안 아버지가 하던 대로 했다.' },
	{ id: 'asa', name: 'Asa', realm: 'judah', from: 911, to: 870, verdict: 'partly', ref: '1 Melakim 15:11–14', side: 'david', en: 'Burned the queen mother’s idol. The high places stayed.', ko: '태후의 우상을 불살랐다. 산당은 남았다.' },
	{ id: 'yehoshafat', name: 'Yehoshapat', realm: 'judah', from: 870, to: 848, verdict: 'partly', ref: '1 Melakim 22:43', side: 'david', en: 'A good king with bad friends. He married his son to Ahab’s family.', ko: '좋은 왕이었지만 친구를 잘못 두었다. 아들을 아합 집안에 장가보냈다.' },
	{ id: 'yehoram-j', name: 'Yehoram', realm: 'judah', from: 848, to: 841, verdict: 'evil', ref: '2 Melakim 8:18', side: 'omri', en: 'Atalya’s husband. Edom broke away while he was king.', ko: '아달랴의 남편. 그의 때에 에돔이 떨어져 나갔다.' },
	{ id: 'ahazyahu-j', name: 'Ahazyahu', realm: 'judah', from: 841, to: 841, reign: { en: 'one year', ko: '한 해' }, verdict: 'evil', ref: '2 Melakim 8:27', side: 'omri', killed: true, en: 'Went to visit his uncle, and was there when Yehu came.', ko: '외삼촌을 보러 갔다가, 예후가 온 날 거기 있었다.' },
	{ id: 'atalya', name: 'Atalya', realm: 'judah', from: 841, to: 835, verdict: 'none', ref: '2 Melakim 11', side: 'omri', killed: true, en: 'The only queen to rule. She killed her grandsons for it, and missed one.', ko: '홀로 다스린 유일한 여왕. 그러려고 손자들을 죽였고, 하나를 놓쳤다.' },
	{ id: 'yoash-j', name: 'Yoash', realm: 'judah', from: 835, to: 796, verdict: 'partly', ref: '2 Melakim 12:2–3', side: 'david', killed: true, en: 'The one she missed. He did right as long as the priest who raised him was alive.', ko: '그 놓친 하나. 길러 준 제사장이 살아 있는 동안에는 정직했다.' },
	{ id: 'amatsya', name: 'Amatsya', realm: 'judah', from: 796, to: 767, verdict: 'partly', ref: '2 Melakim 14:3–4', side: 'david', killed: true, en: 'Picked a fight with the north, and lost a piece of Yerushalayim’s wall.', ko: '북쪽에 싸움을 걸었다가 예루살렘 성벽을 잃었다.' },
	{ id: 'uziyahu', name: 'Uzziyahu', realm: 'judah', from: 767, to: 740, verdict: 'partly', ref: '2 Melakim 15:3–5', side: 'david', en: 'The text gives him fifty-two years, and he spent the last of them alone, a leper.', ko: '본문은 쉰두 해를 말한다. 마지막은 나병으로 홀로 지냈다.' },
	{ id: 'yotam', name: 'Yotam', realm: 'judah', from: 740, to: 732, verdict: 'partly', ref: '2 Melakim 15:34–35', side: 'david', en: 'Ran the country for his sick father, and built a gate.', ko: '병든 아버지를 대신해 나라를 돌보았고, 문 하나를 지었다.' },
	{ id: 'ahaz', name: 'Ahaz', realm: 'judah', from: 732, to: 715, verdict: 'evil', ref: '2 Melakim 16:2–4', side: 'altars', en: 'Saw an altar in Dammeseq and sent the drawings home.', ko: '다메섹에서 제단을 보고 그 도면을 집으로 보냈다.' },
	{ id: 'hizkiyahu', name: 'Hizqiyahu', realm: 'judah', from: 715, to: 686, verdict: 'right', ref: '2 Melakim 18:3–5', side: 'reform', en: 'Pulled down the high places, stopped paying Ashur, and was still king the morning after.', ko: '산당을 헐고 앗수르에 조공을 끊었고, 이튿날 아침에도 왕이었다.' },
	{ id: 'menashe', name: 'Menashe', realm: 'judah', from: 686, to: 642, verdict: 'evil', ref: '2 Melakim 21:2–6', side: 'altars', en: 'His son. He put all of it back, and ruled longer than anyone.', ko: '그의 아들. 모두 되돌려 놓았고, 누구보다 오래 다스렸다.' },
	{ id: 'amon', name: 'Amon', realm: 'judah', from: 642, to: 640, verdict: 'evil', ref: '2 Melakim 21:20–23', side: 'altars', killed: true, en: 'Two years, and then his own servants.', ko: '두 해, 그리고 자기 신하들의 손.' },
	{ id: 'yoshiyahu', name: 'Yoshiyahu', realm: 'judah', from: 640, to: 609, verdict: 'right', ref: '2 Melakim 22:2; 23:25', side: 'reform', killed: true, en: 'King at eight. He found the book, did what it said, and died at Megiddo.', ko: '여덟 살에 왕. 책을 찾아 그대로 했고, 므깃도에서 죽었다.' },
	{ id: 'yehoahaz-j', name: 'Yehoahaz', realm: 'judah', from: 609, to: 609, reign: { en: 'three months', ko: '석 달' }, verdict: 'evil', ref: '2 Melakim 23:32', side: 'david', en: 'The people’s choice. Mitsrayim took him away in chains.', ko: '백성이 세운 왕. 애굽이 묶어 갔다.' },
	{ id: 'yehoyakim', name: 'Yehoyaqim', realm: 'judah', from: 609, to: 598, verdict: 'evil', ref: '2 Melakim 23:37', side: 'broken', en: 'Mitsrayim’s choice. He cut up Yirmeyahu’s scroll and burned it a strip at a time.', ko: '애굽이 세운 왕. 예레미야의 두루마리를 조각조각 베어 태웠다.' },
	{ id: 'yehoyakhin', name: 'Yehoyakin', realm: 'judah', from: 598, to: 597, reign: { en: 'three months', ko: '석 달' }, verdict: 'evil', ref: '2 Melakim 24:9', side: 'david', en: 'Eighteen. He opened the gates, and he is the one telling the story.', ko: '열여덟. 성문을 열었고, 이 이야기를 들려주는 사람이다.' },
	{ id: 'tsidkiyahu', name: 'Tsidqiyahu', realm: 'judah', from: 597, to: 586, verdict: 'evil', ref: '2 Melakim 24:19', side: 'broken', en: 'Asked Yirmeyahu what to do, in secret, and then didn’t do it.', ko: '예레미야에게 몰래 길을 묻고는, 그대로 하지 않았다.' },

	{ id: 'yarovam', name: 'Yarobam', realm: 'israel', from: 931, to: 910, verdict: 'evil', ref: '1 Melakim 14:9', side: 'calves', en: 'Made two calves so that nobody would go home to Yerushalayim.', ko: '아무도 예루살렘으로 돌아가지 않게 송아지 둘을 만들었다.' },
	{ id: 'nadav', name: 'Nadab', realm: 'israel', from: 910, to: 909, verdict: 'evil', ref: '1 Melakim 15:26', side: 'calves', killed: true, en: 'Yarobam’s son. Basha killed him in the field.', ko: '여로보암의 아들. 바아사가 싸움터에서 죽였다.' },
	{ id: 'basha', name: 'Basha', realm: 'israel', from: 909, to: 886, verdict: 'evil', ref: '1 Melakim 15:34', side: 'calves', en: 'Killed Yarobam’s whole family, and kept his calves.', ko: '여로보암의 온 집안을 죽이고, 송아지는 두었다.' },
	{ id: 'ela', name: 'Ela', realm: 'israel', from: 886, to: 885, verdict: 'evil', ref: '1 Melakim 16:13', side: 'calves', killed: true, en: 'Killed while he was getting drunk at his steward’s house.', ko: '궁내대신의 집에서 술에 취해 있다가 죽었다.' },
	{ id: 'zimri', name: 'Zimri', realm: 'israel', from: 885, to: 885, reign: { en: 'seven days', ko: '이레' }, verdict: 'evil', ref: '1 Melakim 16:19', side: 'calves', en: 'Seven days, and then he burned the palace down with himself in it.', ko: '이레 만에 왕궁에 불을 지르고 그 안에서 죽었다.' },
	{ id: 'omri', name: 'Omri', realm: 'israel', from: 885, to: 874, verdict: 'evil', ref: '1 Melakim 16:25', side: 'omri', en: 'Bought a hill and built Shomeron. Ashur called the country by his name for more than a century.', ko: '산 하나를 사서 사마리아를 지었다. 앗수르는 백 년 넘게 나라를 그의 이름으로 불렀다.' },
	{ id: 'ahav', name: 'Ahab', realm: 'israel', from: 874, to: 853, verdict: 'evil', ref: '1 Melakim 16:30', side: 'omri', killed: true, en: 'Wanted a vineyard, and sulked until Izebel got it for him.', ko: '포도원을 갖고 싶어 앓아누웠고, 이세벨이 얻어다 주었다.' },
	{ id: 'ahazyahu-i', name: 'Ahazyahu', realm: 'israel', from: 853, to: 852, verdict: 'evil', ref: '1 Melakim 22:52', side: 'omri', en: 'Fell through a lattice, and asked the wrong god about it.', ko: '난간에서 떨어졌고, 엉뚱한 신에게 물었다.' },
	{ id: 'yoram-i', name: 'Yoram', realm: 'israel', from: 852, to: 841, verdict: 'evil', ref: '2 Melakim 3:2–3', side: 'omri', killed: true, en: 'Took down his father’s Baal, which is why the text says he wasn’t as bad as his parents.', ko: '아버지의 바알 기둥을 치웠다. 그래서 부모만큼은 아니었다고 적혀 있다.' },
	{ id: 'yehu', name: 'Yehu', realm: 'israel', from: 841, to: 814, verdict: 'partly', ref: '2 Melakim 10:30–31', side: 'yehu', en: 'God thanked him for ending Ahab’s family. He kept the calves.', ko: '아합의 집을 끝낸 일로 칭찬을 들었다. 송아지는 두었다.' },
	{ id: 'yehoahaz-i', name: 'Yehoahaz', realm: 'israel', from: 814, to: 798, verdict: 'evil', ref: '2 Melakim 13:2', side: 'yehu', en: 'Aram left him fifty horsemen and ten chariots.', ko: '아람이 그에게 남긴 것은 마병 오십과 병거 열이었다.' },
	{ id: 'yoash-i', name: 'Yoash', realm: 'israel', from: 798, to: 782, verdict: 'evil', ref: '2 Melakim 13:11', side: 'yehu', en: 'Wept over Elisha, and stopped at three arrows.', ko: '엘리사를 보며 울었고, 화살 세 번에서 그쳤다.' },
	{ id: 'yarovam-2', name: 'Yarobam', nth: 'II', realm: 'israel', from: 782, to: 753, verdict: 'evil', ref: '2 Melakim 14:24', side: 'yehu', en: 'The richest years the north ever had. Amos came to say what they were built on.', ko: '북쪽이 가장 부유했던 때. 아모스가 와서 그것이 무엇 위에 섰는지 말했다.' },
	{ id: 'zekharya', name: 'Zekarya', realm: 'israel', from: 753, to: 752, reign: { en: 'six months', ko: '여섯 달' }, verdict: 'evil', ref: '2 Melakim 15:9', side: 'yehu', killed: true, en: 'The fourth generation, as promised. Then it stopped.', ko: '약속대로 사 대째. 거기서 끝났다.' },
	{ id: 'shallum', name: 'Shallum', realm: 'israel', from: 752, to: 752, reign: { en: 'one month', ko: '한 달' }, verdict: 'none', ref: '2 Melakim 15:13', side: 'calves', killed: true, en: 'One month.', ko: '한 달.' },
	{ id: 'menahem', name: 'Menahem', realm: 'israel', from: 752, to: 742, verdict: 'evil', ref: '2 Melakim 15:18', side: 'calves', en: 'Taxed every rich man fifty shekels to pay Ashur to go away.', ko: '부자마다 쉰 세겔씩 걷어, 앗수르에 주고 돌려보냈다.' },
	{ id: 'pekahya', name: 'Peqahya', realm: 'israel', from: 742, to: 740, verdict: 'evil', ref: '2 Melakim 15:24', side: 'calves', killed: true, en: 'Killed in the palace by his own captain.', ko: '왕궁에서 자기 장관에게 죽었다.' },
	{ id: 'pekah', name: 'Peqah', realm: 'israel', from: 740, to: 732, verdict: 'evil', ref: '2 Melakim 15:28', side: 'calves', killed: true, en: 'The captain. He marched on Yerushalayim, and lost Galil to Ashur.', ko: '그 장관. 예루살렘을 치러 갔다가 갈릴리를 앗수르에 잃었다.' },
	{ id: 'hoshea', name: 'Hoshea', realm: 'israel', from: 732, to: 722, verdict: 'evil', ref: '2 Melakim 17:2', side: 'calves', en: 'The last. Evil, the text says, but not like the ones before him.', ko: '마지막 왕. 악했으나 앞의 왕들 같지는 않았다고 적혀 있다.' }
];

export type Prophet = { name: string; from: number; to: number; en: string; ko: string };

/** Years are rough: the span of the kings each one speaks to. */
export const PROPHETS: Prophet[] = [
	{ name: 'Ahiya', from: 931, to: 910, en: 'Tore a new coat in twelve pieces and gave Yarobam ten.', ko: '새 옷을 열둘로 찢어 여로보암에게 열 조각을 주었다.' },
	{ name: 'Eliyahu', from: 870, to: 851, en: 'Turned the rain off, called the fire down, and then asked to die.', ko: '비를 멈추고 불을 내리게 하고는, 죽기를 구했다.' },
	{ name: 'Elisha', from: 851, to: 797, en: 'Picked up the mantle, and used it mostly for people nobody else would help.', ko: '겉옷을 주워, 아무도 돕지 않는 사람들에게 주로 썼다.' },
	{ name: 'Amos', from: 762, to: 755, en: 'Kept sheep in the south, and was sent to the north.', ko: '남쪽에서 양을 치다 북쪽으로 보냄을 받았다.' },
	{ name: 'Yeshayahu', from: 740, to: 686, en: 'Told the kings of Yehuda to trust God and nobody’s army.', ko: '유다의 왕들에게 남의 군대 말고 하나님을 믿으라 했다.' },
	{ name: 'Yirmeyahu', from: 627, to: 586, en: 'Said for forty years that it would fall, and was there when it did.', ko: '마흔 해 동안 무너진다고 말했고, 무너질 때 거기 있었다.' }
];

export type Empire = 'egypt' | 'aram' | 'assyria' | 'babylon';

export const EMPIRES: { id: Empire; en: string; ko: string }[] = [
	{ id: 'egypt', en: 'Mitsrayim', ko: '애굽' },
	{ id: 'aram', en: 'Aram', ko: '아람' },
	{ id: 'assyria', en: 'Ashur', ko: '앗수르' },
	{ id: 'babylon', en: 'Babel', ko: '바벨론' }
];

export type Blow = { year: number; empire: Empire; en: string; ko: string };

export const BLOWS: Blow[] = [
	{ year: 926, empire: 'egypt', en: 'Shoshenq takes the gold shields from Yerushalayim.', ko: '시삭이 예루살렘의 금 방패를 가져간다.' },
	{ year: 853, empire: 'assyria', en: 'Ahab brings two thousand chariots to stop Ashur at Qarqar. The Bible doesn’t mention it.', ko: '아합이 병거 이천을 끌고 카르카르에서 앗수르를 막는다. 성경에는 없는 일이다.' },
	{ year: 841, empire: 'assyria', en: 'Yehu, or his envoy, bows on the Black Obelisk.', ko: '검은 오벨리스크에 예후나 그의 사신이 엎드려 있다.' },
	{ year: 800, empire: 'aram', en: 'Hazael has been cutting pieces off Yisrael for forty years.', ko: '하사엘이 마흔 해째 이스라엘을 조금씩 베어 간다.' },
	{ year: 722, empire: 'assyria', en: 'Shomeron falls, and the ten tribes are marched away.', ko: '사마리아가 무너지고 열 지파가 끌려간다.' },
	{ year: 701, empire: 'assyria', en: 'Sin-ahhe-eriba surrounds Yerushalayim, and goes home.', ko: '산헤립이 예루살렘을 에워쌌다가 돌아간다.' },
	{ year: 609, empire: 'egypt', en: 'Nekau kills Yoshiyahu at Megiddo.', ko: '느고가 므깃도에서 요시야를 죽인다.' },
	{ year: 597, empire: 'babylon', en: 'Yehoyakin opens the gates to Nabu-kudurri-usur.', ko: '여호야긴이 느부갓네살에게 성문을 연다.' },
	{ year: 586, empire: 'babylon', en: 'Yerushalayim falls, and the Temple burns.', ko: '예루살렘이 무너지고 성전이 불탄다.' },
	{ year: 561, empire: 'babylon', en: 'Amel-Marduk lets Yehoyakin out of prison.', ko: '에윌므로닥이 여호야긴을 옥에서 풀어 준다.' }
];

export const BOARD_START = 975;
export const BOARD_END = 556;

export function rulerName(r: Ruler): { name: string; en: string; ko: string; script: string } {
	const own = originalName(r.name);
	const nth = r.nth ? ` ${r.nth}` : '';
	return {
		name: r.name + nth,
		en: (own?.en ?? r.name) + nth,
		ko: (own?.ko ?? r.name) + (r.nth ? ' 2세' : ''),
		script: own?.script ?? ''
	};
}

/**
 * Where each label goes so that none overlap and each stays as near its own mark as it can.
 * `at` is the wanted middle of each label, top to bottom; `gap` the height one needs.
 */
export function spread(at: number[], gap: number): number[] {
	const blocks: { sum: number; n: number }[] = [];
	at.forEach((y, i) => {
		blocks.push({ sum: y - i * gap, n: 1 });
		while (blocks.length > 1) {
			const b = blocks[blocks.length - 1]!;
			const a = blocks[blocks.length - 2]!;
			if (a.sum / a.n <= b.sum / b.n) break;
			blocks.splice(-2, 2, { sum: a.sum + b.sum, n: a.n + b.n });
		}
	});
	const out: number[] = [];
	for (const b of blocks) for (let i = 0; i < b.n; i++) out.push(b.sum / b.n + out.length * gap);
	return out;
}
