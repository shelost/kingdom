/**
 * The Military layer's campaigns (Heewon, 2026-12-10): the great marches and sea landings of the ages,
 * each drawn as an arc through the sky from where the host set out to where it struck, its pulses running
 * the way it went, its width growing with its numbers. A fleet skims low over the water.
 *
 * Sources: the Samguk Sagi (annals of each kingdom), the Gwanggaeto stele (396, 400), the Sanguo zhi and
 * Jin shu (244, 342), the Sui shu (598, 612), the Old and New Books of Tang and the Zizhi tongjian (645,
 * 660–676), the Nihon shoki (663). Numbers are the records' own and often swollen; where no record gives
 * one, none is drawn. Routes run through the places the records name; between them the line is ours.
 */
import type { PolityId } from '$lib/borders';
import { whenOf as w } from '$lib/storyChronicle';

export type LonLat = [number, number];

export interface Fight {
	at: LonLat;
	from: number;
	to: number;
	en: string;
	ko: string;
}

export interface Campaign {
	id: string;
	en: string;
	ko: string;
	/** first and last year the host is in the field */
	from: number;
	to?: number;
	/** who marched: the arc wears this realm's colour */
	side: PolityId;
	/** the record's number of men, if it gives one */
	troops?: number;
	/** a fleet: the arc skims low over the sea */
	naval?: boolean;
	/** where it set out, the places it passed, where it struck */
	route: LonLat[];
	/** when the host reached each stop of the route (`whenOf`: year + lunar month), so its arrow grows month by month in the story view */
	at?: number[];
	/** the fights on the way, each burning while it lasts (a month by default) */
	fights?: Fight[];
	/** the battle or siege at its end */
	battle?: { en: string; ko: string };
	/** how it went for the side that marched */
	outcome: 'won' | 'lost' | 'mixed';
	sure: 'record' | 'approx';
	note: string;
}

const P = {
	hanseong: [127.12, 37.53] as LonLat,
	pyongyang: [125.75, 39.02] as LonLat,
	gungnae: [126.18, 41.12] as LonLat,
	hwando: [126.13, 41.17] as LonLat,
	gyeongju: [129.21, 35.84] as LonLat,
	gimhae: [128.88, 35.23] as LonLat,
	sabi: [126.91, 36.28] as LonLat,
	gwansan: [127.57, 36.3] as LonLat,
	goryeong: [128.26, 35.73] as LonLat,
	daeya: [128.17, 35.57] as LonLat,
	yodong: [123.17, 41.27] as LonLat,
	ansi: [122.69, 40.82] as LonLat,
	gaemo: [123.55, 41.62] as LonLat,
	sinseong: [123.9, 41.9] as LonLat,
	bisa: [121.9, 39.1] as LonLat,
	donglai: [119.94, 37.18] as LonLat,
	chengshan: [122.6, 37.4] as LonLat,
	liucheng: [120.45, 41.57] as LonLat,
	liaoFord: [122.4, 41.45] as LonLat,
	xuantu: [123.9, 41.85] as LonLat,
	salsu: [125.65, 39.6] as LonLat,
	yaluFord: [124.5, 40.2] as LonLat,
	taedongMouth: [125.1, 38.72] as LonLat,
	hanMouth: [126.55, 37.72] as LonLat,
	deokmul: [126.15, 37.23] as LonLat,
	gibeolpo: [126.68, 36.0] as LonLat,
	hwangsan: [127.18, 36.2] as LonLat,
	tanhyeon: [127.42, 36.3] as LonLat,
	baekgang: [126.75, 36.03] as LonLat,
	nanotsu: [130.4, 33.6] as LonLat,
	tsushima: [129.3, 34.4] as LonLat,
	maeso: [127.07, 38.08] as LonLat,
	adan: [127.1, 37.56] as LonLat,
	silsaNorth: [127.45, 37.75] as LonLat,
	jukryeong: [128.4, 36.85] as LonLat,
	samcheok: [129.17, 37.45] as LonLat,
	uljin: [129.4, 36.99] as LonLat,
	mijilbu: [129.35, 36.11] as LonLat,
	baegam: [123.33, 41.43] as LonLat,
	jupil: [122.8, 40.9] as LonLat,
	okmun: [129.087, 35.87] as LonLat,
	chiljung: [126.95, 37.93] as LonLat,
	bukhansan: [126.98, 37.66] as LonLat,
	sasu: [125.66, 38.92] as LonLat,
	pyoha: [126.4, 38.3] as LonLat,
	juryu: [126.8, 36.08] as LonLat,
	imjon: [126.79, 36.63] as LonLat,
	namcheon: [127.44, 37.27] as LonLat,
	ungjin: [127.12, 36.46] as LonLat,
	ogol: [124.07, 40.45] as LonLat,
	seokseong: [126.83, 36.2] as LonLat,
	seokmun: [126.1, 38.4] as LonLat,
	horo: [126.97, 38.02] as LonLat,
	cheonseong: [126.68, 37.77] as LonLat,
	buyeoFort: [124.37, 43.17] as LonLat,
	sillaWest: [127.6, 36.02] as LonLat,
	musan: [127.66, 35.98] as LonLat,
	gahye: [128.0, 35.62] as LonLat,
	seokLiao: [122.9, 39.8] as LonLat,
	suguk: [126.55, 38.05] as LonLat,
	bakjak: [124.45, 40.15] as LonLat,
	gaeseong: [126.55, 37.97] as LonLat,
	gongsan: [128.6, 35.87] as LonLat,
	jeonju: [127.15, 35.82] as LonLat,
	gochang: [126.7, 35.44] as LonLat,
	illicheon: [128.3, 36.2] as LonLat
};

export const CAMPAIGNS: Campaign[] = [
	{
		id: 'wei-244',
		en: 'Guanqiu Jian sacks Hwando',
		ko: '관구검의 환도성 함락',
		from: 244,
		to: 245,
		side: 'china',
		troops: 10000,
		route: [P.xuantu, P.hwando],
		battle: { en: 'Hwando falls', ko: '환도성 함락' },
		outcome: 'won',
		sure: 'record',
		note: 'Wei’s governor of Youzhou marched out of Xuantu with ten thousand, beat King Dongcheon and burned Hwando (Sanguo zhi; Samguk Sagi). The king fled to the Okjeo coast.'
	},
	{
		id: 'goguryeo-313',
		en: 'Micheon takes Lelang',
		ko: '미천왕의 낙랑 병합',
		from: 313,
		side: 'goguryeo',
		route: [P.gungnae, P.pyongyang],
		battle: { en: 'Lelang ends', ko: '낙랑 축출' },
		outcome: 'won',
		sure: 'record',
		note: 'Micheon took Lelang and carried off two thousand of its people (Samguk Sagi, 313); four centuries of Chinese rule on the Taedong ended.'
	},
	{
		id: 'yan-342',
		en: 'Murong Huang burns Hwando',
		ko: '모용황의 환도성 침공',
		from: 342,
		side: 'china',
		troops: 55000,
		route: [P.liucheng, P.sinseong, P.hwando],
		battle: { en: 'Hwando falls', ko: '환도성 함락' },
		outcome: 'won',
		sure: 'record',
		note: 'Former Yan sent 40,000 by the narrow southern road and 15,000 by the northern; Hwando fell, King Micheon’s body was dug up and the queen mother taken (Jin shu; Samguk Sagi).'
	},
	{
		id: 'baekje-371',
		en: 'Geunchogo’s siege of Pyongyang',
		ko: '근초고왕의 평양성 공격',
		from: 371,
		side: 'baekje',
		troops: 30000,
		route: [P.hanseong, P.pyongyang],
		battle: { en: 'Siege of Pyongyang', ko: '평양성 전투' },
		outcome: 'won',
		sure: 'record',
		note: 'Geunchogo and his crown prince led thirty thousand picked men north; King Gogugwon was killed by an arrow defending Pyongyang (Samguk Sagi, 371). Baekje at its height.'
	},
	{
		id: 'goguryeo-396',
		en: 'Gwanggaeto’s fleet against Baekje',
		ko: '광개토대왕의 백제 정벌',
		from: 396,
		side: 'goguryeo',
		naval: true,
		route: [P.taedongMouth, P.hanMouth, P.hanseong],
		battle: { en: 'Fifty-eight fortresses', ko: '58성 함락' },
		outcome: 'won',
		sure: 'record',
		note: 'The stele: in 396 the king led a fleet himself, took fifty-eight walled towns and seven hundred villages, and the Baekje king knelt and swore to be his slave forever.'
	},
	{
		id: 'goguryeo-400',
		en: 'Gwanggaeto saves Silla',
		ko: '광개토대왕의 신라 구원',
		from: 400,
		side: 'goguryeo',
		troops: 50000,
		route: [P.pyongyang, P.jukryeong, P.gyeongju, P.gimhae],
		battle: { en: 'Wa routed at Imna-Gara', ko: '임나가라 종발성' },
		outcome: 'won',
		sure: 'record',
		note: 'The stele: fifty thousand foot and horse drove the Wa out of Silla and chased them to Jongbal fortress in Imna-Gara. Geumgwan Gaya never recovered; the league’s head moved inland to Goryeong.'
	},
	{
		id: 'goguryeo-475',
		en: 'Jangsu takes Hanseong',
		ko: '장수왕의 한성 함락',
		from: 475,
		side: 'goguryeo',
		troops: 30000,
		route: [P.pyongyang, P.hanseong],
		battle: { en: 'Hanseong falls', ko: '한성 함락' },
		outcome: 'won',
		sure: 'record',
		note: 'Thirty thousand under Jangsu took Hanseong in seven days; King Gaero was caught and beheaded below Achasan (Samguk Sagi, 475). Baekje moved south to Ungjin.'
	},
	{
		id: 'goguryeo-481',
		en: 'Goguryeo strikes down the east coast',
		ko: '고구려의 미질부 진격',
		from: 481,
		side: 'goguryeo',
		route: [P.samcheok, P.uljin, P.mijilbu],
		battle: { en: 'Turned back at Mijilbu', ko: '미질부에서 격퇴' },
		outcome: 'lost',
		sure: 'record',
		note: 'Goguryeo and the Malgal took seven fortresses on Silla’s northern border, Homyeong among them, and pushed on to Mijilbu (Heunghae, by Pohang). Silla, with Baekje and Gaya relief, drove them back (Samguk Sagi, Soji 3).'
	},
	{
		id: 'gaya-481',
		en: 'Gaya and Baekje march to save Silla',
		ko: '가야·백제의 신라 구원',
		from: 481,
		side: 'gaya',
		route: [P.goryeong, P.gyeongju, P.mijilbu],
		outcome: 'won',
		sure: 'approx',
		note: 'The Samguk Sagi names Baekje and Gaya relief troops beside Silla’s at Mijilbu (Soji 3). Their road is ours. The Gaya league fighting as an ally of the two kingdoms: the Gaya Renaissance at work.'
	},
	{
		id: 'najae-551',
		en: 'Silla and Baekje retake the Han',
		ko: '나제 동맹의 한강 회복',
		from: 551,
		side: 'baekje',
		route: [P.sabi, P.hanseong],
		battle: { en: 'Six commanderies of the lower Han', ko: '한강 하류 6군' },
		outcome: 'won',
		sure: 'record',
		note: 'Seong took back the six commanderies of the lower Han while Silla’s Geochilbu took ten of the upper (Samguk Sagi, 551). Two years later Silla turned on its ally and kept both.'
	},
	{
		id: 'silla-553',
		en: 'Jinheung seizes the lower Han',
		ko: '진흥왕의 한강 장악',
		from: 553,
		side: 'silla',
		route: [P.jukryeong, P.hanseong],
		battle: { en: 'Sinju founded', ko: '신주 설치' },
		outcome: 'won',
		sure: 'record',
		note: 'Silla took Baekje’s new-won lands on the lower Han and set up Sinju there (Samguk Sagi, 553): the betrayal that opened Silla’s road to the Yellow Sea and to China.'
	},
	{
		id: 'baekje-554',
		en: 'Seong marches on Gwansan',
		ko: '성왕의 관산성 전투',
		from: 554,
		side: 'baekje',
		route: [P.sabi, P.gwansan],
		battle: { en: 'Battle of Gwansan', ko: '관산성 전투' },
		outcome: 'lost',
		sure: 'record',
		note: 'Seong, with Gaya and Wa men, struck at Gwansan; ambushed by Silla’s Kim Mu-ryeok, he was beheaded and 29,600 Baekje men were killed (Samguk Sagi, 554).'
	},
	{
		id: 'silla-562',
		en: 'Isabu and Sadaham end Daegaya',
		ko: '이사부와 사다함의 대가야 정벌',
		from: 562,
		side: 'silla',
		route: [P.gyeongju, P.goryeong],
		battle: { en: 'Daegaya falls', ko: '대가야 멸망' },
		outcome: 'won',
		sure: 'record',
		note: 'Isabu led, and the fifteen-year-old hwarang Sadaham rode first through the gate with five thousand horse (Samguk Sagi, 562). The last of the Gaya league fell.'
	},
	{
		id: 'goguryeo-590',
		en: 'Ondal’s march to the Han',
		ko: '온달의 한강 출정',
		from: 590,
		side: 'goguryeo',
		route: [P.pyongyang, P.adan],
		battle: { en: 'Ondal falls at Adan', ko: '아단성 전투' },
		outcome: 'lost',
		sure: 'record',
		note: 'Ondal swore not to return until the land north of Jukryeong was Goguryeo’s again, and fell to an arrow below Adan fortress; his coffin would not move until Princess Pyeonggang spoke to it (Samguk Sagi, Ondal’s life).'
	},
	{
		id: 'sui-598',
		en: 'Sui’s first war',
		ko: '수의 1차 침공',
		from: 598,
		side: 'china',
		troops: 300000,
		route: [P.liucheng, P.liaoFord],
		battle: { en: 'Turned back by flood and plague', ko: '장마와 역병으로 퇴각' },
		outcome: 'lost',
		sure: 'record',
		note: 'Wendi sent three hundred thousand by land and sea; rains, plague and storms broke them before they crossed the Liao, and nine in ten died (Sui shu, 598).'
	},
	{
		id: 'sui-598-fleet',
		en: 'Zhou Luohou’s fleet',
		ko: '주라후의 수군',
		from: 598,
		side: 'china',
		naval: true,
		route: [P.donglai, P.bisa, P.taedongMouth],
		battle: { en: 'Lost in a storm', ko: '폭풍으로 침몰' },
		outcome: 'lost',
		sure: 'record',
		note: 'The fleet from Donglai made for Pyongyang and was wrecked by a storm at sea (Sui shu, 598).'
	},
	{
		id: 'sui-612',
		en: 'Yangdi’s great army',
		ko: '수 양제의 2차 침공',
		from: 612,
		side: 'china',
		troops: 1133800,
		route: [P.liucheng, P.liaoFord, P.yodong],
		battle: { en: 'Siege of Yodong', ko: '요동성 전투' },
		outcome: 'lost',
		sure: 'record',
		note: 'The Sui shu counts 1,133,800 fighting men, the greatest host the age had seen; Yodong held all summer.'
	},
	{
		id: 'sui-612-salsu',
		en: 'Yu Zhongwen’s march on Pyongyang',
		ko: '우중문·우문술의 별동대',
		from: 612,
		side: 'china',
		troops: 305000,
		route: [P.yodong, P.yaluFord, P.salsu, P.pyongyang],
		battle: { en: 'Battle of the Salsu', ko: '살수 대첩' },
		outcome: 'lost',
		sure: 'record',
		note: 'A picked 305,000 struck for Pyongyang; Eulji Mundeok drew them in and broke them crossing the Salsu, and 2,700 came home (Sui shu; Samguk Sagi).'
	},
	{
		id: 'sui-612-fleet',
		en: 'Lai Huer’s fleet',
		ko: '내호아의 수군',
		from: 612,
		side: 'china',
		naval: true,
		route: [P.donglai, P.taedongMouth, P.pyongyang],
		battle: { en: 'Ambushed in Pyongyang', ko: '평양성 외곽 전투' },
		outcome: 'lost',
		sure: 'record',
		note: 'The fleet sailed up the Taedong and stormed into Pyongyang’s outer town, where Geonmu’s men ambushed it (Sui shu; Samguk Sagi, 612).'
	},
	{
		id: 'baekje-642',
		en: 'Uija takes forty fortresses',
		ko: '의자왕의 신라 40성 공취',
		from: 642,
		side: 'baekje',
		troops: 10000,
		route: [P.sabi, P.daeya],
		battle: { en: 'Daeya falls', ko: '대야성 함락' },
		at: [w(642, 7, 1), w(642, 8, 1)],
		fights: [{ at: P.daeya, from: w(642, 8, 1), to: w(642, 8, 25), en: 'Siege of Daeya', ko: '대야성 전투' }],
		outcome: 'won',
		sure: 'record',
		note: 'Uija took some forty of Silla’s western fortresses; General Yun Chung with ten thousand took Daeya, and Chunchu’s daughter and son-in-law died there (Samguk Sagi, 642).'
	},
	{
		id: 'tang-645',
		en: 'Taizong’s war: the land host',
		ko: '당 태종의 고구려 원정',
		from: 645,
		side: 'china',
		troops: 100000,
		route: [P.liucheng, P.gaemo, P.yodong, P.baegam, P.ansi],
		battle: { en: 'Siege of Ansi', ko: '안시성 전투' },
		at: [w(645, 3, 15), w(645, 4, 15), w(645, 5, 10), w(645, 6, 1), w(645, 6, 20)],
		fights: [
			{ at: P.gaemo, from: w(645, 4, 15), to: w(645, 4, 26), en: 'Siege of Gaemo', ko: '개모성 전투' },
			{ at: P.yodong, from: w(645, 5, 8), to: w(645, 5, 17), en: 'Siege of Yodong', ko: '요동성 전투' },
			{ at: P.baegam, from: w(645, 5, 28), to: w(645, 6, 1), en: 'Baegam surrenders', ko: '백암성 항복' },
			{ at: P.ansi, from: w(645, 6, 20), to: w(645, 9, 18), en: 'Siege of Ansi', ko: '안시성 전투' }
		],
		outcome: 'lost',
		sure: 'record',
		note: 'Li Shiji crossed the Liao, took Gaemo, Bisa and Yodong; Taizong himself then sat eighty-eight days before Ansi and withdrew as winter came (Old Book of Tang; Samguk Sagi).'
	},
	{
		id: 'tang-645-fleet',
		en: 'Zhang Liang’s fleet',
		ko: '장량의 수군',
		from: 645,
		side: 'china',
		troops: 43000,
		naval: true,
		route: [P.donglai, P.bisa],
		battle: { en: 'Bisa falls', ko: '비사성 함락' },
		at: [w(645, 4, 1), w(645, 4, 28)],
		fights: [{ at: P.bisa, from: w(645, 4, 28), to: w(645, 5, 2), en: 'Bisa stormed', ko: '비사성 함락' }],
		outcome: 'won',
		sure: 'record',
		note: 'Forty-three thousand on five hundred ships crossed from Laizhou and took Bisa on the Liaodong tip (Old Book of Tang, 645).'
	},
	{
		id: 'goguryeo-645',
		en: 'Go Yeonsu’s relief of Ansi',
		ko: '고연수의 안시성 구원',
		from: 645,
		side: 'goguryeo',
		troops: 150000,
		route: [P.pyongyang, P.yaluFord, P.jupil],
		battle: { en: 'Jupil Mountain', ko: '주필산 전투' },
		at: [w(645, 5, 20), w(645, 6, 5), w(645, 6, 21)],
		fights: [{ at: P.jupil, from: w(645, 6, 21), to: w(645, 6, 24), en: 'Jupil Mountain', ko: '주필산 전투' }],
		outcome: 'lost',
		sure: 'record',
		note: 'A hundred and fifty thousand Goguryeo and Malgal marched to lift the siege and were beaten under Jupil Mountain; Go Yeonsu surrendered. Ansi held without them (Old Book of Tang).'
	},
	{
		id: 'alliance-655',
		en: 'Goguryeo and Baekje take thirty-three fortresses',
		ko: '여제 연합의 신라 33성 탈취',
		from: 655,
		side: 'goguryeo',
		route: [P.pyongyang, P.silsaNorth],
		battle: { en: 'Thirty-three fortresses', ko: '북쪽 변경 33성' },
		at: [w(654, 12, 15), w(655, 1, 25)],
		outcome: 'won',
		sure: 'record',
		note: 'Goguryeo with Baekje and the Malgal took thirty-three fortresses on Silla’s northern border (Samguk Sagi, Muyeol 2). Chunchu sent to Tang for help.'
	},
	{
		id: 'baekje-655',
		en: 'Baekje’s share of the thirty-three',
		ko: '여제 연합 (백제)',
		from: 655,
		side: 'baekje',
		route: [P.sabi, P.silsaNorth],
		at: [w(654, 12, 15), w(655, 1, 25)],
		outcome: 'won',
		sure: 'approx',
		note: 'Baekje’s arm of the 655 offensive. The record names the allies, not their roads; this line is ours.'
	},
	{
		id: 'tang-660',
		en: 'Su Dingfang crosses the sea',
		ko: '소정방의 백제 원정',
		from: 660,
		side: 'china',
		troops: 130000,
		naval: true,
		route: [P.chengshan, P.deokmul, P.gibeolpo, P.sabi],
		battle: { en: 'Sabi falls', ko: '사비성 함락' },
		at: [w(660, 6, 5), w(660, 6, 21), w(660, 7, 9), w(660, 7, 12)],
		fights: [
			{ at: P.gibeolpo, from: w(660, 7, 9), to: w(660, 7, 10), en: 'Landing at Gibeolpo', ko: '기벌포 상륙' },
			{ at: P.sabi, from: w(660, 7, 12), to: w(660, 7, 14), en: 'Siege of Sabi', ko: '사비성 전투' }
		],
		outcome: 'won',
		sure: 'record',
		note: 'A hundred and thirty thousand sailed from Chengshan, met the Silla prince at Deokmul island and landed at the Baekgang mouth; Sabi fell in days (Samguk Sagi; Old Book of Tang, 660).'
	},
	{
		id: 'silla-660',
		en: 'Kim Yushin’s march on Sabi',
		ko: '김유신의 백제 원정',
		from: 660,
		side: 'silla',
		troops: 50000,
		route: [P.gyeongju, P.namcheon, P.tanhyeon, P.hwangsan, P.sabi],
		battle: { en: 'Hwangsan Plain', ko: '황산벌 전투' },
		at: [w(660, 5, 26), w(660, 6, 18), w(660, 7, 7), w(660, 7, 9), w(660, 7, 12)],
		fights: [
			{ at: P.hwangsan, from: w(660, 7, 9), to: w(660, 7, 10), en: 'Hwangsan Plain', ko: '황산벌 전투' },
			{ at: P.sabi, from: w(660, 7, 12), to: w(660, 7, 14), en: 'Siege of Sabi', ko: '사비성 전투' }
		],
		outcome: 'won',
		sure: 'record',
		note: 'Fifty thousand came over Tanhyeon to the Hwangsan Plain, where Gyebaek’s five thousand beat them back four times before the boy Gwanchang’s death broke them (Samguk Sagi, 660).'
	},
	{
		id: 'tang-661',
		en: 'Tang besieges Pyongyang',
		ko: '당의 평양성 포위',
		from: 661,
		to: 662,
		side: 'china',
		naval: true,
		route: [P.donglai, P.taedongMouth, P.pyongyang],
		battle: { en: 'Siege of Pyongyang', ko: '평양성 포위' },
		at: [w(661, 7, 10), w(661, 8, 1), w(661, 8, 15)],
		fights: [{ at: P.pyongyang, from: w(661, 8, 15), to: w(662, 2, 6), en: 'Siege of Pyongyang', ko: '평양성 포위' }],
		outcome: 'lost',
		sure: 'record',
		note: 'Su Dingfang’s fleet came up the Taedong and laid siege through the winter; Kim Yushin hauled rice to the camp in the snow; Yeon Gesomun crushed a Tang army on the Sasu and the siege was raised (Samguk Sagi, 661–662).'
	},
	{
		id: 'wa-663',
		en: 'The Wa fleet for Baekje',
		ko: '왜의 백제 구원군',
		from: 663,
		side: 'wa',
		troops: 27000,
		naval: true,
		route: [P.nanotsu, P.tsushima, P.baekgang],
		battle: { en: 'Battle of Baekgang', ko: '백강 전투' },
		at: [w(663, 6, 1), w(663, 7, 10), w(663, 8, 27)],
		fights: [{ at: P.baekgang, from: w(663, 8, 27), to: w(663, 8, 29), en: 'Battle of Baekgang', ko: '백강 전투' }],
		outcome: 'lost',
		sure: 'record',
		note: 'Twenty-seven thousand sailed to restore Baekje; at the Baekgang mouth the Tang fleet burned four hundred of their ships and the sea ran red (Nihon shoki; Old Book of Tang, 663).'
	},
	{
		id: 'tang-667',
		en: 'Li Shiji’s last war',
		ko: '이세적의 고구려 원정',
		from: 667,
		to: 668,
		side: 'china',
		route: [P.liucheng, P.sinseong, P.yodong, P.yaluFord, P.pyongyang],
		battle: { en: 'Pyongyang falls', ko: '평양성 함락' },
		at: [w(667, 2, 1), w(667, 9, 14), w(668, 1, 10), w(668, 6, 1), w(668, 8, 20)],
		fights: [
			{ at: P.sinseong, from: w(667, 9, 1), to: w(667, 9, 14), en: 'Siege of Sinseong', ko: '신성 전투' },
			{ at: P.pyongyang, from: w(668, 8, 20), to: w(668, 9, 21), en: 'Siege of Pyongyang', ko: '평양성 전투' }
		],
		outcome: 'won',
		sure: 'record',
		note: 'Li Shiji took Sinseong and the Liaodong forts in 667 and joined Silla before Pyongyang in 668; after a month’s siege the monk Sinseong opened a gate and Bojang surrendered (Samguk Sagi; Old Book of Tang).'
	},
	{
		id: 'silla-668',
		en: 'Munmu’s march on Pyongyang',
		ko: '문무왕의 고구려 원정',
		from: 668,
		side: 'silla',
		route: [P.gyeongju, P.hanseong, P.pyongyang],
		battle: { en: 'Pyongyang falls', ko: '평양성 함락' },
		at: [w(668, 6, 21), w(668, 7, 16), w(668, 8, 25)],
		fights: [{ at: P.pyongyang, from: w(668, 8, 25), to: w(668, 9, 21), en: 'Siege of Pyongyang', ko: '평양성 전투' }],
		outcome: 'won',
		sure: 'record',
		note: 'Kim Inmun led Silla’s host north from Hanseong to join the Tang before Pyongyang (Samguk Sagi, 668); Kim Yushin, old and ill, stayed to guard the realm.'
	},
	{
		id: 'tang-675',
		en: 'Li Jinxing at Maeso',
		ko: '이근행의 매소성 전투',
		from: 675,
		side: 'china',
		troops: 200000,
		route: [P.pyongyang, P.maeso],
		battle: { en: 'Battle of Maeso Fortress', ko: '매소성 전투' },
		at: [w(675, 8, 1), w(675, 9, 20)],
		fights: [{ at: P.maeso, from: w(675, 9, 20), to: w(675, 9, 30), en: 'Battle of Maeso', ko: '매소성 전투' }],
		outcome: 'lost',
		sure: 'record',
		note: 'The Samguk Sagi has two hundred thousand Tang men camped at Maeso routed by Silla, with 30,380 horses taken (675). Tang’s grip on the peninsula broke.'
	},
	{
		id: 'tang-676',
		en: 'Xue Rengui’s fleet at Gibeolpo',
		ko: '설인귀의 기벌포 전투',
		from: 676,
		side: 'china',
		naval: true,
		route: [P.donglai, P.deokmul, P.gibeolpo],
		battle: { en: 'Battle of Gibeolpo', ko: '기벌포 전투' },
		at: [w(676, 10, 1), w(676, 10, 20), w(676, 11, 1)],
		fights: [{ at: P.gibeolpo, from: w(676, 11, 1), to: w(676, 11, 29), en: 'Battle of Gibeolpo', ko: '기벌포 전투' }],
		outcome: 'lost',
		sure: 'record',
		note: 'Silla’s fleet under Sideuk lost the first fight and won the next twenty-two, killing four thousand (Samguk Sagi, 676). The war ended; Silla held the land south of the Taedong.'
	},
	{
		id: 'baekje-636',
		en: 'Uso’s ambush at the Jade Gate',
		ko: '우소의 옥문곡 매복',
		from: 636,
		side: 'baekje',
		troops: 500,
		route: [P.sabi, P.okmun],
		at: [w(636, 5, 1), w(636, 5, 20)],
		fights: [{ at: P.okmun, from: w(636, 5, 20), to: w(636, 5, 24), en: 'Jade Gate Valley', ko: '옥문곡 전투' }],
		battle: { en: 'Jade Gate Valley', ko: '옥문곡' },
		outcome: 'lost',
		sure: 'record',
		note: 'Five hundred Baekje men under Uso hid in the valley below Obongsan; the queen read the winter frogs at the Jade Gate Pond and Alcheon’s two thousand killed them all (Samguk Sagi, Seondeok 5; Samguk Yusa).'
	},
	{
		id: 'goguryeo-638',
		en: 'Goguryeo at Chiljung',
		ko: '고구려의 칠중성 공격',
		from: 638,
		side: 'goguryeo',
		route: [P.pyongyang, P.chiljung],
		at: [w(638, 9, 20), w(638, 10, 10)],
		fights: [{ at: P.chiljung, from: w(638, 10, 10), to: w(638, 11, 10), en: 'Chiljung fortress', ko: '칠중성 전투' }],
		battle: { en: 'Chiljung', ko: '칠중성' },
		outcome: 'lost',
		sure: 'record',
		note: 'Goguryeo struck Chiljung on the Imjin in the 10th month; in the 11th Alcheon beat it outside the walls (Samguk Sagi, Seondeok 7).'
	},
	{
		id: 'silla-644',
		en: 'Kim Yushin’s seven fortresses',
		ko: '김유신의 백제 7성 공취',
		from: 644,
		side: 'silla',
		route: [P.gyeongju, P.gahye],
		at: [w(644, 9, 1), w(644, 9, 25)],
		fights: [{ at: P.gahye, from: w(644, 9, 20), to: w(644, 9, 30), en: 'Seven Baekje fortresses', ko: '백제 7성' }],
		battle: { en: 'Seven fortresses', ko: '7성' },
		outcome: 'won',
		sure: 'approx',
		note: 'Kim Yushin took seven Baekje fortresses, Gahye among them (Samguk Sagi, Seondeok 13). Where they stood is a reading: the hill forts Baekje held west of the Nakdong after Daeya.'
	},
	{
		id: 'silla-645',
		en: 'Silla’s 30,000 strike north',
		ko: '신라 3만의 고구려 남부 공격',
		from: 645,
		side: 'silla',
		troops: 30000,
		route: [P.hanseong, P.suguk],
		at: [w(645, 5, 1), w(645, 5, 20)],
		outcome: 'mixed',
		sure: 'approx',
		note: 'Silla sent 30,000 to help Tang by striking Goguryeo’s south (Samguk Sagi, Seondeok 14). Their road is ours. Baekje took seven of Silla’s fortresses behind them.'
	},
	{
		id: 'baekje-645',
		en: 'Baekje strikes behind Silla',
		ko: '백제의 신라 서쪽 7성 기습',
		from: 645,
		side: 'baekje',
		route: [P.sabi, P.sillaWest],
		at: [w(645, 5, 5), w(645, 5, 25)],
		fights: [{ at: P.sillaWest, from: w(645, 5, 20), to: w(645, 5, 30), en: 'Seven western fortresses', ko: '서쪽 7성' }],
		battle: { en: 'Seven fortresses', ko: '서쪽 7성' },
		outcome: 'won',
		sure: 'approx',
		note: 'While Silla’s army was away north, Baekje took seven fortresses in its west (Samguk Sagi, Seondeok 14). Which seven is a reading.'
	},
	{
		id: 'tang-645-retreat',
		en: 'Taizong’s retreat',
		ko: '당 태종의 퇴각',
		from: 645,
		side: 'china',
		route: [P.ansi, P.liaoFord, P.liucheng],
		at: [w(645, 9, 18), w(645, 10, 10), w(645, 10, 25)],
		outcome: 'lost',
		sure: 'record',
		note: 'The host turned for home in the 9th month and crossed the Liao swamps in wind and snow; seven or eight horses in ten died (Zizhi tongjian).'
	},
	{
		id: 'tang-647',
		en: 'Li Shiji’s raid over the Liao',
		ko: '이세적의 요동 습격',
		from: 647,
		side: 'china',
		troops: 3000,
		route: [P.liucheng, P.sinseong],
		at: [w(647, 3, 1), w(647, 5, 1)],
		fights: [{ at: P.sinseong, from: w(647, 4, 25), to: w(647, 5, 5), en: 'Outer walls burned', ko: '외성 소각' }],
		battle: { en: 'Namso and Sinseong', ko: '남소·신성' },
		outcome: 'mixed',
		sure: 'record',
		note: 'Tang changed its war to raids: Li Shiji crossed the Liao, beat the Goguryeo at Namso and burned the outer walls round Sinseong (Zizhi tongjian, 647).'
	},
	{
		id: 'tang-647-fleet',
		en: 'Niu Jinda’s raid by sea',
		ko: '우진달의 해상 습격',
		from: 647,
		side: 'china',
		naval: true,
		route: [P.donglai, P.seokLiao],
		at: [w(647, 4, 1), w(647, 7, 1)],
		fights: [{ at: P.seokLiao, from: w(647, 6, 20), to: w(647, 7, 5), en: 'Seokseong', ko: '석성 전투' }],
		battle: { en: 'Seokseong', ko: '석성' },
		outcome: 'mixed',
		sure: 'record',
		note: 'Niu Jinda’s fleet raided the Liaodong coast, fought over a hundred times and broke Seokseong (Zizhi tongjian, 647).'
	},
	{
		id: 'baekje-647',
		en: 'Baekje at Musan',
		ko: '백제의 무산성 공격',
		from: 647,
		side: 'baekje',
		troops: 10000,
		route: [P.sabi, P.musan],
		at: [w(647, 10, 1), w(647, 10, 15)],
		fights: [{ at: P.musan, from: w(647, 10, 15), to: w(647, 10, 25), en: 'Musan, Gammul, Dongjam', ko: '무산·감물·동잠' }],
		battle: { en: 'Musan', ko: '무산성' },
		outcome: 'lost',
		sure: 'record',
		note: 'Baekje’s 10,000 struck Musan, Gammul and Dongjam; Bi Nyeongja and his son charged and died, and Kim Yushin broke them (Samguk Sagi, Jindeok 1).'
	},
	{
		id: 'tang-648',
		en: 'Tang’s fleet at Bakjak',
		ko: '당 수군의 박작성 공격',
		from: 648,
		side: 'china',
		troops: 30000,
		naval: true,
		route: [P.donglai, P.bakjak],
		at: [w(648, 4, 1), w(648, 6, 1)],
		fights: [{ at: P.bakjak, from: w(648, 6, 1), to: w(648, 6, 25), en: 'Siege of Bakjak', ko: '박작성 전투' }],
		battle: { en: 'Bakjak', ko: '박작성' },
		outcome: 'lost',
		sure: 'record',
		note: 'Xue Wanche’s 30,000 sailed to the Yalu mouth and besieged Bakjak; 30,000 Goguryeo came to its relief and Tang withdrew (Zizhi tongjian, 648).'
	},
	{
		id: 'baekje-660-rising',
		en: 'Boksin’s rising',
		ko: '복신의 부흥군',
		from: 660,
		to: 661,
		side: 'baekje',
		route: [P.imjon, P.sabi],
		at: [w(660, 8, 26), w(661, 2, 1)],
		fights: [{ at: P.sabi, from: w(661, 2, 1), to: w(661, 4, 20), en: 'Siege of Sabi', ko: '사비성 포위' }],
		battle: { en: 'Sabi besieged', ko: '사비성 포위' },
		outcome: 'mixed',
		sure: 'record',
		note: 'Boksin and Dochim gathered Baekje again at Imjon and Juryu and besieged Liu Renyuan in Sabi; Silla’s relief under Pumil was beaten at Duryangyun (Samguk Sagi, Muyeol 7–8).'
	},
	{
		id: 'goguryeo-660',
		en: 'Goguryeo takes Chiljung',
		ko: '고구려의 칠중성 함락',
		from: 660,
		side: 'goguryeo',
		route: [P.pyongyang, P.chiljung],
		at: [w(660, 10, 15), w(660, 11, 1)],
		fights: [{ at: P.chiljung, from: w(660, 11, 1), to: w(660, 11, 20), en: 'Chiljung falls', ko: '칠중성 함락' }],
		battle: { en: 'Chiljung', ko: '칠중성' },
		outcome: 'won',
		sure: 'record',
		note: 'Goguryeo struck Chiljung while Silla’s strength was in Baekje; the commander Pilbu fought until the wall was set on fire and died (Samguk Sagi, Muyeol 7; Pilbu’s life).'
	},
	{
		id: 'goguryeo-661',
		en: 'Siege of Bukhansan',
		ko: '북한산성 포위',
		from: 661,
		side: 'goguryeo',
		route: [P.pyongyang, P.bukhansan],
		at: [w(661, 4, 20), w(661, 5, 9)],
		fights: [{ at: P.bukhansan, from: w(661, 5, 9), to: w(661, 5, 29), en: 'Siege of Bukhansan', ko: '북한산성 전투' }],
		battle: { en: 'Bukhansan', ko: '북한산성' },
		outcome: 'lost',
		sure: 'record',
		note: 'Noeumsin of Goguryeo and Saenghae of the Malgal besieged Bukhansan for twenty days; Dongtacheon held with a few thousand, and a falling star and thunder broke the siege (Samguk Sagi, Muyeol 8).'
	},
	{
		id: 'tang-661-yalu',
		en: 'Qibi Heli at the Yalu',
		ko: '계필하력의 압록 전투',
		from: 661,
		side: 'china',
		route: [P.liucheng, P.yaluFord],
		at: [w(661, 6, 1), w(661, 9, 1)],
		fights: [{ at: P.yaluFord, from: w(661, 9, 1), to: w(661, 9, 15), en: 'Battle of the Yalu', ko: '압록 전투' }],
		battle: { en: 'The Yalu', ko: '압록' },
		outcome: 'mixed',
		sure: 'record',
		note: 'Qibi Heli broke Yeon Namsaeng at the Yalu, some 30,000 killed, and was then called home to face a Tiele rising (Zizhi tongjian).'
	},
	{
		id: 'goguryeo-662',
		en: 'Yeon Gaesomun at the Sasu',
		ko: '연개소문의 사수 전투',
		from: 661,
		to: 662,
		side: 'goguryeo',
		route: [P.pyongyang, P.sasu],
		at: [w(661, 12, 25), w(662, 1, 10)],
		fights: [{ at: P.sasu, from: w(662, 1, 10), to: w(662, 1, 25), en: 'Battle of the Sasu', ko: '사수 전투' }],
		battle: { en: 'The Sasu', ko: '사수' },
		outcome: 'won',
		sure: 'record',
		note: 'Yeon Gaesomun fell on Pang Xiaotai’s army camped by the Sasu and destroyed it; Pang and his thirteen sons died (Samguk Sagi, Bojang 21; Old Book of Tang).'
	},
	{
		id: 'silla-662',
		en: 'Kim Yushin’s rice through the snow',
		ko: '김유신의 군량 수송',
		from: 661,
		to: 662,
		side: 'silla',
		route: [P.gyeongju, P.chiljung, P.pyongyang],
		at: [w(661, 12, 10), w(662, 1, 23), w(662, 2, 6)],
		fights: [{ at: P.pyoha, from: w(662, 2, 10), to: w(662, 2, 20), en: 'The Pyo crossing', ko: '표하 전투' }],
		battle: { en: 'Rice delivered', ko: '군량 전달' },
		outcome: 'won',
		sure: 'record',
		note: 'Two thousand carts of rice and grain across the frozen Imjin and over the passes to the Tang camp at Pyongyang; on the way home Yushin turned on his pursuers at the Pyo and killed ten thousand (Samguk Sagi, Munmu 2; Kim Yushin’s life).'
	},
	{
		id: 'tang-663',
		en: 'The siege of Juryu',
		ko: '주류성 포위',
		from: 663,
		side: 'china',
		route: [P.sabi, P.juryu],
		at: [w(663, 8, 13), w(663, 8, 17)],
		fights: [{ at: P.juryu, from: w(663, 8, 17), to: w(663, 9, 7), en: 'Siege of Juryu', ko: '주류성 전투' }],
		battle: { en: 'Juryu surrenders', ko: '주류성 항복' },
		outcome: 'won',
		sure: 'record',
		note: 'Liu Rengui’s fleet went up the river while Silla and Tang came by land; when the Wa fleet burned at Baekgang, Juryu gave up (Nihon shoki; Samguk Sagi, Munmu 3).'
	},
	{
		id: 'tang-668-buyeo',
		en: 'Xue Rengui takes Buyeo',
		ko: '설인귀의 부여성 공략',
		from: 668,
		side: 'china',
		troops: 3000,
		route: [P.sinseong, P.buyeoFort],
		at: [w(668, 1, 15), w(668, 2, 20)],
		fights: [{ at: P.buyeoFort, from: w(668, 2, 15), to: w(668, 2, 28), en: 'Buyeo fortress', ko: '부여성 전투' }],
		battle: { en: 'Buyeo fortress', ko: '부여성' },
		outcome: 'won',
		sure: 'record',
		note: 'Xue Rengui with 3,000 took Buyeo fortress and forty more forts came over (Zizhi tongjian, 668).'
	},
	{
		id: 'silla-670',
		en: 'Seol Oyu crosses the Yalu',
		ko: '설오유의 압록 도하',
		from: 670,
		side: 'silla',
		troops: 20000,
		route: [P.chiljung, P.yaluFord, P.ogol],
		at: [w(670, 2, 1), w(670, 2, 28), w(670, 3, 4)],
		fights: [{ at: P.ogol, from: w(670, 3, 4), to: w(670, 4, 4), en: 'Ogol', ko: '오골성 전투' }],
		battle: { en: 'Ogol', ko: '오골성' },
		outcome: 'won',
		sure: 'record',
		note: 'Seol Oyu of Silla and Go Yeonmu of the Goguryeo loyalists, ten thousand each, crossed the Yalu and beat the Malgal at Gaedonyang before Ogol (Samguk Sagi, Munmu 10).'
	},
	{
		id: 'silla-671',
		en: 'Jukji at Seokseong',
		ko: '죽지의 석성 전투',
		from: 671,
		side: 'silla',
		route: [P.tanhyeon, P.seokseong],
		at: [w(671, 5, 20), w(671, 6, 1)],
		fights: [{ at: P.seokseong, from: w(671, 6, 1), to: w(671, 6, 10), en: 'Battle of Seokseong', ko: '석성 전투' }],
		battle: { en: 'Seokseong', ko: '석성' },
		outcome: 'won',
		sure: 'record',
		note: 'Jukji beat the Tang garrison of Sabi at Seokseong, 5,300 killed (Samguk Sagi, Munmu 11).'
	},
	{
		id: 'tang-672',
		en: 'Tang and Malgal at Seokmun',
		ko: '당·말갈의 석문 전투',
		from: 672,
		side: 'china',
		route: [P.pyongyang, P.seokmun],
		at: [w(672, 7, 1), w(672, 8, 1)],
		fights: [{ at: P.seokmun, from: w(672, 8, 1), to: w(672, 8, 10), en: 'Battle of Seokmun', ko: '석문 전투' }],
		battle: { en: 'Seokmun', ko: '석문' },
		outcome: 'won',
		sure: 'record',
		note: 'Gao Kan and Li Jinxing broke Silla’s army on the Seokmun field; Kim Yushin’s son Wonsul fled and his father would not see him again (Samguk Sagi, Munmu 12). Where Seokmun was is a reading.'
	},
	{
		id: 'tang-673',
		en: 'Tang at Horo',
		ko: '당의 호로하 전투',
		from: 673,
		side: 'china',
		route: [P.pyongyang, P.horo],
		at: [w(673, 4, 15), w(673, 5, 1)],
		fights: [{ at: P.horo, from: w(673, 5, 1), to: w(673, 5, 10), en: 'Horo on the Imjin', ko: '호로하 전투' }],
		battle: { en: 'Horo', ko: '호로하' },
		outcome: 'won',
		sure: 'record',
		note: 'Li Jinxing beat the Goguryeo loyalists at Horo on the Imjin; the last of them fled to Silla (Zizhi tongjian; Samguk Sagi, Munmu 13).'
	},
	{
		id: 'tang-675-chiljung',
		en: 'Liu Rengui breaks Chiljung',
		ko: '유인궤의 칠중성 공략',
		from: 675,
		side: 'china',
		route: [P.pyongyang, P.chiljung],
		at: [w(675, 1, 10), w(675, 2, 1)],
		fights: [{ at: P.chiljung, from: w(675, 2, 1), to: w(675, 2, 15), en: 'Chiljung falls', ko: '칠중성 함락' }],
		battle: { en: 'Chiljung', ko: '칠중성' },
		outcome: 'won',
		sure: 'record',
		note: 'Liu Rengui broke Chiljung; Munmu sent an apology and tribute, and Tang pulled part of its strength back for the Tibetan war (Zizhi tongjian; Samguk Sagi, Munmu 15).'
	},
	{
		id: 'tang-675-fleet',
		en: 'Xue Rengui’s fleet at Cheonseong',
		ko: '설인귀의 천성 공격',
		from: 675,
		side: 'china',
		naval: true,
		route: [P.donglai, P.deokmul, P.cheonseong],
		at: [w(675, 8, 15), w(675, 9, 1), w(675, 9, 10)],
		fights: [{ at: P.cheonseong, from: w(675, 9, 10), to: w(675, 9, 20), en: 'Cheonseong', ko: '천성 전투' }],
		battle: { en: 'Cheonseong', ko: '천성' },
		outcome: 'lost',
		sure: 'record',
		note: 'Xue Rengui brought a fleet up to Cheonseong to feed the army at Maeso; Silla’s Mungun beat him, 1,400 killed and forty ships taken (Samguk Sagi, Munmu 15). Cheonseong’s place is a reading.'
	},
	{
		id: 'laterbaekje-927',
		en: 'Kyun Hwon takes Gyeongju',
		ko: '견훤의 경주 공격',
		from: 927,
		side: 'laterbaekje',
		route: [P.jeonju, P.gyeongju],
		at: [w(927, 8, 1), w(927, 9, 15)],
		fights: [{ at: P.gyeongju, from: w(927, 9, 15), to: w(927, 9, 30), en: 'Gyeongju falls', ko: '경주 함락' }],
		battle: { en: 'Gyeongju', ko: '경주' },
		outcome: 'won',
		sure: 'approx',
		note: 'Kyun Hwon came over the Sobaek and took the old capital in the 9th month; the king of Silla died in the ride out (Samguk Sagi, Gyeongae 1). The road is a reading.'
	},
	{
		id: 'goryeo-927',
		en: 'Wang Geon marches on Gyeongju',
		ko: '왕건의 경주 구원',
		from: 927,
		side: 'goryeo',
		troops: 10000,
		route: [P.gaeseong, P.gongsan],
		at: [w(927, 9, 1), w(927, 10, 1)],
		fights: [{ at: P.gongsan, from: w(927, 10, 1), to: w(927, 10, 25), en: 'Battle of Gongsan', ko: '공산 전투' }],
		battle: { en: 'Gongsan', ko: '공산' },
		outcome: 'lost',
		sure: 'record',
		note: 'Wang Geon went south to save the Silla king, was caught at Gongsan by Kyun Hwon and nearly killed; Shin Sungyeom died in his place (Samguk Sagi, Taejo 10).'
	},
	{
		id: 'goryeo-930',
		en: 'Gochang',
		ko: '고창 전투',
		from: 930,
		side: 'goryeo',
		troops: 30000,
		route: [P.gaeseong, P.gochang],
		at: [w(930, 11, 1), w(930, 12, 15)],
		fights: [{ at: P.gochang, from: w(930, 12, 15), to: w(930, 12, 30), en: 'Battle of Gochang', ko: '고창 전투' }],
		battle: { en: 'Gochang', ko: '고창' },
		outcome: 'won',
		sure: 'record',
		note: 'Wang Geon beat Kyun Hwon at Gochang; the lords along the Nakdong changed sides (Samguk Sagi, Taejo 13). The 30,000 is the chronicle’s figure.'
	},
	{
		id: 'goryeo-936',
		en: 'Wang Geon’s march to Illicheon',
		ko: '왕건의 일리천 진군',
		from: 936,
		side: 'goryeo',
		troops: 87000,
		route: [P.gaeseong, P.illicheon],
		at: [w(936, 8, 1), w(936, 9, 8)],
		fights: [{ at: P.illicheon, from: w(936, 9, 8), to: w(936, 9, 15), en: 'Battle of Illicheon', ko: '일리천 전투' }],
		battle: { en: 'Illicheon', ko: '일리천' },
		outcome: 'won',
		sure: 'record',
		note: 'Goryeo’s host, the chronicle says 87,000 with the Silla and Later Baekje lords, met Singeom’s army at the Illicheon, and Later Baekje surrendered (Samguk Sagi, Taejo 19). Illicheon’s place is the leading reading.'
	}
];

const MONTH = 1 / 12;
/** How long an arrow stays on the map after the host reaches its goal, in the story view. */
const LINGER = 2 * MONTH;

/** When a campaign starts and ends (its first and last stop, or its years). */
export function campaignSpan(c: Campaign): [number, number] {
	if (c.at?.length) return [c.at[0], c.at[c.at.length - 1]];
	return [c.from, (c.to ?? c.from) + 11 * MONTH];
}

/** A campaign in the field: `reach` is how far along its route the host has come, in stops (0 … stops − 1). */
export interface CampaignNow {
	c: Campaign;
	reach: number;
	/** the host has reached its goal */
	done: boolean;
}

/**
 * The campaigns in the field. In the story view (`monthly`) `when` is the start of a lunar month and the
 * whole month counts: a host shows from the month it sets out until two months after it arrives, its
 * arrow as long as the road it has covered by the month's end. In the other views the whole year counts
 * and every arrow is drawn whole.
 */
export function campaignsAt(when: number, monthly = false): CampaignNow[] {
	const out: CampaignNow[] = [];
	for (const c of CAMPAIGNS) {
		const [a, b] = campaignSpan(c);
		const last = c.route.length - 1;
		if (!monthly) {
			const y = Math.floor(when);
			if (y >= Math.floor(a) && y <= Math.floor(b)) out.push({ c, reach: last, done: true });
			continue;
		}
		const end = when + MONTH;
		/* a host stays while its last fight burns (Ansi's siege outlasts the march by three months) */
		const gone = Math.max(b + LINGER, ...(c.fights ?? []).map((f) => f.to));
		if (a >= end - 1e-6 || gone < when) continue;
		let reach = last;
		if (c.at?.length === c.route.length && end < b) {
			const t = c.at;
			reach = 0;
			for (let i = 1; i < t.length; i++) {
				if (end >= t[i]) reach = i;
				else {
					reach = i - 1 + Math.max(0, (end - t[i - 1]) / Math.max(1e-6, t[i] - t[i - 1]));
					break;
				}
			}
		}
		out.push({ c, reach, done: end >= b });
	}
	return out;
}

/** A battle burning now: its place, its name and the side that marched to it. */
export interface FireNow {
	key: string;
	at: LonLat;
	en: string;
	ko: string;
	c: Campaign;
}

/**
 * The battles burning: in the story view every fight whose days touch the month; in the other views
 * every fight of the year, and a campaign with no dated fights burns at its goal for its whole span.
 */
export function firesAt(when: number, monthly = false): FireNow[] {
	const out: FireNow[] = [];
	for (const c of CAMPAIGNS) {
		const [a, b] = campaignSpan(c);
		const fights: Fight[] =
			c.fights ?? (c.battle ? [{ at: c.route[c.route.length - 1], from: a, to: b, en: c.battle.en, ko: c.battle.ko }] : []);
		fights.forEach((f, i) => {
			const live = monthly ? f.from < when + MONTH - 1e-6 && f.to >= when : Math.floor(when) >= Math.floor(f.from) && Math.floor(when) <= Math.floor(f.to);
			/* two hosts at one siege (Sabi 660, Pyongyang 668) make one fire */
			if (live && !out.some((o) => o.en === f.en && o.at[0] === f.at[0] && o.at[1] === f.at[1])) out.push({ key: `${c.id}:${i}`, at: f.at, en: f.en, ko: f.ko, c });
		});
	}
	return out;
}
