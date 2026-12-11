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

export type LonLat = [number, number];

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
	mijilbu: [129.35, 36.11] as LonLat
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
		route: [P.liucheng, P.gaemo, P.yodong, P.ansi],
		battle: { en: 'Siege of Ansi', ko: '안시성 전투' },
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
		route: [P.pyongyang, P.yaluFord, P.ansi],
		battle: { en: 'Jupil Mountain', ko: '주필산 전투' },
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
		route: [P.gyeongju, P.tanhyeon, P.hwangsan, P.sabi],
		battle: { en: 'Hwangsan Plain', ko: '황산벌 전투' },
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
		outcome: 'lost',
		sure: 'record',
		note: 'Silla’s fleet under Sideuk lost the first fight and won the next twenty-two, killing four thousand (Samguk Sagi, 676). The war ended; Silla held the land south of the Taedong.'
	}
];

/** The campaigns in the field in `year`. */
export function campaignsAt(year: number): Campaign[] {
	return CAMPAIGNS.filter((c) => year >= c.from && year <= (c.to ?? c.from));
}
