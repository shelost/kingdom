/**
 * The songbook behind /songs: original choruses for the scenes that now run on temp songs.
 *
 * INVENTION, all of it: words and tunes are drafts written for this chronicle. The temp songs lend a feel
 * only; no melody or line of theirs is used. Notes, timings and sheets come out of scripts/songs (tunes.py is the
 * source), which writes `data/songs.json`, the sheets and the sketches in static/songs.
 */
import built from '$lib/data/songs.json';
import { SCENES, type Scene } from '$lib/scenes';

type Text = { en: string; ko: string };

/** What scripts/songs measured for one chorus. */
export interface Score {
	meter: string;
	/** What the metronome counts: the quarter, or the dotted quarter in 12/8. */
	tempo: number;
	key: string;
	/** Width over height of the two engravings, so the page can hold their place while they load. */
	shape: { wide: number; narrow: number };
	seconds: number;
	/** Seconds into the sketch where the tune starts, the first time and the second. */
	passes: [number, number];
	/** [start, length] in seconds from the top of a pass, one for each notehead on the sheet, in order. */
	notes: [number, number][];
}

export interface Chorus {
	id: string;
	/** `munhee-a`: the stem of its files in static/songs. */
	file: string;
	ko: string;
	en: string;
	idea: Text;
	lead: Text;
	score: Score;
}

export interface Song {
	id: string;
	title: Text;
	singer: Text;
	when: Text;
	/** The scene the song is for. */
	scene: Scene;
	/** Other scenes it could return in. */
	also: Scene[];
	why: Text;
	/** Chorus lines, each with a reading in English. */
	words: { ko: string; en: string; by?: Text }[];
	/** The chorus to start from, and the reason. */
	pick: { id: string; why: Text };
	choruses: Chorus[];
}

interface Draft extends Omit<Song, 'scene' | 'also' | 'choruses'> {
	scene: string;
	also?: string[];
	choruses: Omit<Chorus, 'file' | 'score'>[];
}

const DUKMAN: Text = { en: 'Dukman', ko: '덕만' };
const YUSHIN: Text = { en: 'Yushin', ko: '유신' };
const HAEMOSU: Text = { en: 'Haemosu', ko: '해모수' };
const YUHWA: Text = { en: 'Yuhwa', ko: '유화' };

const GAYAGEUM: Text = { en: 'gayageum', ko: '가야금' };
const DAEGEUM: Text = { en: 'daegeum', ko: '대금' };
const HAEGEUM: Text = { en: 'haegeum', ko: '해금' };
const CELLO: Text = { en: 'cello', ko: '첼로' };
const HORN: Text = { en: 'horn', ko: '호른' };
const DAEGEUM_CELLO: Text = { en: 'daegeum for her, cello for him', ko: '덕만은 대금, 유신은 첼로' };

const DRAFTS: Draft[] = [
	{
		id: 'yushin',
		title: { en: 'Send Me Away', ko: '보내 주십시오' },
		singer: YUSHIN,
		when: { en: '632, the night before her crowning', ko: '632년, 즉위 전날 밤' },
		scene: 'young-yushin-loves-sunduk',
		also: ['yushin-always-dukman'],
		why: {
			en: 'He has come to take his leave, and his feet won’t do it. If she says go, he can go. She doesn’t say it.',
			ko: '하직하러 왔는데 발이 떨어지지 않는다. 가라는 말만 들으면 갈 수 있다. 덕만은 그 말을 하지 않는다.'
		},
		words: [
			{ ko: '공주님, 저를 보내 주십시오', en: 'Princess, send me away.' },
			{ ko: '제 발이 말을 듣지 않습니다', en: 'My feet won’t do as I tell them.' },
			{ ko: '가라, 그 한마디면', en: 'Say “go”, just that one word,' },
			{ ko: '천 리라도 가겠습니다', en: 'and I’ll walk a thousand ri.' }
		],
		pick: {
			id: 'a',
			why: { en: 'It sounds old and new at once, and it gives up a little more on every line.', ko: '옛 노래 같으면서도 요즘 노래 같고, 줄마다 조금씩 더 내려놓는다.' }
		},
		choruses: [
			{ id: 'a', ko: '꽃잎', en: 'Falling petals', lead: GAYAGEUM, idea: { en: 'Starts at the top and drifts down, line after line, to the lowest note.', ko: '맨 위에서 시작해 줄마다 흘러내려 가장 낮은 음에 닿는다.' } },
			{ id: 'b', ko: '세 번의 노크', en: 'Three knocks', lead: DAEGEUM, idea: { en: 'Knocks three times on one note, and only then dares to move.', ko: '같은 음을 세 번 두드린 뒤에야 움직인다.' } },
			{ id: 'c', ko: '뛰어오르기', en: 'The leap', lead: CELLO, idea: { en: 'Low and formal, until “send” jumps out of him.', ko: '낮고 점잖다가 ‘보내’에서 왈칵 뛰어오른다.' } },
			{ id: 'd', ko: '달밤의 물결', en: 'Moonlit ripple', lead: GAYAGEUM, idea: { en: 'Rocks in and out like water under the lantern.', ko: '등불 아래 물결처럼 밀려왔다 밀려간다.' } }
		]
	},
	{
		id: 'munhee',
		title: { en: 'One More Stitch', ko: '한 땀' },
		singer: { en: 'Munhee', ko: '문희' },
		when: { en: '625, at the sewing', ko: '625년, 바느질하는 방' },
		scene: 'chunchu-munhee-moonlight',
		why: {
			en: 'She mends his robe by day and unpicks the seam at night, so he has to come back. She is nineteen, and it’s the only trick she has.',
			ko: '낮에는 옷을 꿰매고 밤에는 도로 뜯는다. 그래야 춘추가 다시 온다. 열아홉 문희가 부릴 줄 아는 꾀는 이것뿐이다.'
		},
		words: [
			{ ko: '한 땀 꿰매고 두 땀 풀어요', en: 'One stitch in, and two pulled free,' },
			{ ko: '내일도 이 옷이 뜯어지게', en: 'so tomorrow this robe comes apart again.' },
			{ ko: '다 고친 날엔 안 오실까 봐', en: 'The day it’s mended, you might not come.' },
			{ ko: '매듭은 아직 못 지었어요', en: 'The knot is the one thing I haven’t tied.' }
		],
		pick: {
			id: 'a',
			why: { en: 'It never lands on its home note, so the tune is left open like the seam.', ko: '으뜸음에 내려앉지 않아서, 뜯어 둔 솔기처럼 노래도 열린 채로 끝난다.' }
		},
		choruses: [
			{ id: 'a', ko: '바늘', en: 'The needle', lead: GAYAGEUM, idea: { en: 'Her theme as a waltz: three small steps up, one pull of the thread.', ko: '문희 주제를 왈츠로. 세 걸음 올라가고 실을 한 번 당긴다.' } },
			{ id: 'b', ko: '물레', en: 'The spinning wheel', lead: DAEGEUM, idea: { en: 'A gutgeori folk turn that goes round like a wheel.', ko: '굿거리장단에 얹어 물레처럼 돈다.' } },
			{ id: 'c', ko: '고백', en: 'The slow confession', lead: GAYAGEUM, idea: { en: 'A modern ballad that starts late, as if she had to talk herself into it.', ko: '망설이다 한 박 늦게 입을 떼는 요즘 발라드.' } }
		]
	},
	{
		id: 'chunchu',
		title: { en: 'The Pillar', ko: '기둥' },
		singer: { en: 'Chunchu', ko: '춘추' },
		when: { en: '642, the day the news comes', ko: '642년, 소식이 온 날' },
		scene: 'chunchu-revenge',
		why: {
			en: 'His daughter is dead at Daeya. The record has him lean on a pillar all day without blinking, then say he will swallow Baekje. The song is that day.',
			ko: '딸이 대야성에서 죽었다. 기록은 춘추가 온종일 기둥에 기대어 눈도 깜빡이지 않다가 백제를 삼키겠다 했다고 전한다. 그 하루가 노래다.'
		},
		words: [
			{ ko: '눈 한 번 감지 않았다', en: 'I have not closed my eyes.' },
			{ ko: '네 이름을 삼키고', en: 'I swallowed your name.' },
			{ ko: '웃는 낯으로 절을 하마', en: 'I’ll bow, and smile while I’m bowing.' },
			{ ko: '누구에게든 절을 하마', en: 'I’ll bow to anyone at all,' },
			{ ko: '백제를 삼킬 때까지', en: 'until I have swallowed Baekje.' }
		],
		pick: {
			id: 'a',
			why: { en: 'It ends on a question the band won’t answer, and he spends the rest of the story answering it.', ko: '반주가 대답하지 않는 물음으로 끝난다. 춘추는 남은 이야기 내내 거기에 답한다.' }
		},
		choruses: [
			{ id: 'a', ko: '대답 없는 물음', en: 'The question left hanging', lead: HAEGEUM, idea: { en: 'His theme’s rising question, asked over a steady pulse and never resolved.', ko: '춘추 주제의 물음을 고른 맥박 위에 얹고 끝내 풀지 않는다.' } },
			{ id: 'b', ko: '셈', en: 'The tally', lead: GAYAGEUM, idea: { en: 'Fast and nearly spoken: grief turned into arithmetic.', ko: '말하듯 빠르게. 슬픔이 셈으로 바뀐다.' } },
			{ id: 'c', ko: '절', en: 'The bow', lead: CELLO, idea: { en: 'Slow and wide. Each phrase bends at the waist and straightens.', ko: '느리고 넓게. 마디마다 허리를 굽혔다 편다.' } }
		]
	},
	{
		id: 'gyebek',
		title: { en: 'I Gave My Word', ko: '약조' },
		singer: { en: 'Gyebek', ko: '계백' },
		when: { en: '660, before the last ride', ko: '660년, 마지막 출정 앞' },
		scene: 'gyebek-who-am-i',
		also: ['the-five-thousand'],
		why: {
			en: 'He counts what is his before he rides out. The name was given, the life is owed. All that’s left is one promise.',
			ko: '나가기 전에 제 것을 세어 본다. 이름은 받은 것이고 목숨은 맡긴 것이다. 남은 것은 약조 하나다.'
		},
		words: [
			{ ko: '하나 둘 셋 세어 봐도', en: 'One, two, three, I count again:' },
			{ ko: '내 것은 하나도 없다', en: 'there is nothing here that’s mine.' },
			{ ko: '이름도 임금이 주셨고', en: 'Even my name, the king gave me.' },
			{ ko: '목숨도 맡긴 지 오래다', en: 'My life was pledged long ago.' },
			{ ko: '나에게 남은 것은 말 한마디', en: 'What I have left is a single word.' },
			{ ko: '나는 약조했다', en: 'I gave my word.' }
		],
		pick: {
			id: 'b',
			why: { en: 'Every line starts a step higher than the last, so the promise is the top of the stairs.', ko: '줄마다 한 음씩 높은 데서 시작해, 계단 꼭대기에 약조가 있다.' }
		},
		choruses: [
			{ id: 'a', ko: '내려 세기', en: 'Counting down', lead: CELLO, idea: { en: 'His theme counted downwards, each thing let go of in turn.', ko: '계백 주제를 거꾸로 세며 하나씩 내려놓는다.' } },
			{ id: 'b', ko: '한 칸씩 위로', en: 'One step higher', lead: CELLO, idea: { en: 'Climbs one step a line, and turns from minor to major on “word”.', ko: '줄마다 한 칸씩 오르다 마지막에 단조가 장조로 바뀐다.' } },
			{ id: 'c', ko: '북', en: 'The drum', lead: HORN, idea: { en: 'A march, with an octave leap on “promise” that five thousand could shout back.', ko: '행진곡. ‘약조’에서 한 옥타브를 뛰고, 오천 명이 받아 외칠 수 있다.' } }
		]
	},
	{
		id: 'sunduk',
		title: { en: 'Call Me Dukman', ko: '덕만이라 불러다오' },
		singer: { en: 'Dukman and Yushin', ko: '덕만과 유신' },
		when: { en: '647, her last bed', ko: '647년, 마지막 자리' },
		scene: 'sunduk-little-fall-of-rain',
		also: ['yushin-always-dukman'],
		why: {
			en: 'She takes off the title before she goes. He has wanted to say her name since they were young, and he gets to say it once.',
			ko: '떠나기 전에 폐하라는 이름을 벗는다. 유신은 젊은 날부터 부르고 싶던 이름을 딱 한 번 부른다.'
		},
		words: [
			{ ko: '폐하라는 이름은 벗어 두고', en: 'Leave the name “Majesty” over there', by: DUKMAN },
			{ ko: '덕만이라 불러다오', en: 'and call me Dukman.', by: DUKMAN },
			{ ko: '마당에서 셈을 놓친 그날부터', en: 'Since the day in the yard I lost count,', by: YUSHIN },
			{ ko: '부르고 싶던 이름입니다', en: 'it’s the name I have wanted to say.', by: YUSHIN },
			{ ko: '평생에 한 번이면 된다', en: 'Once in a lifetime is enough.', by: DUKMAN },
			{ ko: '덕만아', en: 'Dukman.', by: YUSHIN },
			{ ko: '유신아', en: 'Yushin.', by: DUKMAN }
		],
		pick: {
			id: 'a',
			why: { en: 'The two of them have always shared one theme. Here they finally sing it to each other.', ko: '두 사람은 처음부터 한 주제를 나눠 가졌다. 여기서 비로소 서로에게 부른다.' }
		},
		choruses: [
			{ id: 'a', ko: '한 곡조', en: 'One hymn', lead: DAEGEUM_CELLO, idea: { en: 'A slow hymn. He answers in her tune, lower down.', ko: '느린 찬가. 유신이 덕만의 가락을 낮게 받는다.' } },
			{ id: 'b', ko: '자장가', en: 'Lullaby', lead: DAEGEUM_CELLO, idea: { en: 'A cradle song in three, almost cheerful, which makes it sadder.', ko: '세 박 자장가. 밝은 듯해서 더 아프다.' } },
			{ id: 'c', ko: '꺼지지 않는 등불', en: 'The lamp stays lit', lead: { en: 'gayageum for her, cello for him', ko: '덕만은 가야금, 유신은 첼로' }, idea: { en: 'The big modern ballad, opening up on “once in a lifetime”.', ko: '‘평생에 한 번’에서 활짝 열리는 요즘 발라드.' } }
		]
	},
	{
		id: 'haemosu',
		title: { en: 'The Sun Is Running Late', ko: '늦은 해' },
		singer: { en: 'Haemosu and Yuhwa', ko: '해모수와 유화' },
		when: { en: 'The age of gods, by the river', ko: '신들의 시대, 강가' },
		scene: 'haemosu-yuhwa-confession',
		why: {
			en: 'The sun stops in the sky to flirt with a river older than its banks. He has never been turned down. She makes him ask twice.',
			ko: '해가 하늘에 멈춰 서서 강둑보다 오래된 강에게 수작을 건다. 거절당해 본 적 없는 해모수에게 유화는 두 번 묻게 한다.'
		},
		words: [
			{ ko: '오늘은 해가 늦는다 해라', en: 'Tell them the sun is late today,', by: HAEMOSU },
			{ ko: '내가 여기 있으니까', en: 'because I’m right here.', by: HAEMOSU },
			{ ko: '저녁에 늦으셨어요', en: 'You’re late for the evening.', by: YUHWA },
			{ ko: '두 번은 물어보셔야죠', en: 'You’ll have to ask me twice.', by: YUHWA },
			{ ko: '그럼 다시, 그럼 다시', en: 'Then again. Then again.', by: HAEMOSU },
			{ ko: '하루쯤 밤이 없어도 돼', en: 'One day can go without a night.', by: HAEMOSU }
		],
		pick: {
			id: 'a',
			why: { en: 'The strut is his whole character, and her answer cuts straight across it.', ko: '으스대는 걸음이 곧 해모수이고, 유화의 대답이 그 걸음을 자른다.' }
		},
		choruses: [
			{ id: 'a', ko: '해의 걸음', en: 'The strut', lead: { en: 'sax for him, daegeum for her', ko: '해모수는 색소폰, 유화는 대금' }, idea: { en: 'Funk built on his theme: up the chord, chest out.', ko: '해모수 주제로 만든 펑크. 가슴을 펴고 화음을 밟아 오른다.' } },
			{ id: 'b', ko: '긴 오후', en: 'The long afternoon', lead: { en: 'sax for him, daegeum for her', ko: '해모수는 색소폰, 유화는 대금' }, idea: { en: 'A slow jam that is in no hurry for sunset.', ko: '해 질 생각이 없는 느린 알앤비.' } },
			{ id: 'c', ko: '잔치', en: 'The feast', lead: { en: 'muted trumpet for him, gayageum for her', ko: '해모수는 약음 트럼펫, 유화는 가야금' }, idea: { en: 'Disco for a palace that has never once been dark.', ko: '한 번도 어두워 본 적 없는 궁전의 디스코.' } }
		]
	},
	{
		id: 'kangrim',
		title: { en: 'When I Call Three Times', ko: '세 번 부르면' },
		singer: { en: 'Kangrim', ko: '강림' },
		when: { en: 'The underworld, any night', ko: '저승, 어느 밤이든' },
		scene: 'grim-reapers-killmonger',
		why: {
			en: 'A reaper calls a name three times and the soul gets up. It works like a villain’s song, sung by someone who is only doing his job.',
			ko: '저승사자가 이름을 세 번 부르면 넋이 일어선다. 악당의 노래처럼 들리지만, 강림은 제 할 일을 할 뿐이다.'
		},
		words: [
			{ ko: '한 번 부르면 돌아보고', en: 'Call once, and you’ll turn around.' },
			{ ko: '두 번 부르면 신을 신고', en: 'Call twice, and you’ll put on your shoes.' },
			{ ko: '세 번 부르면 따라나서지', en: 'Call three times, and you’ll come along,' },
			{ ko: '임금이든 거지든', en: 'king or beggar.' },
			{ ko: '이름은 누구나 한 줄이야', en: 'Everyone’s name takes up one line.' }
		],
		pick: {
			id: 'c',
			why: { en: 'The crowd that answers him is the dead, and it’s the most Korean sound in the set.', ko: '강림에게 대답하는 무리가 죽은 이들이다. 이 가운데 가장 우리 소리다.' }
		},
		choruses: [
			{ id: 'a', ko: '검은 도포', en: 'The black coat', lead: HORN, idea: { en: 'His theme’s low swagger, with hand claps where the footsteps go.', ko: '강림 주제의 낮은 거들먹거림. 발소리 자리에 손뼉이 있다.' } },
			{ id: 'b', ko: '저승 왈츠', en: 'The underworld waltz', lead: { en: 'bassoon', ko: '바순' }, idea: { en: 'A quick, crooked waltz with an accordion under it.', ko: '아코디언을 깔고 도는 빠르고 비뚜름한 왈츠.' } },
			{ id: 'c', ko: '상엿소리', en: 'The bier song', lead: { en: 'haegeum, answered by horn', ko: '해금, 호른이 받는다' }, idea: { en: 'Shaped like the call at a Korean funeral, with the bearers answering “eo-heo”.', ko: '상여꾼이 ‘어허’로 받는 상엿소리의 꼴을 빌렸다.' } }
		]
	}
];

const sceneOf = (id: string): Scene => {
	const scene = SCENES.find((s) => s.id === id);
	if (!scene) throw new Error(`songs: no scene “${id}”`);
	return scene;
};

const scores = built as unknown as Record<string, Score>;

export const SONGS: Song[] = DRAFTS.map((d) => ({
	...d,
	scene: sceneOf(d.scene),
	also: (d.also ?? []).map(sceneOf),
	choruses: d.choruses.map((c) => ({ ...c, file: `${d.id}-${c.id}`, score: scores[`${d.id}-${c.id}`] }))
}));

/** The scenes that would earn a song next, strongest case first. */
export const NEXT_SONGS: { scene: Scene; form: Text; why: Text }[] = (
	[
		['bupmin-resolve', { en: 'A prayer, alone', ko: '홀로 드리는 기도' }, { en: 'One question put to fifteen generations. It’s the title of the whole story, and nobody sings it yet.', ko: '열다섯 대에 던지는 물음 하나. 이 이야기의 제목인데 아직 아무도 노래하지 않는다.' }],
		['the-five-thousand', { en: 'A chorus for an army', ko: '군사들의 합창' }, { en: 'Gyebek’s drum version comes back with five thousand voices, and loses them one part at a time.', ko: '계백의 북 가락이 오천의 목소리로 돌아와 한 성부씩 사라진다.' }],
		['suro-heo-goodbye', { en: 'A duet across water', ko: '물을 사이에 둔 이중창' }, { en: 'A goodbye that turns into staying is a whole song’s worth of turn.', ko: '작별로 시작해 머무름으로 끝난다. 한 곡이 돌아설 만한 반전이다.' }],
		['euija-ambition', { en: 'A villain’s number', ko: '야심가의 노래' }, { en: 'He wants all of it. The song should charm the room into wanting it for him.', ko: '왕관을 끝까지 이루려는 의자. 듣는 이까지 홀려 같이 바라게 만든다.' }],
		['tamla-birds', { en: 'Call and response', ko: '메기고 받는 소리' }, { en: 'The one bright folk number, with every bird on the island taking a line.', ko: '섬의 새가 한 줄씩 받는, 이 가운데 하나뿐인 밝은 민요.' }],
		['gesomun-promise', { en: 'A vow', ko: '맹세' }, { en: 'Goguryeo has no song in the first set. This is its biggest voice.', ko: '첫 묶음에 고구려 노래가 없다. 그 가장 큰 목소리가 여기 있다.' }],
		['bidam-rebellion', { en: 'A farewell', ko: '작별' }, { en: 'He leaves her a second time. It can turn the hymn she and Yushin share inside out.', ko: '두 번째로 떠난다. 덕만과 유신이 나눈 찬가를 뒤집어 쓸 수 있다.' }],
		['birch-old-joseon', { en: 'The first hymn', ko: '첫 노래' }, { en: 'If every later tune is to come from somewhere, it should be from here.', ko: '뒤에 나올 모든 가락에 뿌리가 있다면 여기여야 한다.' }],
		['fall-of-joseon', { en: 'A lament', ko: '애가' }, { en: 'The first hymn again, slower, with the gate opened from inside.', ko: '안에서 열린 성문 앞에서 첫 노래를 더 느리게 다시 부른다.' }],
		['three-princesses-invite', { en: 'A trio', ko: '삼중창' }, { en: 'Three sisters, three tunes that fit on top of each other.', ko: '세 자매의 세 가락이 하나로 포개진다.' }]
	] as [string, Text, Text][]
).map(([id, form, why]) => ({ scene: sceneOf(id), form, why }));

/** The song written for a scene, if there is one: the scene it’s for first, then the ones it returns in. */
export function songForScene(sceneId: string): Song | undefined {
	return SONGS.find((s) => s.scene.id === sceneId) ?? SONGS.find((s) => s.also.some((a) => a.id === sceneId));
}

/** Which notehead is sounding at `t` seconds into a sketch; -1 between notes. */
export function noteAt(score: Score, t: number): number {
	const [a, b] = score.passes;
	const at = t >= b ? t - b : t - a;
	if (at < 0) return -1;
	return score.notes.findIndex(([from, long]) => at >= from && at < from + long);
}
