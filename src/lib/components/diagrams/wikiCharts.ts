/**
 * Wiki encyclopedia → org-chart mapping.
 * Nation entries and cosmology get political / pantheon diagrams;
 * matching institution concepts reuse the same charts.
 */

export type WikiChartSpec = {
	diagram: string;
	step?: string;
	realm?: string;
	title: string;
	caption?: string;
	ko?: string;
};

const WIKI_CHARTS: Record<string, WikiChartSpec[]> = {
	'seven-parts': [
		{
			diagram: 'seven-parts',
			step: 'full',
			title: 'The seven of a person · 사람의 일곱',
			caption:
				'Seven native words, one inside the next, round the heart: seed, soul, breath, body, flow, dream, friend. Press a ring for its longer story. The soul is the one that cannot be divided.',
			ko: '가슴을 한가운데 두고 우리말 일곱 마디가 하나씩 감싼다. 씨, 얼, 숨, 몸, 결, 꿈, 벗. 테를 누르면 더 긴 이야기가 나온다. 둘로 쪼갤 수 없는 것은 얼이다.'
		}
	],
	rankcolours: [
		{ diagram: 'court-layout', step: 'silla', title: 'Silla · 신라 조원전', caption: 'Colour follows bone: only True Bone reaches purple, and yellow is a tier no other court has. Nobody is recorded beside the throne. The king’s red and the Council’s white overcoat are ours.', ko: '빛깔은 뼈를 따른다. 자색은 진골만, 황색은 신라에만 있다. 옥좌 곁에 앉은 이는 기록에 없다.' },
		{ diagram: 'court-government', step: 'silla', title: 'Silla: the Council checks the king · 화백', caption: 'The Harmony Council meets away from the king, under the High Councillor, and one dissent stops a matter. The Chancellery of 651 is the throne’s answer.', ko: '화백은 왕과 떨어져 상대등 아래 모이고, 한 사람이 달리하면 그친다. 651년의 집사부는 왕의 대답이다.' },
		{ diagram: 'court-layout', step: 'baekje', title: 'Baekje · 백제 남당', caption: 'Read Baekje by the belt and the flower: purple robes with a silver flower to rank six, then scarlet robes told apart by belts of purple, black, red, blue and yellow, then blue robes with white belts.', ko: '백제는 띠와 꽃으로 읽는다. 6품까지 자색에 은꽃, 그 아래 비색은 띠 빛깔로, 맨 아래는 청색에 흰 띠.' },
		{ diagram: 'court-government', step: 'baekje', title: 'Baekje: the king and six ministers · 육좌평', caption: 'Six jwapyeong, each with a charge, over the inner and outer offices and five provinces.', ko: '여섯 좌평이 저마다 일을 맡고, 그 아래 내관·외관과 오방.' },
		{ diagram: 'court-layout', step: 'goguryeo', title: 'Goguryeo · 고구려', caption: 'Goguryeo has no robe colours at all. The cap is the code: white gauze for the king, blue for the great ministers, crimson with two feathers, the purple soggol, the peaked jeolpung.', ko: '고구려에는 옷 빛깔의 등급이 없다. 관이 곧 등급이다: 왕의 백라관, 대신의 청라관, 깃 둘 꽂은 강라관, 자라 소골, 절풍.' },
		{ diagram: 'court-government', step: 'goguryeo', title: 'Goguryeo: the strongest lord rules · 대대로', caption: 'The first minister holds the state for three years, or for as long as he can win the fight for it, while the king shuts his palace.', ko: '대대로는 삼 년, 또는 싸워 이기는 동안 나라를 쥔다. 그동안 왕은 궁문을 닫는다.' },
		{ diagram: 'court-layout', step: 'tang', title: 'Tang · 당 태극전', caption: 'The emperor is up in the hall with guards and fans at his sides, and no one sits by him. Everyone else stands in the courtyard: civil east, military west, the eastern envoys at the east edge.', ko: '황제는 전 위에, 곁에는 호위와 부채뿐. 나머지는 뜰에 선다. 문관은 동, 무관은 서, 동방 사신은 동쪽 끝.' },
		{ diagram: 'court-government', step: 'tang', title: 'Tang: the emperor alone · 삼성육부', caption: 'Three departments draft, review and carry out his edicts through six ministries. Nothing checks him the way Silla’s Council checks its king.', ko: '삼성이 조서를 짓고 살피고 행하며, 육부가 받든다. 신라의 화백 같은 견제는 없다.' },
		{ diagram: 'court-layout', step: 'yamato', title: 'Yamato · 왜 오하리다궁', caption: 'The sovereign is behind the great gate and is never seen. The ministers sit in halls east and west; envoys stand in the yard, and their letter is laid on a table before the gate.', ko: '대왕은 대문 뒤에 있어 보이지 않는다. 대부는 동서의 청에 앉고, 사신은 뜰에 서며, 국서는 문 앞 상에 올린다.' },
		{ diagram: 'court-government', step: 'yamato', title: 'Yamato: the great house · 대신', caption: 'The Great Minister of the Soga wears the purple cap, gives the ranks and holds none, and hears the envoys himself.', ko: '소가의 대신은 자관을 쓰고, 관위를 주되 받지 않으며, 사신의 말을 몸소 듣는다.' }
	],
	'nation-silla': [
		{
			diagram: 'silla-government',
			title: 'The queen and the four rooms',
			caption:
				'The Council crowns her and keeps the vote. Revenue, War, the Monastic Office, and the Hwarang each answer to the throne. None of them answers to the others. The Premier’s chain is 651.',
			ko: '화백이 왕을 세우고 표를 쥔다. 품주, 병부, 승관, 화랑은 각기 왕실의 방이고, 서로 아래가 아니다. 중시의 사슬은 651년이다.'
		},
		{
			diagram: 'harmony-council',
			step: 'unanimous',
			title: 'The Harmony Council · 화백회의',
			caption:
				'Six Councillors around one motion. Only unanimity opens the gate — the political physics of Surabol.',
			ko: '소매 여섯이 한 안건을 둘러싼다. 만장일치만이 문을 연다 — 서라벌의 정치 물리.'
		},
		{
			diagram: 'bone-rank',
			step: 'ranks',
			title: 'Bone Rank · 골품제',
			caption: 'Six ranks of bone under one unreachable throne. The robe is the census.',
			ko: '닿을 수 없는 왕좌 아래 여섯 뼈의 등급. 관복이 호적이다.'
		},
		{
			diagram: 'silla-royal',
			step: 'house',
			title: 'The royal house · 신라 왕실',
			caption:
				'From King Buphung down to Munmu’s children, Gaya Kim on the right. Crowns and regnal numbers on kings and queen regnants only.',
				ko: '법흥왕에서 문무의 아이들까지, 오른쪽이 금관가야 김씨. 왕관과 대수는 왕과 여왕만.'
		}
	],
	'clan-gyeongju-kim': [
		{
			diagram: 'silla-royal',
			step: 'house',
			title: 'The royal house · 신라 왕실',
			caption:
				'From King Buphung down to Munmu’s children, Gaya Kim on the right. Crowns and regnal numbers on kings and queen regnants only.',
			ko: '법흥왕에서 문무의 아이들까지, 오른쪽이 금관가야 김씨. 왕관과 대수는 왕과 여왕만.'
		}
	],
	'nation-baekje': [
		{
			diagram: 'ministers-assembly',
			step: 'court',
			title: 'Ministers’ Assembly · 정사암회의',
			caption:
				'Commons chamber: King at the helm, Premier on the aisle; eight 좌평 four-and-four beside the aisle, eight 달솔 four-and-four on the outer benches.',
			ko: '왕이 의장석, 상좌평이 통로. 좌평 여덟이 통로 쪽 넷씩, 달솔 여덟이 벽쪽 넷씩.'
		}
	],
	'nation-goguryeo': [
		{
			diagram: 'goguryeo-house',
			step: 'hunt',
			title: 'The royal house · 고구려 왕실',
			caption:
				'Suchun and his brothers. The spring takes Ilu and Sobal. The corridor takes Dalga. The cup takes Dolgo. The hunt takes the king. Ulbul comes back as Micheon.',
			ko: '서천과 아우들. 온탕이 일우와 소발을 가져가고, 복도가 달가를, 잔이 돌고를, 사냥이 임금을. 을불이 미천으로 돌아온다.'
		},
		{
			diagram: 'five-tribes',
			step: 'league',
			title: 'The Five Tribes · 오부족',
			caption:
				'Jolbon’s five animal roofs — the crow and the four ka: horse, cow, pig, dog — become Goguryeo’s five commanderies. Crow is East: the Yeon hall, later Gesomun’s 대가.',
			ko: '졸본의 다섯 짐승 지붕 — 까마귀와 마가·우가·저가·구가 — 이 오부가 된다. 까마귀는 동부 — 연씨 지붕, 나중엔 개소문의 대가.'
		},
		{
			diagram: 'high-summit',
			step: 'council',
			title: 'The High Summit · 제가회의',
			caption:
				'Five Commanderies argue as Commanders; the Grand Commander is first sword; the king keeps the final vote.',
			ko: '오부가 대가로 다툰다. 막리지가 첫 칼이고, 임금이 최종 투표를 쥔다.'
		}
	],
	'nation-jolbon': [
		{
			diagram: 'five-tribes',
			step: 'league',
			title: 'The Five Tribes · 오부족',
			caption:
				'Five fires on packed earth. No single crown until they vote one. Crow largest; the pine next door is Song Yang’s, not Tabal’s.',
			ko: '흙마당에 불 다섯. 투표 전까지는 왕관이 없다. 까마귀가 가장 크고, 옆 소나무는 송양의 것이다.'
		}
	],
	'nation-tang': [
		{
			diagram: 'tang-departments',
			step: 'machine',
			title: 'Three Departments & Six Ministries · 三省六部',
			caption:
				'Emperor above the Three Departments: Zhongshu legislative, Menxia examination, Shangshu executive through six boards.',
			ko: '황제 아래 삼성. 중서가 기안하고 문하가 심사하며 상서가 육부로 집행한다.'
		},
		{
			diagram: 'four-dragons',
			title: 'Four Dragons · 사룡',
			caption:
				'Taizong’s dragons: White Qibi Heli, Red Ashina She’er, Blue Li Shiji (also a Beast), Black Zhangsun Wuji.',
			ko: '태종의 사룡 — 백룡 계필하력, 적룡 아사나사이, 청룡 이세적(사신 겸임), 흑룡 장손무기.'
		},
		{
			diagram: 'four-beasts',
			title: 'Four Beasts · 사신',
			caption:
				'Gaozong’s beasts: White Tiger Pang Xiaotai (fallen 662; Xue Rengui succeeds), Red Fowl Su Dingfang, Blue Dragon Li Shiji (also a Dragon), Black Tortoise Liu Rengui.',
			ko: '고종의 사신 — 백호 방효태(662 전사, 설인귀 승계), 주작 소정방, 청룡 이세적(사룡 겸임), 현무 유인궤.'
		}
	],
	'nation-joseon': [
		{
			diagram: 'joseon-mandate',
			title: 'Old Joseon · 고조선',
			caption: 'Heaven’s mandate made into a capital: Hannim → Hwanung → Dangun → Asadal.',
			ko: '하늘의 명을 수도로 만든 계보. 한님 → 환웅 → 단군 → 아사달.'
		}
	],
	'nation-gaya': [
		{
			diagram: 'gaya-league',
			title: 'Gaya Confederacy · 가야',
			caption:
				'Not one crown — a league of iron harbours. Six courts for the chronicle’s mnemonic; the ground is denser.',
			ko: '왕관 하나가 아니다 — 철과 항구의 연맹. 여섯은 기억법이고, 땅은 더 빽빽하다.'
		}
	],
	'nation-tamla': [
		{
			diagram: 'tamla-princes',
			title: 'Three Princes · 삼성혈',
			caption:
				'Three divine princes rise from Samsunghyul and divide the orange island — myths that name the Three Realms.',
			ko: '삼성혈에서 세 신인이 나와 탐라를 나눈다 — 삼계를 이름 붙이는 섬의 신화.'
		},
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'tamla',
			title: 'Tamla Class III · 탐라 제신',
			caption:
				'Island particulars under Little Star’s living world: Sulmun piled Halla; Jachungbi, Gamunjang, and Sanbangduk keep the shrine road.',
			ko: '소별왕의 이승 아래 탐라의 개별 신격. 설문이 한라를 쌓고, 자청비·가믄장·산방덕이 당길을 지킨다.'
		}
	],
	underworld: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'underworld',
			title: 'Underworld Court · 저승',
			caption:
				'Big Star keeps the orderly dark. Within: Yumla judges; Kangrim and Haewonmek fetch; Bari walks the shaman road.',
			ko: '대별왕이 질서 있는 어둠을 지킨다. 안에서 염라가 판결하고, 강림과 해원맥이 데려오며, 바리가 무조의 길을 걷는다.'
		}
	],
	heaven: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'heaven',
			title: 'Sky · 하늘나라',
			caption:
				'Hannim’s court above 삼계 — Creator, not a peer realm. Mandate descends Hwanung → Dangun.',
			ko: '삼계 위 한님의 조정 — 창조주이지 네 번째 계가 아니다. 명이 환웅에서 단군으로 내려간다.'
		}
	],
	living_world: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'living',
			title: 'Living World · 이승',
			caption:
				'Little Star’s warm side: Ibiga (sky), Haemosu (sun), Samsin (life). Yuhwa keeps the moon after death.',
			ko: '소별왕의 따뜻한 쪽. 이비가(하늘), 해모수(태양), 삼신(생명). 유화는 죽은 뒤 달이 된다.'
		}
	],
	western_flower_field: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'flower',
			title: 'Western Flower Field · 서천꽃밭',
			caption:
				'Hallakgungi’s rows after Sara retired — resurrection and extinction in the same western field.',
			ko: '사라가 은퇴한 뒤 할락궁이의 이랑. 서천꽃밭에 환생꽃과 멸망꽃이 같이 핀다.'
		}
	],
	four_divisions: [
		{
			diagram: 'pantheon',
			step: 'courts',
			title: 'The Three Realms · 삼계',
			caption:
				'Hannim above, with no card of his own. Under him his office, the Sky, and the Three Realms: the Garden (Hallakgungi), the Life Realm (Little Star), the Death Realm (Big Star). Each god carries a grade from 1급 down to 9급.',
			ko: '한님은 맨 위에 있고 신분증이 없다. 그 아래 그의 관청 하늘과 삼계, 서천(할락궁이)·이승(소별왕)·저승(대별왕). 모든 신은 1급에서 9급까지 직급을 가진다.'
		}
	],
	tamlagods: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'tamla',
			title: 'Tamla Class III · 탐라 제신',
			caption:
				'Sulmun is Tamla Class III — island-maker under the living world, not a realm-head. Jachungbi, Gamunjang, and Sanbangduk share the shrine road.',
			ko: '설문은 탐라 3등급 — 이승 아래 섬을 만든 신이지 계의 주인이 아니다. 자청비·가믄장·산방덕이 같은 당길을 쓴다.'
		}
	],
	sulmun: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'tamla',
			title: 'Sulmun · Class III Tamla',
			caption:
				'Tamla’s island-maker among Class III particulars. Little Star keeps 이승; Sulmun piled the sea into Halla.',
			ko: '탐라 3등급의 섬 만든 이. 소별왕이 이승을 맡고, 설문이 바다를 한라로 쌓았다.'
		}
	],
	yuhwa: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'living',
			title: 'Yuhwa · Moon',
			caption:
				'Class III moon after death — seated under Little Star’s 이승 beside Haemosu’s sun. The reapers did not fetch her; the sun did.',
			ko: '죽은 뒤 3등급 달의 신 — 소별왕의 이승에서 해모수의 태양 곁. 차사가 아니라 태양이 데려갔다.'
		}
	],
	realms_pavilion: [
		{
			diagram: 'pantheon',
			step: 'courts',
			title: 'The Three Realms · 삼계',
			caption:
				'Yearly meeting-place: a small 정자 claimed by none of the three courts. Hannim above; Living, Dead, and Western Flower Field below.',
			ko: '연례 모임은 세 조정이 아무도 제 땅이라 하지 않는 작은 정자. 한님이 위에 있고, 이승·저승·서천꽃밭이 아래에 있다.'
		}
	],
	bari: [
		{
			diagram: 'pantheon',
			step: 'courts',
			realm: 'underworld',
			title: 'Underworld Court · 저승',
			caption:
				'Bari walks the shaman road under Daebyul — Class II Guide beside Yumla’s bench and Gusamsin’s dead side, not Kangrim’s fetch.',
			ko: '바리는 대별왕 아래 무조의 길을 걷는다 — 염라·구삼신과 같은 2등급 영역이지, 강림의 차사가 아니다.'
		}
	],

	harmonycouncil: [
		{
			diagram: 'harmony-council',
			step: 'split',
			title: 'Initial vote · 초투표 3:3',
			caption:
				'A session begins hung. Three sleeves up, three down — deliberation is the only way out.',
			ko: '초투표는 갈린다. 셋이 들고 셋이 내린다 — 숙고만이 출구다.'
		},
		{
			diagram: 'harmony-council',
			step: 'unanimous',
			title: 'The Harmony Council · 화백회의',
			caption:
				'Six Councillors around one motion. Initial vote, deliberation, final vote — only unanimity opens the gate.',
			ko: '소매 여섯이 한 안건을 둘러싼다. 초투표, 숙고, 최종 투표 — 만장일치만이 문을 연다.'
		},
		{
			diagram: 'harmony-council',
			step: 'veto',
			title: 'Harmony Veto · 화백 거부',
			caption: 'Five assent, one hand stays down. Unanimity fails; the name cannot pass.',
			ko: '다섯이 찬성하고 손 하나가 내린다. 만장일치가 깨지면 그 이름은 통과하지 못한다.'
		}
	],
	bonerank: [
		{
			diagram: 'bone-rank',
			step: 'ranks',
			title: 'Bone Rank · 골품제',
			caption: 'Six ranks of bone under one unreachable point. The robe is the census; the pyramid is the country.',
			ko: '닿을 수 없는 꼭짓점 하나 아래 여섯 뼈의 등급. 관복이 호적이고, 피라미드가 나라다.'
		}
	],
	royalsecretariat: [
		{
			diagram: 'royal-secretariat',
			title: 'The Royal Secretariat · 집사부',
			caption:
				'Never Enough — fourteen Silla ministries under one 중시. Tang’s 三省六部 copied and exceeded.',
			ko: '결코 충분하지 않다 — 중시 아래 열네 부. 당의 삼성육부를 본따 더했다.'
		}
	],
	eightclans: [
		{
			diagram: 'ministers-assembly',
			step: 'clans',
			title: 'Eight Great Clans · 대성팔족',
			caption:
				'The eight houses sit on the eight senior benches — King at the helm; four 좌평 each side of the aisle, eight 달솔 on the outer benches.',
			ko: '여덟 가문은 좌평 여덟 자리에 앉는다 — 왕이 의장석, 통로 쪽 넷씩, 달솔은 벽쪽 넷씩.'
		}
	],
	ministersassembly: [
		{
			diagram: 'ministers-assembly',
			step: 'court',
			title: 'Ministers’ Assembly · 정사암회의',
			caption:
				'King at the helm, Premier on the aisle; eight Senior Ministers (좌평) four on each side of the aisle, eight Junior Ministers (달솔) four on each outer bench.',
			ko: '왕이 의장석, 상좌평이 통로. 좌평 여덟이 통로 쪽 넷씩, 달솔 여덟이 벽쪽 넷씩.'
		}
	],
	highsummit: [
		{
			diagram: 'high-summit',
			step: 'council',
			title: 'The High Summit · 제가회의',
			caption: 'Commanders (대가) under a Grand Commander (막리지) — the king keeps the final vote.',
			ko: '대가가 막리지 아래 모인다. 임금이 최종 투표를 쥔다.'
		}
	],
	fivetribes: [
		{
			diagram: 'five-tribes',
			step: 'league',
			title: 'The Five Tribes · 오부족',
			caption:
				'Crow East, cow ka West, pig ka South, dog ka North, horse ka Central — the same five chairs the High Summit later names 부.',
			ko: '까마귀 동부, 우가 서부, 저가 남부, 구가 북부, 마가 중부 — 제가가 나중에 부라고 부르는 그 다섯 자리.'
		}
	],
	fivecommanders: [
		{
			diagram: 'high-summit',
			step: 'council',
			title: 'The Five Commanders · 고려오대가',
			caption: 'East, West, South, North — and the Grand Commander whose office blade sits above them.',
			ko: '동·서·남·북 대가와, 그 위의 막리지.'
		}
	],
	crowblades: [
		{
			diagram: 'high-summit',
			step: 'council',
			title: 'The Crow Blades · 오도',
			caption: 'Four cardinal crow blades and the Grand Commander Blade — a set of named swords, not one weapon.',
			ko: '사방 오도와 막리지검 — 한 자루가 아니라 세트다.'
		}
	],
	hwarang: [
		{
			diagram: 'hwarang',
			title: 'The Hwarang · 화랑',
			caption:
				'국선 (Marshal) at the apex, then 화랑. A hwarang is the one the king names. Disciples are whoever follows him — two, or forty. The schoolbook draws four under each; the yard never kept it. One class a year (Class n = entry year − 559); the number is kept for life.',
			ko: '국선 아래 화랑. 화랑은 임금이 이름 붙인 사람. 낭도는 따라가는 사람 — 둘일 수도, 마흔일 수도 있다. 그림에는 넷이라고 적혀 있다. 연무장은 그걸 지킨 적이 없다. 기는 해마다 하나(기수 = 입문 연도 − 559)이고 평생 간다.'
		}
	],
	restorationarmy: [
		{
			diagram: 'restoration-army',
			title: 'Baekje Restoration Army · 백제부흥군',
			caption: 'King at the apex and four founding generals beneath — the BRA’s five captains.',
			ko: '왕 아래 네 장군 — 부흥군 오장의 지휘 줄.'
		}
	],
	brafounders: [
		{
			diagram: 'restoration-army',
			title: 'BRA Founding Captains · 부흥군 오장',
			caption: 'Boksin, Dochim, Sangji, Sangya — and Pungjang’s crown.',
			ko: '복신·도침·상지·상여·풍왕 — 부흥군을 세운 다섯.'
		}
	],
	tangcourt: [
		{
			diagram: 'tang-departments',
			step: 'machine',
			title: 'Three Departments & Six Ministries · 三省六部',
			caption:
				'Emperor above the Three Departments: Zhongshu legislative, Menxia examination, Shangshu executive through six boards.',
			ko: '황제 아래 삼성. 중서가 기안하고 문하가 심사하며 상서가 육부로 집행한다.'
		}
	],
	fourdragons: [
		{
			diagram: 'four-dragons',
			title: 'Four Dragons · 사룡',
			caption:
				'White Qibi Heli and Red Ashina She’er, both Turks; Blue Li Shiji (also a Beast); Black Zhangsun Wuji, the empress’s brother.',
			ko: '백룡 계필하력과 적룡 아사나사이는 돌궐인. 청룡 이세적(사신 겸임). 흑룡 장손무기는 황후의 오라비.'
		}
	],
	fourbeasts: [
		{
			diagram: 'four-beasts',
			title: 'Four Beasts · 사신',
			caption:
				'White Tiger Pang Xiaotai fallen at Snake River; Xue Rengui takes the seat. Red Fowl Su Dingfang. Blue Dragon Li Shiji on both rosters. Black Tortoise Liu Rengui.',
			ko: '백호 방효태는 사수에서 죽고 설인귀가 잇는다. 주작 소정방. 청룡 이세적은 양쪽. 현무 유인궤.'
		}
	],
	tangexpedition: [
		{
			diagram: 'tang-departments',
			step: 'flow',
			title: 'Tang Eastern Expedition · 당 동정군',
			caption: 'Expeditionary command stack — legislative, examination, executive east.',
			ko: '동정군의 명령 줄 — 기안, 심사, 집행.'
		}
	],
	jinheung: [
		{
			diagram: 'silla-royal',
			step: 'house',
			title: 'The Sukhuljong house · 숙흘종',
			caption: 'Ipjong at the top, Gaya Kim on the right. Crowns on kings and queen regnants — not consorts.',
			ko: '꼭대기의 입종, 오른쪽 금관가야 김씨. 왕관은 왕과 여왕만 — 왕후는 아니다.'
		}
	],
	sobi: [
		{
			diagram: 'silla-royal',
			step: 'house',
			title: 'The Sukhuljong house · 숙흘종',
			caption: 'Queen Buyeo sits beside Sumek. No child on the tree — the gift was the girl, not a line.',
			ko: '부여씨가 심맥 곁에 앉는다. 아이 없이 — 선물은 혈통이 아니라 그 사람이었다.'
		}
	],
	yongsu: [
		{
			diagram: 'silla-royal',
			step: 'bihyung',
			title: 'Jinji’s line · 진지왕 혈통',
			caption: 'The deposed king’s son drops to True Bone. Yongsu marries a Sacred Bone princess. Bidam is Biryun’s late boy, a cousin, not a brother.',
			ko: '폐위된 왕의 아들은 진골로 내려앉는다. 용수는 성골 공주와 혼인하고, 비담은 비륜의 늦은 아들, 사촌이지 형제가 아니다.'
		}
	],
	jinji: [
		{
			diagram: 'silla-royal',
			step: 'bihyung',
			title: 'Jinji’s line · 진지왕 혈통',
			caption: 'Deposed in 579. Dies that autumn. One True Bone son: Yongsu, the ghost’s child. His brother’s late boy Bidam is born years later.',
			ko: '579년에 폐위되고 그해 가을에 죽는다. 진골 아들은 용수, 귀신의 자식. 아우의 늦은 아들 비담은 그 뒤에 태어난다.'
		}
	],
	bidam: [
		{
			diagram: 'silla-royal',
			step: 'bihyung',
			title: 'Biryun’s line · 비륜 혈통',
			caption: 'Biryun’s late son, True Bone by his Park mother. Jinji’s nephew. The Sacred side is the father everyone can name.',
			ko: '비륜의 늦은 아들. 박씨 어머니 쪽으로 진골. 진지왕의 조카. 성골 쪽은 누구나 이름 대는 아버지다.'
		}
	],
	mishil: [
		{
			diagram: 'silla-royal',
			step: 'house',
			title: 'Biryun’s hall · 비륜',
			caption: 'Park clan, True Bone. Married the unlisted brother. Their late son is Bidam.',
			ko: '박씨 진골. 회의록에 없던 아우와 혼인한다. 늦은 아들이 비담이다.'
		}
	]
};

/** Org charts to show on a wiki entry, if any. */
export function chartsForWikiEntry(id: string): WikiChartSpec[] {
	const key =
		id === 'seolmundae' ? 'sulmun' : id === 'nation-underworld' ? 'underworld' : id;
	return WIKI_CHARTS[key] ?? [];
}

/** True when the rich SVG diagram replaces the flat org-chart tree in detail view. */
export function hasDiagramChart(id: string): boolean {
	return chartsForWikiEntry(id).length > 0;
}
