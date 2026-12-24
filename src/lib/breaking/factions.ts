/**
 * Guhanmal factions for Breaking (대한사람), 1876–1910.
 * The reform party is the radical wing. The Club is its legal second life.
 * Wijeong Cheoksa is a teaching, not the Daewongun, and not Donghak.
 *
 * Where each one stands on the graph, and what each emblem follows, is argued with sources in
 * docs/brain/story/breaking-factions.md. Change the two together.
 */

export type FactionId =
	| 'throne'
	| 'gaehwa'
	| 'gradual'
	| 'club'
	| 'cheoksa'
	| 'donghak'
	| 'sadae'
	| 'uibyeong'
	| 'iljin';

/** Where a faction stands from a given year. Both scales run 0 to 100 and are our reading, not a measurement. */
export interface Stop {
	year: number;
	/** 0 keeps the old order, 100 builds a new state. */
	x: number;
	/** 0 stands alone, 100 leans on a foreign power. */
	y: number;
	/** The power it leans on, when there is one. */
	with?: { en: string; ko: string };
}

export interface Emblem {
	en: string;
	ko: string;
	/** `own` was used by the group itself or its state; `ours` is drawn for this page after something real. */
	from: 'own' | 'ours';
}

export interface Faction {
	id: FactionId;
	en: string;
	ko: string;
	hanja: string;
	alsoEn: string;
	alsoKo: string;
	years: string;
	from: number;
	to: number;
	hex: string;
	/** What it is after, in a few words. */
	shortEn: string;
	shortKo: string;
	stops: Stop[];
	/** The stop shown when no year is chosen. */
	home: number;
	whyEn: string;
	whyKo: string;
	emblem: Emblem;
	wantEn: string;
	wantKo: string;
	people: { en: string; ko: string }[];
}

export interface Bond {
	a: FactionId;
	b: FactionId;
	en: string;
	ko: string;
}

export interface Mark {
	id: string;
	year: number;
	faction: FactionId;
	en: string;
	ko: string;
}

export const FACTIONS: Faction[] = [
	{
		id: 'throne',
		en: 'The throne',
		ko: '옥좌',
		hanja: '高宗',
		alsoEn: 'Gojong, the building',
		alsoKo: '고종',
		years: '1876–1910',
		from: 1876,
		to: 1910,
		hex: '#c09535',
		shortEn: 'Keep the crown',
		shortKo: '왕좌를 지킨다',
		stops: [
			{ year: 1876, x: 40, y: 44 },
			{ year: 1882, x: 44, y: 70, with: { en: 'Qing', ko: '청' } },
			{ year: 1896, x: 50, y: 86, with: { en: 'Russia', ko: '러시아' } },
			{ year: 1897, x: 57, y: 42 }
		],
		home: 3,
		whyEn: 'The throne moves most. Qing troops after 1882, the Russian legation in 1896, then an empire of its own, with new schools and factories under an absolute emperor.',
		whyKo: '가장 많이 움직인다. 1882년 뒤에는 청군, 1896년에는 러시아 공사관, 그다음은 스스로 세운 제국이다. 학교와 공장은 새로 짓되 황제의 권한은 절대로 둔다.',
		emblem: {
			en: 'The plum blossom of the royal house. It appears on coins from 1892 and stands for the state under the Empire.',
			ko: '왕실의 오얏꽃 무늬다. 1892년 주화에 처음 보이고, 대한제국 때 나라를 상징했다.',
			from: 'own'
		},
		wantEn: 'To still be king in the morning, whichever army is in the courtyard.',
		wantKo: '마당에 어느 군대가 있든, 아침에도 왕이고 싶다.',
		people: [{ en: 'Gojong', ko: '고종' }]
	},
	{
		id: 'gaehwa',
		en: 'Gaehwadang',
		ko: '개화당',
		hanja: '開化黨',
		alsoEn: 'Reform party',
		alsoKo: '급진개화파',
		years: 'c. 1874–1884',
		from: 1874,
		to: 1884,
		hex: '#cc4a3f',
		shortEn: 'Break with Qing, now',
		shortKo: '당장 청과 끊는다',
		stops: [
			{ year: 1876, x: 82, y: 44 },
			{ year: 1884, x: 94, y: 73, with: { en: 'Japan', ko: '일본' } }
		],
		home: 1,
		whyEn: 'The widest change of the early groups: every institution remade, on the Meiji model. They want no overlord, but in 1884 they take the palace with Japanese legation guards.',
		whyKo: '초기 세력 가운데 가장 크게 바꾸려 한다. 메이지를 본떠 제도를 모두 고친다. 상국은 없어야 한다면서도 1884년에는 일본 공사관 병력으로 궁을 잡는다.',
		emblem: {
			en: 'Korea’s first postage stamp, November 1884. Hong Yeong-sik ran the post office, and its opening banquet was the coup. The party itself had no emblem we know of.',
			ko: '1884년 11월에 나온 첫 우표다. 우정국은 홍영식이 맡았고, 그 개국 축하연에서 정변이 일어났다. 당이 쓴 문장은 알려진 것이 없다.',
			from: 'ours'
		},
		wantEn: 'End the tribute. A king who shares the government. In their lifetime, and in 1884 the lever is the Japanese legation.',
		wantKo: '조공을 끊고, 왕이 정사를 나눈다. 살아 있는 동안. 1884년의 지렛대는 일본 공사관이다.',
		people: [
			{ en: 'Kim Ok-gyun', ko: '김옥균' },
			{ en: 'Park Yeong-hyo', ko: '박영효' },
			{ en: 'Hong Yeong-sik', ko: '홍영식' },
			{ en: 'Seo Gwang-beom', ko: '서광범' },
			{ en: 'Seo Jae-pil', ko: '서재필' }
		]
	},
	{
		id: 'gradual',
		en: 'Gradualists',
		ko: '온건개화파',
		hanja: '穩健開化派',
		alsoEn: 'The wing that waits',
		alsoKo: '법령으로',
		years: '1882–1896',
		from: 1882,
		to: 1896,
		hex: '#2f8d88',
		shortEn: 'Reform by ordinance',
		shortKo: '법령으로 고친다',
		stops: [
			{ year: 1882, x: 66, y: 68, with: { en: 'Qing', ko: '청' } },
			{ year: 1894, x: 76, y: 78, with: { en: 'Japan', ko: '일본' } }
		],
		home: 0,
		whyEn: 'Western tools on a Confucian base, with Qing as the model. In 1894 the same men pass far wider laws, with Japanese troops in the capital.',
		whyKo: '유교의 바탕에 서양의 기술을 얹고, 청을 본보기로 삼는다. 1894년에는 같은 사람들이 훨씬 넓은 법을 통과시킨다. 서울에는 일본군이 있다.',
		emblem: {
			en: 'Scissors and a topknot. Kim Hong-jip’s cabinet ordered every topknot cut at the end of 1895, and the country rose against it.',
			ko: '가위와 상투다. 김홍집 내각이 1895년 말 단발령을 내렸고, 나라가 들고일어났다.',
			from: 'ours'
		},
		wantEn: 'The same reforms, slower, without taking the palace. Gabo is that list, under Japanese guns. Kim Hong-jip dies in the street.',
		wantKo: '같은 개혁을, 궁을 빼앗지 않고, 법령으로. 갑오가 그 목록이다. 일본 총 아래에서. 김홍집은 거리에서 죽는다.',
		people: [
			{ en: 'Kim Hong-jip', ko: '김홍집' },
			{ en: 'Eo Yun-jung', ko: '어윤중' },
			{ en: 'Kim Yun-sik', ko: '김윤식' }
		]
	},
	{
		id: 'club',
		en: 'Independence Club',
		ko: '독립협회',
		hanja: '獨立協會',
		alsoEn: 'The paper, then the gate',
		alsoKo: '독립신문',
		years: '1896–1898',
		from: 1896,
		to: 1898,
		hex: '#4d7fbd',
		shortEn: 'A parliament, in hangul',
		shortKo: '의회를, 한글로',
		stops: [
			{ year: 1896, x: 86, y: 30 }
		],
		home: 0,
		whyEn: 'An elected half for the Privy Council, and no concessions to Russia. It stands clear of the bottom because its leaders were friendly to America, Britain and Japan.',
		whyKo: '중추원 절반을 뽑아서 채우고, 러시아에 이권을 주지 않는다. 이끄는 이들이 미국, 영국, 일본에 우호적이어서 맨 아래에는 두지 않았다.',
		emblem: {
			en: 'Independence Gate, which the Club paid for by subscription and finished in 1897. The two stumps in front are what is left of the gate for Chinese envoys.',
			ko: '독립협회가 성금을 모아 1897년에 세운 독립문이다. 앞의 두 돌기둥은 중국 사신을 맞던 영은문의 자취다.',
			from: 'ours'
		},
		wantEn: 'The same reform, said in hangul, in a room the country can enter. Two years. Then the court closes it.',
		wantKo: '같은 개혁을 한글로, 나라가 들어올 수 있는 방에서. 두 해. 그리고 조정이 닫는다.',
		people: [
			{ en: 'Seo Jae-pil', ko: '서재필' },
			{ en: 'Yun Chi-ho', ko: '윤치호' }
		]
	},
	{
		id: 'cheoksa',
		en: 'Wijeong Cheoksa',
		ko: '위정척사',
		hanja: '衛正斥邪',
		alsoEn: 'Traditionalists',
		alsoKo: '정학을 지킨다',
		years: '1876–1906',
		from: 1876,
		to: 1906,
		hex: '#a0714c',
		shortEn: 'No treaty, no Western learning',
		shortKo: '조약도 서학도 안 된다',
		stops: [
			{ year: 1876, x: 6, y: 25 }
		],
		home: 0,
		whyEn: 'The far end of the old order. Japan and the West are one enemy, and Confucian rule is the thing to save.',
		whyKo: '옛 질서의 맨 끝이다. 일본과 서양은 한 몸인 적이고, 지켜야 할 것은 유학의 도리다.',
		emblem: {
			en: 'Choe Ik-hyeon’s axe. In 1876 he carried one to the palace gate with his memorial: refuse the treaty, or use this on me.',
			ko: '최익현의 도끼다. 1876년 상소와 함께 들고 대궐 앞에 엎드렸다. 화의를 물리치든지, 이 도끼로 목을 치라는 뜻이었다.',
			from: 'ours'
		},
		wantEn: 'Defend the Confucian order. Reject Catholicism, then Western learning, then a reform that arrives with foreign guns. Donghak is heresy to them too.',
		wantKo: '유학의 질서를 지킨다. 가톨릭, 그 다음 서학, 그 다음 외국 총으로 들어오는 개혁을 배척한다. 동학도 그들에게는 사학이다.',
		people: [
			{ en: 'Choe Ik-hyeon', ko: '최익현' },
			{ en: 'Yu In-seok', ko: '유인석' },
			{ en: 'Yi Hang-no’s school', ko: '이항로의 화서' }
		]
	},
	{
		id: 'donghak',
		en: 'Donghak',
		ko: '동학',
		hanja: '東學',
		alsoEn: 'The counties',
		alsoKo: '고을',
		years: '1893–1895',
		from: 1893,
		to: 1895,
		hex: '#6d9140',
		shortEn: 'Punish the magistrates, burn the slave rolls',
		shortKo: '탐관을 벌하고 노비 문서를 태운다',
		stops: [
			{ year: 1893, x: 62, y: 12 }
		],
		home: 0,
		whyEn: 'New at the bottom of society, not at the top: no slaves, no corrupt magistrates, no Japanese. The king stays. The twelve demands come from a later memoir, and some historians doubt the wording.',
		whyKo: '위가 아니라 아래를 새로 한다. 노비도, 탐관오리도, 일본도 없어야 한다. 왕은 그대로 둔다. 열두 조목은 뒷날의 기록에서 나와, 그대로 믿지 않는 학자도 있다.',
		emblem: {
			en: 'A bowl-round letter: names signed in a ring, so that no one can tell who leads. One from Gobu in 1893 survives, though its age is argued over.',
			ko: '사발통문이다. 주모자를 알 수 없게 이름을 둥글게 적었다. 1893년 고부의 것이 전하지만, 언제 쓴 것인지는 논란이 있다.',
			from: 'own'
		},
		wantEn: 'The magistrate, the grain, and a dead teacher’s name. Not the party’s fourteen points. The party is not in the ranks.',
		wantKo: '수령과 곡식, 그리고 죽은 스승의 이름. 십사조가 아니다. 당은 대열에 없다.',
		people: [
			{ en: 'Jeon Bong-jun', ko: '전봉준' },
			{ en: 'Choe Je-u (executed 1864)', ko: '최제우(1864년 처형)' }
		]
	},
	{
		id: 'sadae',
		en: 'Sadae and the Mins',
		ko: '사대와 민씨',
		hanja: '事大',
		alsoEn: 'Qing as the balance',
		alsoKo: '청을 저울로',
		years: '1882–1895',
		from: 1882,
		to: 1895,
		hex: '#a4527f',
		shortEn: 'Hold the palace with Qing',
		shortKo: '청에 기대 궁을 지킨다',
		stops: [
			{ year: 1882, x: 26, y: 84, with: { en: 'Qing', ko: '청' } }
		],
		home: 0,
		whyEn: 'Qing troops keep them in power. They do open ports, hire advisers and train a new army, so they sit to the right of the scholars.',
		whyKo: '청군이 이들의 자리를 지켜 준다. 그래도 항구를 열고 고문을 들이고 새 군대를 길렀으니, 유생들보다는 오른쪽이다.',
		emblem: {
			en: 'Yeongeunmun, the gate where kings met Chinese envoys. It was pulled down in the mid-1890s, and Independence Gate went up behind it.',
			ko: '중국 사신을 맞던 영은문이다. 1890년대 중반에 헐렸고, 그 뒤에 독립문이 섰다.',
			from: 'ours'
		},
		wantEn: 'Hold the palace with Qing, against Japan and against the Daewongun. The radicals announce themselves by killing these ministers.',
		wantKo: '청으로 궁을 지킨다. 일본을 막고, 대원군을 막는다. 급진파는 이 대신들을 죽이며 스스로를 알린다.',
		people: [
			{ en: 'Queen Min', ko: '민비' },
			{ en: 'The ministers at the banquet', ko: '연회의 대신들' }
		]
	},
	{
		id: 'uibyeong',
		en: 'Righteous armies',
		ko: '의병',
		hanja: '義兵',
		alsoEn: 'The hills',
		alsoKo: '산',
		years: '1895–1910',
		from: 1895,
		to: 1910,
		hex: '#c8662f',
		shortEn: 'Fight Japan from the hills',
		shortKo: '산에서 일본과 싸운다',
		stops: [
			{ year: 1895, x: 18, y: 6 },
			{ year: 1907, x: 39, y: 5 }
		],
		home: 1,
		whyEn: 'In 1895 they are Confucian scholars defending the topknot and the queen. After 1907 the disbanded soldiers join, and the fight is for the country more than the old order.',
		whyKo: '1895년에는 상투와 왕비를 위해 일어난 유생들이다. 1907년 뒤에는 해산된 군인이 들어오고, 옛 질서보다 나라를 위한 싸움이 된다.',
		emblem: {
			en: 'The flag Go Gwang-sun’s band carried in Jeolla, made between 1905 and 1907. The original reads 不遠復 across the top, “soon restored”. Other bands had their own.',
			ko: '고광순 부대가 전라도에서 든 태극기로, 1905~1907년에 만들었다. 원래는 위쪽에 불원복(不遠復), 머지않아 되찾는다는 글자가 있다. 부대마다 깃발은 달랐다.',
			from: 'own'
		},
		wantEn: 'First the scholars, after the queen is killed. After 1907, the disbanded soldiers too. The Club is already gone.',
		wantKo: '처음에는 유생이다. 왕비가 죽은 뒤. 1907년 이후에는 해산된 군인까지. 협회는 이미 없다.',
		people: [
			{ en: 'Yu In-seok', ko: '유인석' },
			{ en: 'Choe Ik-hyeon', ko: '최익현' }
		]
	},
	{
		id: 'iljin',
		en: 'Iljinhoe',
		ko: '일진회',
		hanja: '一進會',
		alsoEn: 'The other remnant',
		alsoKo: '동학의 다른 쪽',
		years: '1904–1910',
		from: 1904,
		to: 1910,
		hex: '#7f789a',
		shortEn: 'Merge with Japan',
		shortKo: '일본과 합친다',
		stops: [
			{ year: 1904, x: 79, y: 96, with: { en: 'Japan', ko: '일본' } }
		],
		home: 0,
		whyEn: 'It speaks of civilization and people’s rights, and works for the Japanese army from the start. In 1909 it asks for the merger.',
		whyKo: '문명과 인민의 권리를 말하면서, 처음부터 일본군을 돕는다. 1909년에는 합방을 청한다.',
		emblem: {
			en: 'A locomotive on the Gyeongui line. The society sent some 130,000 labourers to build it for Japan’s war with Russia. We found no emblem of its own.',
			ko: '경의선 기관차다. 일진회는 러일전쟁을 치르는 일본을 위해 이 철도에 인부 13만 명을 보냈다. 스스로 쓴 문장은 찾지 못했다.',
			from: 'ours'
		},
		wantEn: 'A piece of Donghak that sides with Japan. In 1909 they ask for the annexation the cabinet signs the next year.',
		wantKo: '동학의 한 조각이 일본 쪽으로 간다. 1909년 그들은 병합을 청하고, 내각이 이듬해 서명한다.',
		people: [
			{ en: 'Song Byeong-jun', ko: '송병준' },
			{ en: 'Yi Yong-gu', ko: '이용구' }
		]
	}
];

export const BONDS: Bond[] = [
	{
		a: 'gaehwa',
		b: 'gradual',
		en: '1882. Imo fills the palace with Chinese troops. One wing waits. One wing will not.',
		ko: '1882, 임오. 궁에 청군이 들어찬다. 한쪽은 기다리고, 한쪽은 기다리지 않는다.'
	},
	{
		a: 'gaehwa',
		b: 'sadae',
		en: '1884. The banquet kills the senior sadae ministers. That is the party announcing itself.',
		ko: '1884. 연회가 사대 대신들을 죽인다. 당은 그렇게 스스로를 알린다.'
	},
	{
		a: 'gaehwa',
		b: 'club',
		en: 'Seo Jae-pil is on the boat in 1884 and at the press in 1896. Most of the Club was never on the boat.',
		ko: '서재필은 1884년 배에 있고 1896년 인쇄기 앞에 있다. 협회의 대부분은 그 배에 탄 적이 없다.'
	},
	{
		a: 'cheoksa',
		b: 'gaehwa',
		en: 'The same treaty. One side calls it the disease. The other calls it the door.',
		ko: '같은 조약이다. 한쪽은 병이라 하고, 한쪽은 문이라 한다.'
	},
	{
		a: 'cheoksa',
		b: 'donghak',
		en: 'Both stand outside the new learning. The scholars still call the teaching heresy.',
		ko: '둘 다 새 학문 밖에 있다. 유생은 그 가르침을 그래도 사학이라 부른다.'
	},
	{
		a: 'cheoksa',
		b: 'uibyeong',
		en: '1895. The memorial becomes a camp. After Eulsa, Choe Ik-hyeon himself takes the hills and dies a prisoner at Tsushima.',
		ko: '1895. 상소가 진영이 된다. 을사 뒤 최익현이 직접 산에 올랐다가 대마도에서 죽는다.'
	},
	{
		a: 'gaehwa',
		b: 'donghak',
		en: '1894. They never meet. Kim Ok-gyun is shot in Shanghai. Gobu rises. One spring.',
		ko: '1894. 만나지 않는다. 김옥균은 상하이에서 총에 맞고, 고부가 일어난다. 한 봄이다.'
	},
	{
		a: 'gradual',
		b: 'gaehwa',
		en: 'Gabo is the fourteen points in the moderates’ hands.',
		ko: '갑오는 온건파의 손에 들린 십사조다.'
	},
	{
		a: 'donghak',
		b: 'iljin',
		en: 'After the war the teaching splits. One piece asks for the annexation. The other takes the name Cheondogyo in 1905. That half waits for the next book.',
		ko: '전쟁 뒤 가르침이 갈라진다. 한쪽은 병합을 청한다. 한쪽은 1905년 천도교가 된다. 그 절반은 다음 책을 기다린다.'
	},
	{
		a: 'club',
		b: 'throne',
		en: '1898. He lets the Imperial Association break the meetings. The Club is dissolved at the end of the year.',
		ko: '1898. 그는 황국협회가 집회를 부수게 둔다. 협회는 그해 끝에 해산된다.'
	},
	{
		a: 'throne',
		b: 'gaehwa',
		en: 'He is the prize of the three days. They move him under a different guard and call it a government.',
		ko: '그는 사흘의 전리품이다. 그들은 그를 다른 호위 아래로 옮기고 정부라 부른다.'
	},
	{
		a: 'throne',
		b: 'sadae',
		en: 'The Mins hold the palace with Qing until the queen is killed.',
		ko: '민씨는 왕비가 죽을 때까지 청과 함께 궁을 쥔다.'
	}
];

export const MARKS: Mark[] = [
	{ id: 'ganghwa', year: 1876, faction: 'gaehwa', en: 'Ganghwa. The ports open. The new maps are already on a desk.', ko: '강화. 항구가 열린다. 새 지도는 이미 책상 위에 있다.' },
	{ id: 'memorial', year: 1876, faction: 'cheoksa', en: 'Choe Ik-hyeon memorializes against the treaty, and is exiled for it.', ko: '최익현이 조약에 반대하는 상소를 올리고, 유배된다.' },
	{ id: 'party', year: 1881, faction: 'gaehwa', en: 'Kim Ok-gyun’s word, which he dates to about 1874. They go to look at Japan.', ko: '김옥균의 말. 그는 당을 1874년쯤으로 잡는다. 일본을 보러 간다.' },
	{ id: 'imo-split', year: 1882, faction: 'gradual', en: 'Imo. They stay. China is not yet the obstacle they are willing to shoot.', ko: '임오. 그들은 남는다. 청은 아직 총을 들 장애물이 아니다.' },
	{ id: 'imo-qing', year: 1882, faction: 'sadae', en: 'Chinese troops sit in the palace. The Daewongun is taken to China.', ko: '청군이 궁에 앉는다. 대원군은 청으로 끌려간다.' },
	{ id: 'gapsin', year: 1884, faction: 'gaehwa', en: 'December 4, solar. Three days. Hong Yeong-sik and Park Yeong-gyo are killed.', ko: '양력 12월 4일. 사흘. 홍영식과 박영교가 죽는다.' },
	{ id: 'banquet', year: 1884, faction: 'sadae', en: 'The senior ministers die at the banquet. The party has announced itself.', ko: '고위 대신들이 연회에서 죽는다. 당은 스스로를 알렸다.' },
	{ id: 'boat', year: 1884, faction: 'gaehwa', en: 'Nine reach the boat at Incheon. Seo Jae-pil is one of them. The Club is twelve years away.', ko: '아홉이 인천의 배에 닿는다. 서재필도 그 안이다. 협회까지는 열두 해다.' },
	{ id: 'petitions', year: 1893, faction: 'donghak', en: 'They walk to clear Choe Je-u’s name. It is not a war yet.', ko: '최제우의 이름을 벗기려 걸어간다. 아직 전쟁은 아니다.' },
	{ id: 'gobu', year: 1894, faction: 'donghak', en: 'Gobu, then Jeonju, then the second rising breaks at Ugeumchi.', ko: '고부, 그리고 전주, 그리고 두 번째 봉기는 우금치에서 깨진다.' },
	{ id: 'shanghai', year: 1894, faction: 'gaehwa', en: 'The same spring. Hong Jong-u shoots Kim Ok-gyun in Shanghai. The body is sent home and shown.', ko: '같은 봄. 홍종우가 상하이에서 김옥균을 쏜다. 시신은 돌아와 보여진다.' },
	{ id: 'gabo', year: 1894, faction: 'gradual', en: 'Kim Hong-jip and Eo Yun-jung pass the program the radicals died printing.', ko: '김홍집과 어윤중이, 급진파가 죽으며 인쇄한 강령을 통과시킨다.' },
	{ id: 'jeon', year: 1895, faction: 'donghak', en: 'In the spring, Jeon Bong-jun is executed.', ko: '봄에 전봉준이 처형된다.' },
	{ id: 'eulmi', year: 1895, faction: 'sadae', en: 'October 8. Queen Min is killed in the palace.', ko: '10월 8일. 민비가 궁에서 죽는다.' },
	{ id: 'eulmi-army', year: 1895, faction: 'uibyeong', en: 'Yu In-seok raises the Eulmi army. The teaching has gone to the hills.', ko: '유인석이 을미의병을 일으킨다. 가르침이 산으로 갔다.' },
	{ id: 'russian', year: 1896, faction: 'throne', en: 'February. He runs to the Russian legation.', ko: '2월. 그는 러시아 공사관으로 간다.' },
	{ id: 'mob', year: 1896, faction: 'gradual', en: 'The same February. A mob kills Kim Hong-jip, the moderate who stayed.', ko: '같은 2월. 군중이 남은 온건파 김홍집을 죽인다.' },
	{ id: 'paper', year: 1896, faction: 'club', en: 'April, The Independent, in hangul. July, the Club. Yun Chi-ho chairs it after Seo is pushed out.', ko: '4월, 독립신문, 한글로. 7월, 협회. 서재필이 밀려난 뒤 윤치호가 맡는다.' },
	{ id: 'empire', year: 1897, faction: 'throne', en: 'October. Out of the legation, he calls it an empire. A crown on the word independence.', ko: '10월. 공사관을 나와 제국이라 부른다. 독립이라는 말 위의 왕관.' },
	{ id: 'gate', year: 1897, faction: 'club', en: 'Independence Gate goes up. The Club is still meeting.', ko: '독립문이 선다. 협회는 아직 모인다.' },
	{ id: 'dissolved', year: 1898, faction: 'club', en: 'The end of the year. The Club is dissolved.', ko: '그해 끝. 협회가 해산된다.' },
	{ id: 'iljin-found', year: 1904, faction: 'iljin', en: 'Iljinhoe. The Donghak remnant that sides with Japan.', ko: '일진회. 일본 쪽으로 간 동학의 나머지.' },
	{ id: 'cheondogyo', year: 1905, faction: 'donghak', en: 'The other half takes the name Cheondogyo. March First is not this book.', ko: '다른 절반은 천도교가 된다. 삼일은 이 책이 아니다.' },
	{ id: 'eulsa', year: 1905, faction: 'uibyeong', en: 'November. The protectorate. The hills fill again. Choe Ik-hyeon rises, and dies a prisoner at Tsushima.', ko: '11월. 보호조약. 산이 다시 찬다. 최익현이 일어났다 대마도에서 죽는다.' },
	{ id: 'abdicate', year: 1907, faction: 'throne', en: 'July. After The Hague, he is taken off the throne.', ko: '7월. 헤이그 뒤, 그가 자리에서 내려온다.' },
	{ id: 'hague', year: 1907, faction: 'uibyeong', en: 'August. The army is disbanded, and the soldiers come up to the hills.', ko: '8월. 군대가 해산되고, 군인이 산으로 올라온다.' },
	{ id: 'ask', year: 1909, faction: 'iljin', en: 'They ask for the annexation.', ko: '그들이 병합을 청한다.' },
	{ id: 'seal', year: 1910, faction: 'throne', en: 'August. The seal goes on the annexation. Every lane on this page stops.', ko: '8월. 옥새가 병합에 찍힌다. 이 페이지의 모든 줄이 멈춘다.' }
];

/** Reading order down the list: the court first, then outward to the hills. */
export const ORDER: FactionId[] = ['throne', 'sadae', 'gradual', 'gaehwa', 'club', 'cheoksa', 'donghak', 'uibyeong', 'iljin'];

/** Every year in which something on this page happens. */
export const YEARS: number[] = [...new Set(MARKS.map((m) => m.year))].sort((a, b) => a - b);

export function factionById(id: FactionId): Faction {
	const found = FACTIONS.find((f) => f.id === id);
	if (!found) throw new Error(id);
	return found;
}

export function activeIn(f: Faction, year: number): boolean {
	return year >= f.from && year <= f.to;
}

/** Where a faction stands in a year, or at its best-known moment when no year is chosen. */
export function stopIn(f: Faction, year: number | null): Stop {
	if (year === null) return f.stops[f.home];
	return f.stops.findLast((s) => s.year <= year) ?? f.stops[0];
}

export function bondsOf(id: FactionId): Bond[] {
	return BONDS.filter((b) => b.a === id || b.b === id);
}
