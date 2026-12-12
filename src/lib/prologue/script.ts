/**
 * The prologue, once, for every way of showing it. The sentences are the book's own;
 * each version on /prologue stages these beats in its own medium.
 */

export type EmotionId = 'love' | 'revenge' | 'betrayal' | 'greed' | 'loyalty' | 'pride' | 'rage';

export type Text = { en: string; ko: string };

export type Beat = {
	id: string;
	/** Seconds on screen. */
	dur: number;
	en: string;
	ko: string;
	act: 'myth' | 'fall' | 'three' | 'age' | 'feel' | 'crown';
	emo?: EmotionId;
	/** What the score strikes as the beat lands. */
	sound?: 'drum' | 'gong' | 'bell' | 'roll';
};

export type Emotion = {
	id: EmotionId;
	en: string;
	ko: string;
	hanja: string;
	color: string;
	person: string;
	name: Text;
	role: Text;
	year: string;
	/** What the chronicles record. */
	history: Text;
	/** The omen, legend or belief under it. */
	myth: Text;
	/** What kind of story this thread is. */
	tone: Text;
	lines: { who: string; en: string; ko: string }[];
	/** Story stills, the first one the widest and strongest. */
	stills: string[];
	/** A tall still of the face, when the story has one. */
	portrait?: string;
};

export const EMOTIONS: Emotion[] = [
	{
		id: 'love',
		en: 'Love',
		ko: '사랑',
		hanja: '愛',
		color: '#E8552B',
		person: 'sunduk',
		name: { en: 'Queen Sunduk & Kim Yushin', ko: '선덕여왕과 김유신' },
		role: { en: 'The first woman to rule Silla, and her marshal', ko: '신라의 첫 여왕, 그리고 그의 장군' },
		year: '632',
		history: {
			en: '632. Silla crowns a woman for the first time. The general who kneels to her will win every battle but this one.',
			ko: '632년. 신라가 처음으로 여인에게 왕관을 씌운다. 그 앞에 무릎 꿇은 장군은 모든 싸움을 이기지만, 이 싸움만은 이기지 못한다.'
		},
		myth: {
			en: 'She reads heaven from the star tower she built. One night a falling star will be read against her.',
			ko: '여왕은 손수 세운 첨성대에서 하늘을 읽는다. 어느 밤, 떨어지는 별 하나가 그를 거스르는 징조로 읽힌다.'
		},
		tone: { en: 'A love story no one is allowed to say aloud', ko: '아무도 입 밖에 낼 수 없는 사랑 이야기' },
		lines: [
			{ who: 'sunduk', en: 'I’ll do it no matter what. I just don’t know if I can.', ko: '무슨 일이 있어도 할 걸세. 다만 해낼 수 있을지를 모르겠어.' },
			{ who: 'yushin', en: 'Whether you do it well or badly — that is what “no matter what” means.', ko: '잘하든, 못하든, 그게 “무조건”이라는 거니까요.' }
		],
		stills: ['prologue-gal-love', 'prologue-love', 'sunduk-chunma-stars', 'rel-sunduk-yushin', 'sd-last-oath'],
		portrait: 'sunduk-wound-close'
	},
	{
		id: 'revenge',
		en: 'Revenge',
		ko: '복수',
		hanja: '復',
		color: '#D8258C',
		person: 'chunchu',
		name: { en: 'Kim Chunchu', ko: '김춘추' },
		role: { en: 'Prince and envoy of Silla; later King Muyeol', ko: '신라의 왕족이자 사신, 훗날의 태종무열왕' },
		year: '642',
		history: {
			en: '642. Daeya Fortress falls and his daughter dies inside it. The chronicle says he leaned on a pillar all day and did not blink.',
			ko: '642년. 대야성이 무너지고 딸이 그 안에서 죽는다. 사서는 그가 종일 기둥에 기대어 눈 한 번 깜빡이지 않았다고 적는다.'
		},
		myth: {
			en: 'He begs Goguryeo, then Yamato, then Tang for an army. Eighteen years later, Baekje is gone.',
			ko: '그는 고구려에, 왜에, 당에 차례로 군사를 빈다. 열여덟 해 뒤, 백제는 사라진다.'
		},
		tone: { en: 'A revenge thriller played by a diplomat', ko: '외교관이 벌이는 복수극' },
		lines: [
			{ who: 'chunchu', en: 'I have no such thing as pride. I only have my goal…!', ko: '저한테 자존심 같은 건 없습니다. 오직 목표만 있을 뿐이지요…!' },
			{ who: 'chunchu', en: 'Daeya was a room I wasn’t in. I won’t stand outside the room again.', ko: '대야는 제가 없던 방이었습니다. 다시는 방 밖에 서 있지 않겠습니다.' }
		],
		stills: ['prologue-gal-revenge', 'prologue-revenge', 'scenes-star-chunchu-vow', 'muyeol-chunma-sabi', 'euija-pours-wine'],
		portrait: 'chunchu-revenge-oath'
	},
	{
		id: 'betrayal',
		en: 'Betrayal',
		ko: '배신',
		hanja: '叛',
		color: '#D9B13A',
		person: 'gumil',
		name: { en: 'Gumil', ko: '검일' },
		role: { en: 'A yellow-sleeve border officer of Silla', ko: '신라의 누런 소매, 변방의 하급 관리' },
		year: '642',
		history: {
			en: '642. A low-born officer burns the granary of Daeya from the inside and opens the gate to Baekje.',
			ko: '642년. 낮은 신분의 관리 하나가 대야성 곳간에 안에서 불을 지르고 백제에 성문을 연다.'
		},
		myth: {
			en: 'His rank may wear yellow, never purple. In Silla the bone you are born with is the only law.',
			ko: '그의 품계는 누런 옷까지다. 자줏빛은 영영 입지 못한다. 신라에서는 타고난 뼈가 곧 법이다.'
		},
		tone: { en: 'A class tragedy', ko: '신분이 빚은 비극' },
		lines: [
			{ who: 'gumil', en: 'Why was I even born in this wretched country, to suffer like this!!', ko: '내는 와 이런 망할 나라에 태어나가 이 고생을 하고 있노!!' },
			{ who: 'gumil', en: 'I’ll get the four years. I will.', ko: '사 년 치 받아 낼 끼다. 진짜로.' }
		],
		stills: ['prologue-betrayal', 'scenes-daeya-granary-fire', 'prologue-gal-betrayal', 'yunchung-gate-ride', 'scenes-daeya-gumil-kneels'],
		portrait: 'scenes-daeya-gumil-face'
	},
	{
		id: 'greed',
		en: 'Greed',
		ko: '탐욕',
		hanja: '貪',
		color: '#E08A2E',
		person: 'euija',
		name: { en: 'King Euija', ko: '의자왕' },
		role: { en: 'Thirty-first and last king of Baekje', ko: '백제의 서른한 번째, 마지막 임금' },
		year: '641',
		history: {
			en: 'As a prince they called him the Zengzi of the East, the most dutiful son alive. In 641 he becomes king, and starts winning.',
			ko: '태자 시절 사람들은 그를 해동증자, 세상에서 가장 효성스러운 아들이라 불렀다. 641년 그는 왕이 되고, 이기기 시작한다.'
		},
		myth: {
			en: 'A ghost is said to have walked into his palace crying: Baekje will fall. Baekje will fall.',
			ko: '귀신 하나가 궁에 들어와 울부짖었다고 한다. 백제는 망한다. 백제는 망한다.'
		},
		tone: { en: 'A black comedy with a body count', ko: '사람이 죽어 나가는 블랙 코미디' },
		lines: [
			{ who: 'euija', en: 'Then we’ll build more chairs. Or empty some.', ko: '그럼 자리를 더 만들지. 아니면 몇 개 비우든가.' },
			{ who: 'euija', en: 'Two. I am in a mighty generous mood.', ko: '둘. 맘이 후허구먼.' }
		],
		stills: ['prologue-gal-greed', 'prologue-greed', 'scenes-baekje-feast-smoke', 'euija-sinrok-throne', 'hedonism'],
		portrait: 'euija-death-close'
	},
	{
		id: 'loyalty',
		en: 'Loyalty',
		ko: '충성',
		hanja: '忠',
		color: '#C9A227',
		person: 'gyebek',
		name: { en: 'Gyebek', ko: '계백' },
		role: { en: 'General of Baekje', ko: '백제의 장군' },
		year: '660',
		history: {
			en: '660. Hwangsan Field. Five thousand men against fifty thousand. He wins four times in one day.',
			ko: '660년. 황산벌. 오천으로 오만을 막는다. 그는 하루에 네 번을 이긴다.'
		},
		myth: {
			en: 'Before he rides out he goes home first. The chronicle gives what he did there a single line.',
			ko: '출정에 앞서 그는 먼저 집에 들른다. 사서는 그가 거기서 한 일을 단 한 줄로 적는다.'
		},
		tone: { en: 'A war epic about keeping your word', ko: '약조를 지키는 일에 관한 전쟁 서사' },
		lines: [
			{ who: 'gyebek', en: 'Men of Baekje — if even death showed up early, we must be on time.', ko: '백제의 장병들이여 — 죽음이 일찍 왔다면, 우리는 제시각인 겨.' },
			{ who: 'gyebek', en: 'Your Majesty… I gave my word.', ko: '폐하… 약조를 드렸습니다.' }
		],
		stills: ['prologue-loyalty', 'prologue-gal-loyalty', 'hwangsan-black-white-gap', 'duel-last-line-strip', 'bank-rice-balls'],
		portrait: 'gomanari-forehead'
	},
	{
		id: 'pride',
		en: 'Pride',
		ko: '긍지',
		hanja: '矜',
		color: '#C30000',
		person: 'gesomun',
		name: { en: 'Yeon Gesomun', ko: '연개소문' },
		role: { en: 'Supreme Commander of Goguryeo', ko: '고구려의 대막리지' },
		year: '642',
		history: {
			en: '642. He kills his king at a banquet and rules Goguryeo with five swords on his back. In 645 the largest empire on earth invades, and goes home.',
			ko: '642년. 그는 잔치 자리에서 임금을 죽이고, 칼 다섯 자루를 찬 채 고구려를 다스린다. 645년 세상에서 가장 큰 제국이 쳐들어왔다가, 돌아간다.'
		},
		myth: {
			en: 'He believes every founding myth he was ever told: the son of the sun, the three-legged crow. It makes him hard to bargain with.',
			ko: '그는 들어 온 건국 신화를 모조리 믿는다. 해의 아들도, 세 발 까마귀도. 그래서 그와는 흥정이 어렵다.'
		},
		tone: { en: 'A strongman’s saga', ko: '철권 통치자의 일대기' },
		lines: [
			{ who: 'gesomun', en: 'I don’t want a crown. I want walls that hold and people who eat.', ko: '저는 왕관 필요 없습니다. 버티는 성벽, 배부른 겨레면 됩니다.' },
			{ who: 'gesomun', en: 'I am… none other than… Yeon Gesomun!!', ko: '내가... 바로... 연개소문이다!!' }
		],
		stills: ['prologue-gal-pride', 'prologue-pride', 'gesomun-samjogo-river', 'scenes-star-gesomun-vow', 'death-gesomun-reaper'],
		portrait: 'poster_gesomun'
	},
	{
		id: 'rage',
		en: 'Rage',
		ko: '분노',
		hanja: '怒',
		color: '#9B5DE5',
		person: 'bidam',
		name: { en: 'Bidam', ko: '비담' },
		role: { en: 'First minister of Silla', ko: '신라의 상대등' },
		year: '647',
		history: {
			en: '647. The first minister of Silla raises an army against his queen: a woman cannot rule. That night a star falls on the palace.',
			ko: '647년. 신라의 상대등이 여왕에 맞서 군사를 일으킨다. 여인은 다스릴 수 없다는 것이다. 그날 밤 별 하나가 궁에 떨어진다.'
		},
		myth: {
			en: 'Yushin ties fire to a kite and flies it into the dark, so the army sees the star rise again.',
			ko: '유신은 연에 불을 달아 어둠 속으로 띄운다. 군사들은 떨어진 별이 다시 오르는 것을 본다.'
		},
		tone: { en: 'A rebellion that begins as an argument', ko: '말다툼으로 시작되는 반란' },
		lines: [
			{ who: 'bidam', en: 'Princess Sungman, and the tyranny of Kim Chunchu — I stand against both.', ko: '승만공주와, 김춘추의 횡포 — 둘 다 반대다.' },
			{ who: 'bidam', en: 'We are rebels.', ko: '우리는 역적이오.' }
		],
		stills: ['prologue-rage', 'prologue-gal-rage', 'prologue-gal-rage-never', 'bidam-yushin-duel-day10', 'bidam-poster'],
		portrait: 'bidam-gaya-slur-close'
	}
];

/** Speakers as the prologue may name them: nobody's later title is given away. */
export const SPEAKER: Record<string, Text> = {
	sunduk: { en: 'Queen Sunduk', ko: '선덕여왕' },
	yushin: { en: 'Kim Yushin', ko: '김유신' },
	chunchu: { en: 'Kim Chunchu', ko: '김춘추' },
	gumil: { en: 'Gumil', ko: '검일' },
	euija: { en: 'King Euija', ko: '의자왕' },
	gyebek: { en: 'Gyebek', ko: '계백' },
	gesomun: { en: 'Yeon Gesomun', ko: '연개소문' },
	bidam: { en: 'Bidam', ko: '비담' }
};

export const EMOTION: Record<EmotionId, Emotion> = Object.fromEntries(EMOTIONS.map((e) => [e.id, e])) as Record<EmotionId, Emotion>;

/** The book's sentences, by beat. */
export const LINES = {
	tigers: { en: 'Back when tigers used to smoke…', ko: '호랑이 담배 피우던 시절…' },
	heaven: { en: 'The sky sent down a man to the earth.', ko: '하늘이 사람 하나를 땅으로 내려보냈다.' },
	love: {
		en: 'He fell in love with a woman and produced a son, who established the first kingdom.',
		ko: '그는 한 여인과 사랑에 빠져 아들을 낳았고, 그 아들이 첫 나라를 세웠다.'
	},
	wanggum: {
		en: 'He ruled as the Wanggum, the King for All, and kept peace with all peoples, north, south, east, west.',
		ko: '그는 왕검, 곧 모두의 왕으로 다스리며 동서남북 모든 백성과 사이좋게 지냈다.'
	},
	invasion: {
		en: 'Then… invasion! In 108 BC a new Emperor arose in the west, sent an army, and destroyed the kingdom.',
		ko: '그러다… 침략! 기원전 108년, 서쪽에서 새 황제가 일어나 군대를 보내 그 나라를 무너뜨렸다.'
	},
	refugees: {
		en: 'The people fled in all directions, founding dozens of small new kingdoms.',
		ko: '백성은 사방으로 흩어져 피란길에 올랐고, 수십 개의 작은 나라를 새로 세웠다.'
	},
	goguryeo: { en: 'In the mountains of the north, Five Tribes came together to form Goguryeo.', ko: '북쪽 산골에서는 다섯 부족이 모여 고구려를 세웠다.' },
	silla: { en: 'In the plains of the southeast, Six Elders chose a leader to form Silla.', ko: '동남쪽 들판에서는 여섯 촌장이 새 지도자를 뽑아 신라를 세웠다.' },
	baekje: { en: 'On the coasts of the southwest, Ten Attendants came down to form Baekje.', ko: '서남쪽 바닷가에서는 열 신하가 남쪽으로 내려와 백제를 세웠다.' },
	samhan: { en: 'Together they came to be known as Samhan, the Three Hans.', ko: '이 세 나라를 함께 일러 삼한이라 했다.' },
	century: {
		en: 'For centuries Samhan stayed split in three. But the common folk kept one hope: that a new King for All would come and make them one.',
		ko: '삼한은 수백 년째 세 나라로 갈라져 있다. 그러나 백성의 마음속에는 희망 하나가 남아 있었다. 언젠가 새로운 모두의 왕이 나타나 사람들을 하나로 묶으리라는.'
	},
	generation: { en: 'And… perhaps by fate? A new generation arises to meet the age.', ko: '그리고… 운명이었을까? 새로운 세대가 그 시대를 맞으러 일어선다.' },
	every: { en: 'This is the story of every emotion humans can feel.', ko: '이것은 인간이 느낄 수 있는 모든 감정의 이야기다.' },
	heard: { en: 'The story we’ve all heard before, but never quite like this.', ko: '우리 모두 한 번쯤 들어 본 이야기. 그러나 이런 이야기는 처음일 것이다.' },
	crown: {
		en: 'The story to crown the new leader, to lead the people out from the darkness.',
		ko: '어둠 속에서 백성을 이끌어 낼 새 지도자에게 왕관을 씌우는 이야기.'
	},
	title: { en: 'The King for All!', ko: '삼한왕검!' }
} satisfies Record<string, Text>;

type LineId = keyof typeof LINES;

function b(id: LineId, dur: number, act: Beat['act'], sound?: Beat['sound']): Beat {
	return { id, dur, act, sound, ...LINES[id] };
}

export function feel(id: EmotionId, dur: number): Beat {
	const e = EMOTION[id];
	return { id: `feel-${id}`, dur, act: 'feel', emo: id, sound: 'drum', en: `${e.en}.`, ko: `${e.ko}.` };
}

/** The tale in the book's order. */
export const TALE: Beat[] = [
	b('tigers', 5.5, 'myth', 'bell'),
	b('heaven', 7, 'myth', 'gong'),
	b('love', 7, 'myth', 'bell'),
	b('wanggum', 7.5, 'myth', 'gong'),
	b('invasion', 6.5, 'fall', 'roll'),
	b('refugees', 6.5, 'fall'),
	b('goguryeo', 5, 'three', 'drum'),
	b('silla', 5, 'three', 'drum'),
	b('baekje', 5, 'three', 'drum'),
	b('samhan', 4.5, 'three', 'gong'),
	b('century', 8, 'age', 'bell'),
	b('generation', 5, 'age', 'roll'),
	...EMOTIONS.map((e) => feel(e.id, 8)),
	b('every', 4.5, 'crown', 'bell'),
	b('heard', 4.5, 'crown'),
	b('crown', 6, 'crown', 'roll'),
	b('title', 6, 'crown', 'gong')
];

export type Timeline = { beats: Beat[]; starts: number[]; duration: number };

export function timeline(beats: Beat[]): Timeline {
	const starts: number[] = [];
	let t = 0;
	for (const beat of beats) {
		starts.push(t);
		t += beat.dur;
	}
	return { beats, starts, duration: t };
}

/** Which beat `t` falls in, and how far through it. */
export function at(tl: Timeline, t: number): { i: number; beat: Beat; k: number; local: number } {
	let i = tl.starts.length - 1;
	while (i > 0 && tl.starts[i] > t) i--;
	const beat = tl.beats[i];
	const local = Math.max(0, t - tl.starts[i]);
	return { i, beat, local, k: Math.min(1, local / beat.dur) };
}

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
/** 0…1 as `x` crosses a…b, eased. */
export function ramp(x: number, a: number, b: number): number {
	const k = clamp((x - a) / (b - a));
	return k * k * (3 - 2 * k);
}
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** A stylised coast, north up, in a 60 × 100 box, and the three realms cut from it. */
export const COAST: [number, number][] = [
	[12, 22], [20, 14], [30, 10], [38, 4], [46, 6], [54, 2], [58, 8], [50, 16], [44, 24], [40, 32], [42, 40], [46, 48], [50, 58], [53, 68],
	[54, 78], [52, 86], [46, 90], [40, 92], [34, 91], [28, 94], [22, 92], [20, 84], [23, 76], [20, 68], [24, 60], [22, 52], [26, 46],
	[20, 42], [14, 44], [16, 36], [20, 30], [14, 28]
];

export const REALMS = {
	goguryeo: {
		color: '#D8402F',
		en: 'Goguryeo',
		ko: '고구려',
		capital: [22, 36] as [number, number],
		shape: [
			[12, 22], [20, 14], [30, 10], [38, 4], [46, 6], [54, 2], [58, 8], [50, 16], [44, 24], [40, 32], [42, 40], [46, 48], [47, 52], [36, 54],
			[22, 52], [26, 46], [20, 42], [14, 44], [16, 36], [20, 30], [14, 28]
		] as [number, number][]
	},
	silla: {
		color: '#3F7FE0',
		en: 'Silla',
		ko: '신라',
		capital: [49, 76] as [number, number],
		shape: [[47, 52], [50, 58], [53, 68], [54, 78], [52, 86], [46, 90], [40, 92], [38, 78], [37, 64], [36, 54]] as [number, number][]
	},
	baekje: {
		color: '#E2B93A',
		en: 'Baekje',
		ko: '백제',
		capital: [27, 72] as [number, number],
		shape: [[36, 54], [37, 64], [38, 78], [40, 92], [34, 91], [28, 94], [22, 92], [20, 84], [23, 76], [20, 68], [24, 60], [22, 52]] as [number, number][]
	}
};
export type RealmId = keyof typeof REALMS;
/** Where the first kingdom stood, and the white mountain. */
export const OLD_CAPITAL: [number, number] = [21, 27];
export const PAEKTU: [number, number] = [44, 8];
