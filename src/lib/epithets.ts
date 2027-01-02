/**
 * The epithets a profile shows (Heewon, 2027-01-02: "too many epithets").
 *
 * The rule: at most two. One the story or the record really calls them; a second only if it
 * says something the first does not. A shorter form of the same words, a translation, a place
 * name and a repeat of the title are not shown. Nothing is thrown away: every old form stays in
 * `aliases` and `sobriquets` in `people.ts`, so search, links and the guide still find it, and a
 * row marked `hidden` stays here unshown. Why: docs/brain/world/names-and-their-layers.md.
 */
import WORLD_NAMES from '$world/wiki/names';
import type { Person } from '$lib/people';
import type { PersonName } from '$lib/personNames';

export const MAX_EPITHETS = 2;

const SAGI = { source: 'Samguk Sagi', sourceKo: '삼국사기' };
const YUSA = { source: 'Samguk Yusa', sourceKo: '삼국유사' };
const TANG = { source: 'Old and New Book of Tang', sourceKo: '구당서 · 신당서' };

/** The names in the world's own pages that pass a test, by entry id. An entry with none is left out. */
export const rowsOf = (pages: Record<string, PersonName[]> | undefined, want: (r: PersonName) => boolean): Record<string, PersonName[]> =>
	Object.fromEntries(Object.entries(pages ?? {}).flatMap(([id, rows]) => (rows.some(want) ? [[id, rows.filter(want)]] : [])));

const HERE: Record<string, PersonName[]> = {
	yongsu: [
		{
			kind: 'epithet',
			name: 'The Ghost Child',
			korean: '귀자',
			hanja: '鬼子',
			meaning: 'The ghost’s son',
			meaningKo: '귀신의 아들',
			origin: 'hanja',
			from: 'Surabol’s name for the son of King Jinji’s ghost.',
			fromKo: '진지왕 혼령의 아들을 서라벌이 부른 말.',
			truth: 'legend',
			...YUSA
		},
		{
			kind: 'epithet',
			name: 'The Madman of Surabol',
			korean: '서라벌 미치광이',
			from: 'Forty years of playing mad, from 604.',
			fromKo: '604년부터 마흔 해 미친 척.',
			truth: 'invention'
		},
		{
			kind: 'epithet',
			name: 'Chunmyungbu',
			korean: '천명부',
			hanja: '千名夫 · 天明夫',
			meaning: 'A thousand names; Chunmyung’s husband',
			meaningKo: '이름 천 개; 천명의 지아비',
			origin: 'hanja',
			from: 'Chunmyung’s pun on the Ghost Bridge in 654.',
			fromKo: '654년 귀교에서 천명이 지은 말장난.',
			truth: 'invention',
			hidden: true
		}
	],
	dohwa: [
		{
			kind: 'epithet',
			name: 'Dohwa',
			korean: '도화',
			hanja: '桃花',
			meaning: 'Peach blossom',
			meaningKo: '복숭아꽃',
			origin: 'hanja',
			from: 'Saryang ward’s name for her. Her own is lost.',
			fromKo: '사량부가 부른 이름. 본명은 전하지 않는다.',
			truth: 'record',
			...YUSA,
			note: 'The Yusa writes 桃花女, “peach-blossom girl”.',
			noteKo: '삼국유사는 도화녀(桃花女)라 적는다.'
		}
	],
	jinji: [
		{ kind: 'epithet', name: 'The Outcast King', korean: '폐왕', from: 'Deposed by the Council in 579.', fromKo: '579년 화백이 폐위했다.', truth: 'invention' }
	],
	jinheung: [
		{ kind: 'epithet', name: 'The Cloud King', korean: '구름왕', from: 'From Dharma Cloud.', fromKo: '법운에서.', truth: 'invention' }
	],
	chunchu: [
		{ kind: 'epithet', name: 'The Nine-Tailed Fox', korean: '구미호', truth: 'invention' },
		{ kind: 'epithet', name: 'The Magenta Devil', korean: '자의악마', truth: 'invention' }
	],
	yushin: [
		{ kind: 'epithet', name: 'The Sword of Silla', korean: '신라의 도검', truth: 'invention' }
	],
	gesomun: [
		{ kind: 'epithet', name: 'The Red Sun of Pyongyang', korean: '평양의 붉은 해', truth: 'invention' }
	],
	euija: [
		{ kind: 'epithet', name: 'Zengzi of the East', korean: '해동증자', hanja: '海東曾子', meaning: 'Like Confucius’ most filial disciple', meaningKo: '효로 이름난 공자의 제자처럼', origin: 'confucian', truth: 'record', ...SAGI }
	],
	munmu: [
		{ kind: 'epithet', name: 'Dragon of the East Sea', korean: '동해의 용', from: 'Buried at sea to guard Silla as a dragon.', fromKo: '용이 되어 나라를 지키겠다며 바다에 묻혔다.', truth: 'legend', ...YUSA },
		{
			kind: 'epithet',
			name: 'Purumir',
			korean: '푸르미르',
			meaning: 'Blue Dragon',
			meaningKo: '푸른 미르(용)',
			origin: 'native',
			from: 'What the shore calls him once he guards Surabol from the sea.',
			fromKo: '바다에서 서라벌을 지키는 그를 바닷가에서 부르는 이름.',
			truth: 'invention',
			note: 'The Samguk Yusa says he became a dragon that guards the country. The name is ours.',
			noteKo: '『삼국유사』는 그가 호국룡이 되었다고 전한다. 이름은 창작.'
		}
	],
	taizong: [
		{ kind: 'epithet', name: 'The Second Emperor', korean: '두 번째 황제', truth: 'invention' }
	],
	gaozong: [
		{ kind: 'epithet', name: 'The Third Emperor', korean: '세 번째 황제', truth: 'invention' }
	],
	weizheng: [
		{ kind: 'epithet', name: 'The Imperial Minister', korean: '황제의 재상', truth: 'invention' }
	],
	chusuiliang: [
		{ kind: 'epithet', name: 'The Historian', korean: '사관', truth: 'invention' }
	],
	xuerengui: [
		{ kind: 'epithet', name: 'The White-Robed General', korean: '백포장군', hanja: '白袍將軍', origin: 'chinese', from: 'He fought in white at Ansi, 645.', fromKo: '645년 안시에서 흰 옷을 입고 싸웠다.', truth: 'record', ...TANG },
		{ kind: 'epithet', name: 'White Tiger II', korean: '백호 2세', truth: 'invention', hidden: true }
	],
	ashinasheer: [
		{ kind: 'epithet', name: 'The Red Dragon', korean: '적룡', truth: 'invention' }
	],
	qibiheli: [
		{ kind: 'epithet', name: 'The White Dragon', korean: '백룡', truth: 'invention' }
	],
	sudingfang: [
		{ kind: 'epithet', name: 'The Red Fowl', korean: '주작', truth: 'invention' }
	],
	lishiji: [
		{ kind: 'epithet', name: 'The Blue Dragon', korean: '청룡', truth: 'invention' }
	],
	zhangsunwuji: [
		{ kind: 'epithet', name: 'The Black Dragon', korean: '흑룡', truth: 'invention' }
	],
	liurengui: [
		{ kind: 'epithet', name: 'The Black Tortoise', korean: '현무', truth: 'invention' }
	],
	pangxiaotai: [
		{ kind: 'epithet', name: 'The White Tiger', korean: '백호', truth: 'invention' }
	],
	tenji: [
		{ kind: 'epithet', name: 'The Eastern Prince', korean: '동쪽 왕자', truth: 'invention' }
	],
	saimei: [
		{ kind: 'epithet', name: 'The Eastern Empress', korean: '동쪽 여제', truth: 'invention' }
	],
	alchun: [
		{ kind: 'epithet', name: 'The Tiger-Catcher', korean: '호랑이도 잡는 알천', truth: 'invention' }
	],
	sadaham: [
		{ kind: 'epithet', name: 'God of the Hwarang', korean: '화랑의 신', truth: 'invention' }
	],
	yangmanchun: [
		{ kind: 'epithet', name: 'Lazy-eye', korean: '짝눈이', truth: 'invention' }
	],
	gusesa: [
		{ kind: 'epithet', name: 'Stone Haetae of Goryeo', korean: '고려의 돌해태', truth: 'invention' }
	],
	gungye: [
		{ kind: 'epithet', name: 'One-Eye', korean: '애꾸', truth: 'invention' }
	],
	kyunhwon: [
		{ kind: 'epithet', name: 'Dragon of the West', korean: '서룡', truth: 'invention' }
	],
	wanggun: [
		{ kind: 'epithet', name: 'The God King', korean: '제왕', truth: 'invention' }
	],
	ajagae: [
		{ kind: 'epithet', name: 'His Own Gate', korean: '제 문', truth: 'invention' }
	],
	yanggil: [
		{ kind: 'epithet', name: 'Thirty Forts', korean: '서른 성', truth: 'invention' }
	],
	gihwon: [
		{ kind: 'epithet', name: 'The Sneer', korean: '비웃음', truth: 'invention' }
	],
	wangryung: [
		{ kind: 'epithet', name: 'Ships First', korean: '배 먼저', truth: 'invention' }
	],
	hwanin: [
		{ kind: 'epithet', name: 'The Big Man Upstairs', korean: '위에 계신 어른', truth: 'invention' }
	],
	samsin: [
		{ kind: 'epithet', name: 'Midwife Goddess', korean: '삼신할망', truth: 'invention' }
	],
	daebyeol: [
		{ kind: 'epithet', name: 'Elder Star', korean: '큰 별', truth: 'invention' }
	],
	sobyeol: [
		{ kind: 'epithet', name: 'Younger Star', korean: '작은 별', truth: 'invention' }
	],
	yumla: [
		{ kind: 'epithet', name: 'First Man', korean: '첫사람', truth: 'invention' }
	],
	mujangsung: [
		{ kind: 'epithet', name: 'The Armed Monk', korean: '무장승', truth: 'invention' }
	],
	sara: [
		{ kind: 'epithet', name: 'Flower Warden', korean: '꽃감관', truth: 'invention' }
	],
	kangrim: [
		{ kind: 'epithet', name: 'The Underworld Messenger', korean: '저승사자', truth: 'invention' }
	],
	haewonmek: [
		{ kind: 'epithet', name: 'The Second Reaper', korean: '저승사자', truth: 'invention' }
	]
};

/** Chosen by hand, by person id: the ones still in this file, and those in the person's own page (`## Names`, kind: epithet). */
export const EPITHETS: Record<string, PersonName[]> = { ...HERE, ...rowsOf(WORLD_NAMES, (r) => r.kind === 'epithet') };

const HANGUL = /[가-힣]/;
const plain = (s: string) => s.toLowerCase().replace(/^the\s+/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/**
 * What the profile shows. People and gods: the rows above. A place, nation or tribe: its first two
 * `sobriquets` that are not a translation, a shorter form, or its own name or title over again.
 */
export function epithetsOf(p: Person): PersonName[] {
	const hand = EPITHETS[p.id];
	if (hand) return hand.filter((r) => !r.hidden);
	if (p.entity == null || p.entity === 'god') return [];
	const all = p.sobriquets ?? [];
	const latin = all.some((s) => !HANGUL.test(s));
	const taken = [p.name, p.title, p.korean].filter(Boolean).map((s) => plain(s as string));
	const out: PersonName[] = [];
	for (const s of all) {
		if (out.length === MAX_EPITHETS) break;
		if (latin && HANGUL.test(s)) continue;
		const key = plain(s);
		if (!key || taken.some((t) => t.includes(key) || key.includes(t))) continue;
		taken.push(key);
		out.push({ kind: 'epithet', name: s });
	}
	return out;
}
