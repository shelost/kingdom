/**
 * The story's years month by month (Heewon, 2026-12-10: "make the updates and maps more granular month
 * by month"). In the story view (632–676) the timeline steps in lunar months; a moment is written as
 * `when` = year + (month − 1) / 12 + (day − 1) / 360, so 645 in the 5th month on the 17th is 645.378.
 *
 * Months are the records' own lunar months (the Samguk Sagi's annals, the Zizhi tongjian, the Old and
 * New Books of Tang, the Nihon shoki). Where the records disagree the note says so. Places are the
 * leading readings of where each fort stood.
 */

export type Lang = { en: string; ko: string };

/** The moment of a lunar month and day, as a fractional year. */
export const whenOf = (year: number, month = 1, day = 1) => year + (month - 1) / 12 + (day - 1) / 360;

/** The year and lunar month of a fractional `when`. */
export function monthOf(when: number): { year: number; month: number } {
	const year = Math.floor(when + 1e-6);
	const month = Math.min(12, Math.floor((when - year) * 12 + 1e-6) + 1);
	return { year, month };
}

const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
/** "5th month" / "5월": the lunar month of a moment. */
export function monthLabel(when: number, ko: boolean): string {
	const { month } = monthOf(when);
	return ko ? `${month}월` : `${ORD[month - 1]} month`;
}
/** "645, 5th month" / "645년 5월". */
export function formatWhen(when: number, ko: boolean): string {
	const { year, month } = monthOf(when);
	return ko ? `${year}년 ${month}월` : `${year}, ${ORD[month - 1]} month`;
}

export type MomentKind = 'court' | 'battle' | 'fall' | 'treaty' | 'death';

export interface Moment {
	when: number;
	/** a short title, a few words */
	t: string;
	tk: string;
	/** the people in it (ids in people.ts), for their portraits */
	who?: string[];
	/** an album painting for a turning point (a static path) */
	img?: string;
	en: string;
	ko: string;
	kind: MomentKind;
	/** the side the moment belongs to, for its colour */
	side: 'silla' | 'baekje' | 'goguryeo' | 'china' | 'wa' | 'gaya';
	/** a turning point: marked large on the story timeline */
	key?: boolean;
	src: string;
}

const w = whenOf;

/** The story's moments, in order. */
export const STORY_MOMENTS: Moment[] = [
	{ when: w(632, 1), t: 'Seondeok crowned', tk: '선덕 즉위', who: ['sunduk'], img: '/album_sunduk.png', en: 'Seondeok is crowned, the first queen of Silla.', ko: '선덕이 신라 첫 여왕으로 즉위한다.', kind: 'court', side: 'silla', key: true, src: 'Samguk Sagi, Seondeok 1' },
	{ when: w(636, 5), t: 'Frogs at the Jade Gate', tk: '옥문지의 개구리', who: ['sunduk', 'alchun'], en: 'Frogs at the Jade Gate: Alcheon’s men find five hundred Baekje soldiers hidden in the valley and kill them.', ko: '옥문지의 개구리. 알천의 군사가 여근곡에 숨은 백제군 오백을 벤다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Seondeok 5; Samguk Yusa' },
	{ when: w(638, 10), t: 'Chiljung attacked', tk: '칠중성 공방', who: ['alchun'], en: 'Goguryeo strikes Chiljung fortress on the Imjin; Alcheon drives it off the next month.', ko: '고구려가 칠중성을 치고, 이듬달 알천이 물리친다.', kind: 'battle', side: 'goguryeo', src: 'Samguk Sagi, Seondeok 7' },
	{ when: w(641, 3), t: 'Uija is king', tk: '의자왕 즉위', who: ['euija'], en: 'Uija becomes king of Baekje.', ko: '의자가 백제 왕이 된다.', kind: 'court', side: 'baekje', src: 'Samguk Sagi, Uija 1' },
	{ when: w(642, 7), t: 'Forty forts lost', tk: '40여 성 함락', who: ['euija'], en: 'Uija takes some forty fortresses in Silla’s west.', ko: '의자왕이 신라 서쪽 40여 성을 빼앗는다.', kind: 'battle', side: 'baekje', src: 'Samguk Sagi, Uija 2' },
	{ when: w(642, 8), t: 'The fall of Daeya', tk: '대야성 함락', who: ['gotaso', 'yunchung'], img: '/album_gotaso.png', en: 'Daeya falls to Yun Chung. Kim Pumseok and Chunchu’s daughter Gotaso die in it.', ko: '대야성이 윤충에게 함락된다. 김품석과 춘추의 딸 고타소가 죽는다.', kind: 'fall', side: 'baekje', key: true, src: 'Samguk Sagi, Seondeok 11; Uija 2' },
	{ when: w(642, 8, 15), t: 'Danghang threatened', tk: '당항성 위기', en: 'Baekje and Goguryeo plan to take Danghang, Silla’s road to Tang.', ko: '백제와 고구려가 신라의 당 가는 길 당항성을 치려 꾀한다.', kind: 'battle', side: 'baekje', src: 'Samguk Sagi, Seondeok 11' },
	{ when: w(642, 10), t: 'Yeon Gaesomun’s coup', tk: '연개소문의 정변', who: ['gesomun', 'bojang'], en: 'Yeon Gaesomun’s coup: King Yeongnyu and some 180 nobles killed, Bojang set on the throne.', ko: '연개소문의 정변. 영류왕과 대신 180여 명을 죽이고 보장을 세운다.', kind: 'court', side: 'goguryeo', key: true, src: 'Samguk Sagi, Yeongnyu 25; Old Book of Tang' },
	{ when: w(642, 11), t: 'Chunchu in Pyongyang', tk: '춘추, 평양에 가다', who: ['chunchu'], en: 'Chunchu goes to Pyongyang for help, is held, and talks his way out.', ko: '춘추가 평양에 구원을 청하러 갔다가 갇히고, 꾀로 풀려난다.', kind: 'treaty', side: 'silla', src: 'Samguk Sagi, Seondeok 11; Kim Yushin’s life' },
	{ when: w(643, 9), t: 'A plea to Tang', tk: '당에 구원 요청', who: ['taizong'], en: 'Silla’s envoy begs Tang for help; Taizong offers three cold remedies.', ko: '신라 사신이 당에 구원을 청하고, 태종이 세 가지 방책을 말한다.', kind: 'treaty', side: 'silla', src: 'Samguk Sagi, Seondeok 12; Zizhi tongjian' },
	{ when: w(644, 1), t: 'Yeon refuses Tang', tk: '연개소문, 당을 거절', who: ['gesomun'], en: 'Tang’s envoy Xiangli Xuanzhang orders Goguryeo to leave Silla alone; Yeon refuses.', ko: '당 사신 상리현장이 신라를 치지 말라 하나 연개소문이 거절한다.', kind: 'treaty', side: 'china', src: 'Zizhi tongjian; Samguk Sagi, Bojang 3' },
	{ when: w(644, 9), t: 'Yushin’s seven forts', tk: '유신의 7성', who: ['yushin'], en: 'Kim Yushin takes seven Baekje fortresses.', ko: '김유신이 백제 일곱 성을 빼앗는다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Seondeok 13' },
	{ when: w(644, 11), t: 'Taizong declares war', tk: '당 태종의 선전', who: ['taizong'], en: 'Taizong proclaims his war on Goguryeo.', ko: '당 태종이 고구려 원정을 선포한다.', kind: 'court', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(645, 4), t: 'Across the Liao', tk: '요하를 건너다', who: ['taizong', 'lishiji'], img: '/album_taizong.png', en: 'Li Shiji crosses the Liao at Tongding and takes Hyeondo.', ko: '이세적이 통정진에서 요하를 건너 현도성을 친다.', kind: 'battle', side: 'china', key: true, src: 'Zizhi tongjian; Samguk Sagi, Bojang 4' },
	{ when: w(645, 4, 26), t: 'Gaemo falls', tk: '개모성 함락', en: 'Gaemo falls: 20,000 taken.', ko: '개모성 함락. 2만이 사로잡힌다.', kind: 'fall', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(645, 5, 2), t: 'Bisa stormed', tk: '비사성 함락', en: 'Zhang Liang’s fleet storms Bisa at night.', ko: '장량의 수군이 밤에 비사성을 깨뜨린다.', kind: 'fall', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(645, 5, 5), t: 'Silla strikes, Baekje stabs', tk: '신라의 북진, 백제의 기습', who: ['euija'], en: 'Silla sends 30,000 against Goguryeo’s south; Baekje seizes seven of Silla’s western fortresses behind them.', ko: '신라가 3만으로 고구려 남쪽을 치자, 백제가 그 틈에 신라 서쪽 일곱 성을 빼앗는다.', kind: 'battle', side: 'baekje', src: 'Samguk Sagi, Seondeok 14' },
	{ when: w(645, 5, 17), t: 'Yodong burns', tk: '요동성 함락', who: ['taizong'], en: 'Yodong falls to fire and the wall breach; it becomes Tang’s Liaozhou.', ko: '요동성이 불과 성벽 붕괴로 함락되어 당의 요주가 된다.', kind: 'fall', side: 'china', key: true, src: 'Zizhi tongjian; Samguk Sagi, Bojang 4' },
	{ when: w(645, 6, 1), t: 'Baegam yields', tk: '백암성 항복', en: 'Baegam surrenders.', ko: '백암성이 항복한다.', kind: 'fall', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(645, 6, 20), t: 'Before Ansi', tk: '안시성 앞', who: ['taizong'], en: 'Tang reaches Ansi.', ko: '당군이 안시성에 이른다.', kind: 'battle', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(645, 6, 22), t: 'Jupil Mountain', tk: '주필산 전투', who: ['taizong'], en: 'Jupil Mountain: Go Yeonsu’s 150,000 broken; he surrenders.', ko: '주필산 전투. 고연수의 15만이 무너지고 항복한다.', kind: 'battle', side: 'china', key: true, src: 'Zizhi tongjian; Old Book of Tang' },
	{ when: w(645, 8), t: 'The earth mound', tk: '안시성 토산', en: 'The earth mound against Ansi’s wall: sixty days and half a million days of labour, then it falls to the defenders.', ko: '안시성 토산. 60일과 50만 공력 끝에 무너져 수비군 손에 넘어간다.', kind: 'battle', side: 'goguryeo', src: 'Zizhi tongjian' },
	{ when: w(645, 9, 18), t: 'Ansi holds', tk: '안시성이 버티다', who: ['taizong'], img: '/album_ansi.png', en: 'Taizong lifts the siege of Ansi and turns for home.', ko: '태종이 안시성 포위를 풀고 돌아간다.', kind: 'battle', side: 'goguryeo', key: true, src: 'Zizhi tongjian' },
	{ when: w(645, 10), t: 'Through the Liao swamps', tk: '요택의 퇴각', who: ['taizong'], en: 'The retreat through the Liao swamps in wind and snow.', ko: '요택을 건너는 퇴각, 바람과 눈 속에서.', kind: 'death', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(647, 1, 8), t: 'Bidam’s rising', tk: '비담의 난', who: ['sunduk', 'bidam', 'yushin'], img: '/album_sunduk_death.png', en: 'Bidam’s rising; Queen Seondeok dies. Jindeok is crowned and Kim Yushin crushes the rebels.', ko: '비담의 난. 선덕여왕이 죽고 진덕이 즉위하며 김유신이 난을 평정한다.', kind: 'death', side: 'silla', key: true, src: 'Samguk Sagi, Seondeok 16; Jindeok 1' },
	{ when: w(647, 5), t: 'Tang raids', tk: '당의 습격', who: ['lishiji'], en: 'Tang raids by land and sea: Li Shiji over the Liao, Niu Jinda on the coast.', ko: '당이 육로와 바다로 습격한다. 이세적은 요하를 건너고 우진달은 해안을 친다.', kind: 'battle', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(647, 10), t: 'Bi Nyeongja’s charge', tk: '비녕자의 돌격', who: ['yushin'], en: 'Baekje strikes Musan, Gammul and Dongjam; Bi Nyeongja dies charging, and Kim Yushin wins.', ko: '백제가 무산·감물·동잠성을 치고, 비녕자가 돌격해 죽으며 김유신이 이긴다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Jindeok 1; Bi Nyeongja’s life' },
	{ when: w(648, 6), t: 'Bakjak holds', tk: '박작성 수성', en: 'Tang’s fleet besieges Bakjak at the Yalu mouth and is driven off.', ko: '당 수군이 압록 어귀 박작성을 에워싸다 물러난다.', kind: 'battle', side: 'goguryeo', src: 'Zizhi tongjian' },
	{ when: w(648, 12), t: 'The pact in Chang’an', tk: '장안의 밀약', who: ['chunchu', 'taizong'], img: '/album_chunchu.png', en: 'Chunchu in Chang’an: Taizong promises Silla the land south of Pyongyang once the two kingdoms fall.', ko: '춘추가 장안에서 태종과 약속한다. 두 나라를 멸하면 평양 이남은 신라에게.', kind: 'treaty', side: 'silla', key: true, src: 'Samguk Sagi, Jindeok 2; Munmu 11 (the letter)' },
	{ when: w(649, 5, 26), t: 'Taizong dies', tk: '태종 붕어', who: ['taizong'], en: 'Taizong dies; his will halts the war on Goguryeo.', ko: '태종이 죽고, 유언으로 고구려 원정이 멈춘다.', kind: 'death', side: 'china', src: 'Old Book of Tang' },
	{ when: w(649, 8), t: 'Doisal', tk: '도살성 전투', who: ['yushin'], en: 'Baekje’s Eunsang takes Silla forts; Kim Yushin beats him at Doisal.', ko: '백제 은상이 신라 성들을 빼앗고, 김유신이 도살성에서 이긴다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Jindeok 3' },
	{ when: w(654, 3), t: 'Muyeol crowned', tk: '무열왕 즉위', who: ['chunchu'], en: 'Jindeok dies; Chunchu becomes King Muyeol.', ko: '진덕여왕이 죽고 춘추가 무열왕이 된다.', kind: 'court', side: 'silla', key: true, src: 'Samguk Sagi, Muyeol 1' },
	{ when: w(655, 1), t: 'Thirty-three forts', tk: '북쪽 33성 상실', who: ['gesomun', 'euija'], en: 'Goguryeo, Baekje and the Malgal take thirty-three fortresses on Silla’s northern border.', ko: '고구려·백제·말갈이 신라 북쪽 33성을 빼앗는다.', kind: 'battle', side: 'goguryeo', key: true, src: 'Samguk Sagi, Muyeol 2' },
	{ when: w(655, 5), t: 'Tang over the Liao', tk: '당의 요동 공격', who: ['sudingfang'], en: 'Tang’s Cheng Mingzhen and Su Dingfang cross the Liao and burn the outer towns.', ko: '당 정명진·소정방이 요하를 건너 외성을 불사른다.', kind: 'battle', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(656, 3), t: 'Seongchung’s warning', tk: '성충의 경고', who: ['seongchung', 'euija'], en: 'Seongchung warns Uija of a war by land and sea and dies in prison.', ko: '성충이 육로와 바다의 침공을 경고하다 옥에서 죽는다.', kind: 'death', side: 'baekje', src: 'Samguk Sagi, Uija 16' },
	{ when: w(658, 6), t: 'Raid on Jeokbong', tk: '적봉진 습격', who: ['xuerengui'], en: 'Cheng Mingzhen and Xue Rengui raid Jeokbong.', ko: '정명진·설인귀가 적봉진을 친다.', kind: 'battle', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(660, 3), t: 'Su Dingfang named', tk: '소정방 출정', who: ['gaozong', 'sudingfang'], en: 'Gaozong names Su Dingfang to lead 130,000 against Baekje.', ko: '고종이 소정방에게 13만을 주어 백제를 치게 한다.', kind: 'court', side: 'china', src: 'Samguk Sagi, Muyeol 7' },
	{ when: w(660, 5, 26), t: 'Silla marches', tk: '신라군 출정', who: ['chunchu', 'yushin'], en: 'Muyeol marches out of Gyeongju with Kim Yushin and the host.', ko: '무열왕이 김유신과 대군을 이끌고 경주를 떠난다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Muyeol 7' },
	{ when: w(660, 6, 21), t: 'Meeting at Deokmul', tk: '덕물도의 만남', who: ['munmu', 'sudingfang'], en: 'Prince Beommin meets Su Dingfang’s fleet at Deokmul island with a hundred ships.', ko: '태자 법민이 병선 백 척으로 덕물도에서 소정방을 맞는다.', kind: 'treaty', side: 'silla', src: 'Samguk Sagi, Muyeol 7' },
	{ when: w(660, 7, 9), t: 'Hwangsan Plain', tk: '황산벌', who: ['gyebek', 'gwanchang', 'yushin'], img: '/album_gyebek.png', en: 'Hwangsan Plain: Gyebaek’s 5,000 hold four charges until the boy Gwanchang dies; the same day Tang lands at Gibeolpo.', ko: '황산벌. 계백의 5천이 네 번을 막다 관창의 죽음에 무너진다. 같은 날 당군이 기벌포에 오른다.', kind: 'battle', side: 'silla', key: true, src: 'Samguk Sagi, Muyeol 7; Gyebaek’s life' },
	{ when: w(660, 7, 13), t: 'Sabi opens its gates', tk: '사비성 함락', who: ['euija'], en: 'Uija flees to Ungjin; Sabi opens its gates.', ko: '의자왕이 웅진으로 달아나고 사비성이 문을 연다.', kind: 'fall', side: 'china', key: true, src: 'Samguk Sagi, Muyeol 7' },
	{ when: w(660, 7, 18), t: 'Baekje ends', tk: '백제 멸망', who: ['euija'], en: 'Uija surrenders at Ungjin. Baekje ends.', ko: '의자왕이 웅진에서 항복한다. 백제가 끝난다.', kind: 'fall', side: 'china', key: true, src: 'Samguk Sagi, Muyeol 7' },
	{ when: w(660, 8, 26), t: 'Baekje rises again', tk: '백제 부흥', who: ['boksin', 'dochim'], en: 'Boksin and Dochim raise Baekje again from Imjon and Juryu.', ko: '복신과 도침이 임존성과 주류성에서 백제를 다시 일으킨다.', kind: 'battle', side: 'baekje', key: true, src: 'Samguk Sagi, Muyeol 7; Old Book of Tang' },
	{ when: w(660, 9, 3), t: 'Uija carried off', tk: '의자왕 압송', who: ['euija', 'sudingfang'], en: 'Su Dingfang sails home with Uija and twelve thousand captives.', ko: '소정방이 의자왕과 포로 1만 2천을 싣고 돌아간다.', kind: 'court', side: 'china', src: 'Samguk Sagi, Muyeol 7' },
	{ when: w(660, 11), t: 'Pilbu at Chiljung', tk: '칠중성의 필부', en: 'Goguryeo takes Chiljung; its commander Pilbu dies on the wall.', ko: '고구려가 칠중성을 치고 성주 필부가 성 위에서 죽는다.', kind: 'fall', side: 'goguryeo', src: 'Samguk Sagi, Muyeol 7; Pilbu’s life' },
	{ when: w(661, 5, 9), t: 'Bukhansan holds', tk: '북한산성 수성', en: 'Goguryeo and the Malgal besiege Bukhansan for twenty days; Dongtacheon holds it.', ko: '고구려와 말갈이 북한산성을 20일 에워싸나 동타천이 지켜 낸다.', kind: 'battle', side: 'goguryeo', src: 'Samguk Sagi, Muyeol 8' },
	{ when: w(661, 6), t: 'Munmu crowned', tk: '문무왕 즉위', who: ['munmu', 'chunchu'], en: 'Muyeol dies; Beommin becomes King Munmu.', ko: '무열왕이 죽고 법민이 문무왕이 된다.', kind: 'death', side: 'silla', key: true, src: 'Samguk Sagi, Muyeol 8' },
	{ when: w(661, 8), t: 'Pyongyang besieged', tk: '평양 포위', who: ['sudingfang', 'bojang'], en: 'Su Dingfang sails up the Taedong, takes Mayeup Mountain and besieges Pyongyang.', ko: '소정방이 대동강을 거슬러 마읍산을 빼앗고 평양을 에워싼다.', kind: 'battle', side: 'china', key: true, src: 'Zizhi tongjian; Samguk Sagi, Bojang 20' },
	{ when: w(661, 9), t: 'Battle of the Yalu', tk: '압록 전투', who: ['namseng'], en: 'Qibi Heli beats Yeon Namsaeng at the Yalu, then is called home.', ko: '계필하력이 압록에서 연남생을 깨뜨리고 소환된다.', kind: 'battle', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(661, 12, 10), t: 'Rice through the snow', tk: '눈길의 군량', who: ['yushin'], en: 'Kim Yushin sets out north through the snow with two thousand carts of rice for the Tang camp.', ko: '김유신이 쌀 수레 2천 대를 이끌고 눈길을 북으로 떠난다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 1–2' },
	{ when: w(662, 1), t: 'The Sasu', tk: '사수 전투', who: ['gesomun'], en: 'The Sasu: Yeon Gaesomun destroys Pang Xiaotai’s army; Pang and his thirteen sons die.', ko: '사수 전투. 연개소문이 방효태 군을 전멸시키고 방효태와 열세 아들이 죽는다.', kind: 'battle', side: 'goguryeo', key: true, src: 'Samguk Sagi, Bojang 21; Old Book of Tang' },
	{ when: w(662, 2, 6), t: 'The rice arrives', tk: '군량 전달', who: ['yushin', 'sudingfang'], en: 'Yushin’s rice reaches the Tang camp; Su Dingfang lifts the siege and sails away. Yushin fights his way home across the Pyo.', ko: '유신의 쌀이 당 진영에 닿고 소정방은 포위를 풀고 떠난다. 유신은 표하를 건너 싸우며 돌아온다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 2' },
	{ when: w(662, 5), t: 'Pung made king', tk: '부여풍 즉위', who: ['pung'], en: 'Buyeo Pung lands from Wa with five thousand men and is made king.', ko: '부여풍이 왜에서 5천과 함께 건너와 왕이 된다.', kind: 'court', side: 'baekje', src: 'Nihon shoki, Tenji 1' },
	{ when: w(663, 6), t: 'Boksin killed', tk: '복신의 죽음', who: ['boksin', 'pung'], en: 'Pung has Boksin killed.', ko: '부여풍이 복신을 죽인다.', kind: 'death', side: 'baekje', src: 'Nihon shoki; Old Book of Tang' },
	{ when: w(663, 8, 17), t: 'Juryu surrounded', tk: '주류성 포위', who: ['pung'], en: 'Tang and Silla close on Juryu by land and river.', ko: '당과 신라가 물길과 뭍으로 주류성을 에워싼다.', kind: 'battle', side: 'china', src: 'Nihon shoki; Samguk Sagi, Munmu 3' },
	{ when: w(663, 8, 27), t: 'Baekgang', tk: '백강 전투', who: ['pung'], img: '/album_red_sail.png', en: 'Baekgang: the Tang fleet burns four hundred Wa ships in two days. The sea runs red.', ko: '백강 전투. 당 수군이 이틀 만에 왜선 4백 척을 불사른다. 바다가 붉게 물든다.', kind: 'battle', side: 'china', key: true, src: 'Nihon shoki, Tenji 2; Old Book of Tang' },
	{ when: w(663, 9, 7), t: 'Juryu falls', tk: '주류성 함락', who: ['pung'], en: 'Juryu surrenders. Pung flees to Goguryeo.', ko: '주류성이 항복하고 부여풍은 고구려로 달아난다.', kind: 'fall', side: 'china', key: true, src: 'Nihon shoki, Tenji 2' },
	{ when: w(663, 11), t: 'Imjon’s last stand', tk: '임존성의 최후', en: 'Imjon holds to the last; Ji Suxin flees to Goguryeo.', ko: '임존성이 끝까지 버티다 지수신이 고구려로 달아난다.', kind: 'fall', side: 'china', src: 'Old Book of Tang; Samguk Sagi, Munmu 3' },
	{ when: w(665, 8), t: 'The oath at Chwiri', tk: '취리산 회맹', who: ['munmu'], en: 'The oath at Chwiri Mountain: Munmu and Buyeo Yung swear peace under Tang eyes.', ko: '취리산 회맹. 문무왕과 부여융이 당 앞에서 화친을 맹세한다.', kind: 'treaty', side: 'silla', src: 'Samguk Sagi, Munmu 5' },
	{ when: w(666, 5), t: 'Yeon Gaesomun dies', tk: '연개소문 사망', who: ['gesomun', 'namseng'], en: 'Yeon Gaesomun dies. His sons turn on each other; Namsaeng is driven out.', ko: '연개소문이 죽고 아들들이 서로 등을 돌려 남생이 쫓겨난다.', kind: 'death', side: 'goguryeo', key: true, src: 'Samguk Sagi, Bojang 25 (the Nihon shoki has 664)' },
	{ when: w(666, 6), t: 'Namsaeng defects', tk: '남생의 투항', who: ['namseng'], en: 'Namsaeng goes over to Tang.', ko: '남생이 당에 투항한다.', kind: 'treaty', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(666, 12), t: 'Jeongto’s twelve forts', tk: '연정토의 12성', who: ['jungto'], en: 'Yeon Jeongto brings twelve fortresses over to Silla.', ko: '연정토가 12성을 들고 신라에 투항한다.', kind: 'treaty', side: 'silla', src: 'Samguk Sagi, Munmu 6' },
	{ when: w(667, 9, 14), t: 'Sinseong falls', tk: '신성 함락', who: ['lishiji'], en: 'Li Shiji takes Sinseong; sixteen fortresses follow.', ko: '이세적이 신성을 빼앗고 16성이 뒤따른다.', kind: 'fall', side: 'china', key: true, src: 'Zizhi tongjian' },
	{ when: w(668, 2), t: 'Buyeo fortress', tk: '부여성 함락', who: ['xuerengui'], img: '/album_xue.png', en: 'Xue Rengui takes Buyeo fortress; forty more come over.', ko: '설인귀가 부여성을 빼앗고 40여 성이 항복한다.', kind: 'fall', side: 'china', src: 'Zizhi tongjian' },
	{ when: w(668, 6, 21), t: 'Silla marches north', tk: '신라군 북진', who: ['inmun'], en: 'Munmu sends Kim Inmun north with Silla’s host to join Tang.', ko: '문무왕이 김인문에게 대군을 주어 당군과 합치게 한다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 8' },
	{ when: w(668, 9, 21), t: 'Pyongyang falls', tk: '평양성 함락', who: ['bojang', 'lishiji'], img: '/album_fortress.png', en: 'Pyongyang falls; the monk Sinseong opens a gate and Bojang surrenders. Goguryeo ends.', ko: '평양성 함락. 승려 신성이 문을 열고 보장왕이 항복한다. 고구려가 끝난다.', kind: 'fall', side: 'china', key: true, src: 'Samguk Sagi, Munmu 8; Bojang 27' },
	{ when: w(668, 12), t: 'The Andong Protectorate', tk: '안동도호부', who: ['xuerengui'], en: 'Tang sets its Andong Protectorate at Pyongyang.', ko: '당이 평양에 안동도호부를 둔다.', kind: 'court', side: 'china', src: 'Old Book of Tang' },
	{ when: w(670, 3, 4), t: 'Over the Yalu', tk: '압록을 건너다', en: 'Seol Oyu and Go Yeonmu cross the Yalu with 20,000 and strike the Malgal at Ogol: the first blow of the war with Tang.', ko: '설오유와 고연무가 2만으로 압록을 건너 오골성에서 말갈을 친다. 나당전쟁의 첫 칼.', kind: 'battle', side: 'silla', key: true, src: 'Samguk Sagi, Munmu 10' },
	{ when: w(670, 6), t: 'Geom Mojam and Anseung', tk: '검모잠과 안승', who: ['ansung'], en: 'Geom Mojam raises Goguryeo again with Anseung as king; Anseung kills him and flees to Silla.', ko: '검모잠이 안승을 왕으로 고구려를 일으키나, 안승이 그를 죽이고 신라로 온다.', kind: 'court', side: 'goguryeo', src: 'Samguk Sagi, Munmu 10' },
	{ when: w(670, 7), t: 'Eighty-two forts', tk: '82성 탈환', who: ['munmu'], en: 'Silla takes eighty-two fortresses of old Baekje from the Tang garrison.', ko: '신라가 옛 백제 82성을 당군에게서 빼앗는다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 10' },
	{ when: w(670, 8), t: 'Anseung at Geumma', tk: '금마저의 안승', who: ['ansung'], en: 'Anseung is made king of Goguryeo at Geumma, under Silla.', ko: '안승이 금마저에서 신라 아래 고구려 왕이 된다.', kind: 'court', side: 'silla', src: 'Samguk Sagi, Munmu 10' },
	{ when: w(671, 6), t: 'Seokseong', tk: '석성 전투', en: 'Seokseong: Jukji routs the Tang garrison of Sabi, 5,300 killed.', ko: '석성 전투. 죽지가 사비의 당군을 깨뜨려 5,300을 벤다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 11' },
	{ when: w(671, 7, 26), t: 'The letters', tk: '설인귀의 글과 답서', who: ['xuerengui', 'munmu'], en: 'Xue Rengui’s letter, and Munmu’s long reply: the war is open.', ko: '설인귀의 글과 문무왕의 긴 답서. 전쟁이 드러난다.', kind: 'treaty', side: 'silla', src: 'Samguk Sagi, Munmu 11' },
	{ when: w(671, 10, 6), t: 'Seventy grain ships', tk: '조운선 70척', en: 'Silla’s ships sink seventy Tang grain transports.', ko: '신라 수군이 당의 조운선 70척을 깨뜨린다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 11' },
	{ when: w(671, 12), t: 'Soburi province', tk: '소부리주', who: ['munmu'], en: 'Silla takes Sabi and makes old Baekje its own Soburi province.', ko: '신라가 사비를 차지하고 소부리주를 둔다.', kind: 'fall', side: 'silla', key: true, src: 'Samguk Sagi, Munmu 11' },
	{ when: w(672, 8), t: 'Seokmun', tk: '석문 전투', who: ['wonsul', 'yushin'], en: 'Seokmun: Tang and Malgal crush Silla’s army; Kim Yushin’s son Wonsul flees the field.', ko: '석문 전투. 당과 말갈이 신라군을 깨뜨리고 김유신의 아들 원술이 달아난다.', kind: 'battle', side: 'china', key: true, src: 'Samguk Sagi, Munmu 12; Kim Yushin’s life' },
	{ when: w(673, 5), t: 'Horo river', tk: '호로하 전투', en: 'At Horo on the Imjin, Tang beats Goguryeo’s last loyalists.', ko: '호로하에서 당이 고구려 부흥군을 깨뜨린다.', kind: 'battle', side: 'china', src: 'Zizhi tongjian; Samguk Sagi, Munmu 13' },
	{ when: w(673, 7, 1), t: 'Kim Yushin dies', tk: '김유신 사망', who: ['yushin'], img: '/album_yushin_oath.png', en: 'Kim Yushin dies.', ko: '김유신이 죽는다.', kind: 'death', side: 'silla', key: true, src: 'Samguk Sagi, Munmu 13; Kim Yushin’s life' },
	{ when: w(673, 9), t: 'Nine victories', tk: '아홉 번의 승리', en: 'Silla wins nine fights against Tang and the Malgal in the north.', ko: '신라가 북쪽에서 당·말갈과 아홉 번 싸워 이긴다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 13' },
	{ when: w(674, 1), t: 'Munmu stripped', tk: '문무왕 관작 박탈', who: ['munmu', 'inmun', 'gaozong'], en: 'Gaozong strips Munmu of his titles and names Kim Inmun king; Liu Rengui marches.', ko: '고종이 문무왕의 관작을 빼앗고 김인문을 왕으로 세우며 유인궤가 출병한다.', kind: 'court', side: 'china', src: 'Samguk Sagi, Munmu 14; Zizhi tongjian' },
	{ when: w(675, 2), t: 'Chiljung broken', tk: '칠중성 함락', who: ['munmu'], en: 'Liu Rengui breaks Chiljung; Munmu sends an apology and Tang half-withdraws.', ko: '유인궤가 칠중성을 깨뜨리고 문무왕이 사죄 사신을 보낸다.', kind: 'battle', side: 'china', src: 'Samguk Sagi, Munmu 15; Zizhi tongjian' },
	{ when: w(675, 9), t: 'Cheonseong', tk: '천성 전투', who: ['xuerengui'], en: 'Xue Rengui’s fleet is beaten at Cheonseong: 1,400 killed, forty ships taken.', ko: '설인귀의 수군이 천성에서 패한다. 1,400을 베고 배 40척을 얻는다.', kind: 'battle', side: 'silla', src: 'Samguk Sagi, Munmu 15' },
	{ when: w(675, 9, 29), t: 'Maeso', tk: '매소성 전투', who: ['munmu'], en: 'Maeso: Li Jinxing’s host routed; Silla takes 30,380 horses.', ko: '매소성 전투. 이근행의 대군이 무너지고 말 30,380필을 얻는다.', kind: 'battle', side: 'silla', key: true, src: 'Samguk Sagi, Munmu 15' },
	{ when: w(676, 2), t: 'Andong withdrawn', tk: '안동도호부 철수', en: 'Tang moves the Andong Protectorate back to Liaodong.', ko: '당이 안동도호부를 요동으로 물린다.', kind: 'court', side: 'china', src: 'Old Book of Tang' },
	{ when: w(676, 11), t: 'Gibeolpo', tk: '기벌포 전투', who: ['munmu'], en: 'Gibeolpo: Sideuk’s fleet loses the first fight and wins the next twenty-two. The war ends.', ko: '기벌포 전투. 시득의 수군이 첫 싸움에 지고 이후 스물두 번을 이긴다. 전쟁이 끝난다.', kind: 'battle', side: 'silla', key: true, src: 'Samguk Sagi, Munmu 16' }
];

/** The latest moment at or before `when` (for the readout under the year). */
export function momentAt(when: number): Moment | null {
	let hit: Moment | null = null;
	for (const m of STORY_MOMENTS) if (m.when <= when + 1e-6) hit = m;
	return hit;
}
