/**
 * The realms side by side as a game would measure them (Heewon, 2026-12-10): a temper, how each is
 * governed, strengths and weaknesses, a score on the usual measures of a kingdom, and what it would
 * be like to play. Shown as the table in the map's stats dialog (`MapStats.svelte`).
 *
 * What is real, and what is ours:
 *   - RECORD behind the lines: the Harmony Council where one dissent stops a decision (New Book of
 *     Tang), Silla's bone-rank system, Baekje's eight great clans (Book of Sui) and the builders,
 *     books and Buddhism it sent to Yamato (Nihon shoki), Yeon Gesomun's coup of 642 (Samguk Sagi),
 *     the iron of Byeonhan and Gaya traded across the sea (Records of the Three Kingdoms), the
 *     failed siege of Ansi in 645 and the Yamato fleet lost at the White River in 663.
 *   - INVENTION: every score (the chronicle's reading of the age of the wars, about 550–668, not a
 *     count) and every line of play. Nothing under `play` is built; they are ideas for a game.
 *
 * The temper, strengths and weaknesses follow each nation's wiki profile (`character` in
 * `people.ts`) and the houses note (`docs/brain/world/nation-houses.md`); the scores and the play
 * follow `docs/brain/world/a-simulation-someday-a-game.md`.
 */
import type { PolityId } from '$lib/borders';

export type Text = { en: string; ko: string };
export type Score = 1 | 2 | 3 | 4 | 5;

/** The measures a kingdom is usually judged by, in the order the table shows them. */
export const SCORE_KEYS = ['military', 'economy', 'government', 'stability', 'diplomacy', 'technology', 'culture', 'mobility'] as const;
export type ScoreKey = (typeof SCORE_KEYS)[number];

export const SCORES: Record<ScoreKey, { icon: string; en: string; ko: string; note: Text }> = {
	military: { icon: 'swords', en: 'Military', ko: '군사', note: { en: 'Armies, castles and the will to fight.', ko: '군대와 성, 싸우려는 의지.' } },
	economy: { icon: 'payments', en: 'Economy', ko: '경제', note: { en: 'Wealth, trade, ports and workshops.', ko: '재물, 무역, 항구, 공방.' } },
	government: { icon: 'account_balance', en: 'Government', ko: '통치', note: { en: 'How centralised its rule is: one hand on the wheel, or many.', ko: '얼마나 중앙집권적인가. 한 손이 키를 쥐는가, 여럿인가.' } },
	stability: { icon: 'balance', en: 'Stability', ko: '안정', note: { en: 'How safe a seat is from coup, purge and revolt.', ko: '쿠데타, 숙청, 반란으로부터 자리가 얼마나 안전한가.' } },
	diplomacy: { icon: 'handshake', en: 'Diplomacy', ko: '외교', note: { en: 'Alliances, envoys, marriages and favours abroad.', ko: '동맹, 사신, 혼인, 바깥에서의 호의.' } },
	technology: { icon: 'build', en: 'Technology', ko: '기술', note: { en: 'Iron, building, ships and new weapons.', ko: '철, 건축, 배, 새 무기.' } },
	culture: { icon: 'temple_buddhist', en: 'Culture & faith', ko: '문화·신앙', note: { en: 'Learning, temples, rites and what it gives its neighbours.', ko: '학문, 사찰, 의례, 이웃에게 주는 것.' } },
	mobility: { icon: 'trending_up', en: 'Social mobility', ko: '신분 이동', note: { en: 'How far merit, not birth, decides who rises.', ko: '출신이 아닌 능력이 얼마나 출세를 정하는가.' } }
};

export interface RealmProfile {
	/** The temper in one line. */
	heart: Text;
	/** How it is governed, in one line. */
	seat: Text;
	strengths: Text[];
	weaknesses: Text[];
	score: Record<ScoreKey, Score>;
	/** What it could be like to play: hypothetical, none of it built. */
	play: Text[];
}

/** The realms the stats dialog shows (`STAT_REALMS`); a realm with no profile is left out of the table. */
export const REALM_PROFILES: Partial<Record<PolityId, RealmProfile>> = {
	goguryeo: {
		heart: {
			en: 'Warriors. Proud, hard and true to the oath: it answers an insult with a wall.',
			ko: '전사의 나라. 자존심 세고 억세며 맹세에 충실하다. 모욕에는 성벽으로 답한다.'
		},
		seat: {
			en: 'Five commanderies bound by the High Summit; after 642 a Grand Commander speaks over the king.',
			ko: '다섯 부를 제가회의가 묶는다. 642년 뒤에는 막리지가 왕 위에서 말한다.'
		},
		strengths: [
			{ en: 'The strongest army and cavalry in the East: it turns back Sui and Tang.', ko: '동방에서 가장 강한 군대와 기병. 수와 당을 막아냈다.' },
			{ en: 'Merit decides: strength and skill raise a man, so the best fighters rise.', ko: '능력이 정한다. 힘과 솜씨가 사람을 올려, 가장 뛰어난 전사가 오른다.' }
		],
		weaknesses: [
			{ en: 'Force can take any seat: coups, purges, a fortress lord deaf to the capital.', ko: '힘이면 어떤 자리든 뺏을 수 있다. 쿠데타, 숙청, 도읍의 말을 듣지 않는 성주.' },
			{ en: 'Cold marches and thinner farmland: it takes what it needs, so the wars never end.', ko: '추운 변경과 박한 농토. 필요한 것은 빼앗아 얻으니 전쟁이 끝나지 않는다.' }
		],
		score: { military: 5, economy: 3, government: 3, stability: 2, diplomacy: 2, technology: 4, culture: 3, mobility: 5 },
		play: [
			{
				en: 'As a commandery officer you may murder anyone above you, the king included, to take his seat. It works only if the garrison, the roads and the witnesses are yours; a failure costs your whole house.',
				ko: '성(부)의 장수라면 위의 누구든, 왕까지도 죽이고 그 자리를 차지할 수 있다. 수비대와 길과 목격자가 내 편일 때만 통하고, 실패하면 온 가문이 값을 치른다.'
			},
			{
				en: 'As king you may murder and replace any commander, but each replacement shakes the men who followed him.',
				ko: '왕이라면 어느 장수든 죽이고 갈아치울 수 있다. 그러나 갈아치울 때마다 그를 따르던 군사들이 흔들린다.'
			},
			{ en: 'Win a battle and climb a rank; no bone rank bars the road. Anyone stronger can do the same to you.', ko: '싸움에 이기면 한 계단 오른다. 신분이 길을 막지 않는다. 나보다 강한 자도 똑같이 나를 오를 수 있다.' },
			{ en: 'Far fortresses answer to their lord, not the capital: orders may be ignored, and sometimes that saves the realm (Ansi).', ko: '먼 성은 도읍이 아니라 성주에게 답한다. 명령이 무시될 수 있고, 그것이 나라를 구하기도 한다(안시성).' }
		]
	},
	baekje: {
		heart: {
			en: 'Merchants and teachers. Clever, travelled and practical: it will sell you the tide and leave on it.',
			ko: '상인과 스승의 나라. 영리하고 멀리 다니며 실리를 따진다. 밀물을 팔고 그 물결에 떠난다.'
		},
		seat: {
			en: 'A Ministers’ Assembly of the eight great clans that moves on a majority; Buyeo kings above the clans’ quarrels.',
			ko: '여덟 대성이 다수결로 움직이는 정사암회의. 부여 왕가가 가문들의 다툼 위에 앉는다.'
		},
		strengths: [
			{ en: 'The best at alliances and money: royal guilds, envoys, and monks and builders sent to Yamato and Silla.', ko: '동맹과 돈에서 으뜸. 궁중공방, 사신, 야마토와 신라로 보내는 승려와 장인.' },
			{ en: 'Builders, tile and gilt bronze; it survives losing its capital and lives on across the sea.', ko: '장인, 기와, 금동. 도읍을 잃어도 살아남아 바다 건너에서 이어진다.' }
		],
		weaknesses: [
			{ en: 'A thin centre: loyalty belongs to the clan, not the crown.', ko: '얇은 중심. 충성은 왕이 아니라 가문에 있다.' },
			{ en: 'A king who purges the chairs finds he has emptied the court.', ko: '자리를 숙청하는 왕은 조정을 비워 버린다.' }
		],
		score: { military: 3, economy: 5, government: 2, stability: 2, diplomacy: 5, technology: 5, culture: 4, mobility: 2 },
		play: [
			{
				en: 'The strongest hand at alliances and money. Royal guilds, missionary trips, envoys and marriages earn goodwill, silver and eyes abroad.',
				ko: '동맹과 돈에서 가장 센 손. 궁중공방, 선교 여행, 사신, 혼인으로 호의와 은과 바깥의 눈을 얻는다.'
			},
			{
				en: 'Every move must be bought among the great clans by a majority. Buy them with favours and you rule; purge them and you are rich in land and poor in ministers.',
				ko: '모든 일은 대성들 사이에서 다수를 사야 한다. 호의로 사면 다스리고, 숙청하면 땅은 얻되 신하를 잃는다.'
			},
			{ en: 'Send monks, builders and scholars to Yamato and Silla: each trip raises your name, may seed an ally, and is a lifeline if the capital falls.', ko: '야마토와 신라로 승려, 장인, 학자를 보낸다. 한 번 갈 때마다 이름이 오르고 동맹의 씨가 되며, 도읍이 무너지면 생명줄이 된다.' },
			{ en: 'Losing the capital is not the end: your court can live on across the sea.', ko: '도읍을 잃어도 끝이 아니다. 조정은 바다 건너에서 이어질 수 있다.' }
		]
	},
	silla: {
		heart: {
			en: 'Scholars and friends. Loyal to the bond and fond of beauty; the hwarang keep friendship like a rank.',
			ko: '학자와 벗의 나라. 정에 충실하고 아름다움을 아낀다. 화랑은 우정을 계급처럼 지킨다.'
		},
		seat: {
			en: 'A Harmony Council where one dissent stops any decision; the bone-rank system fixes who may hold which office.',
			ko: '한 사람의 반대로도 멈추는 화백회의. 골품제가 누가 어느 관직을 맡을지 정한다.'
		},
		strengths: [
			{ en: 'The most centralised and stable rule of the three: it keeps its order for centuries.', ko: '셋 가운데 가장 중앙집권적이고 안정된 통치. 수백 년 질서를 지킨다.' },
			{ en: 'Learns from the West and allies where it cannot win alone; the hwarang bind the young to the throne.', ko: '서쪽에서 배우고 혼자 이길 수 없는 곳에서는 동맹한다. 화랑이 젊은이를 왕좌에 묶는다.' }
		],
		weaknesses: [
			{ en: 'Every great decision needs the whole council, so it is slow to act.', ko: '큰 결정마다 회의 전원이 필요해 움직임이 느리다.' },
			{ en: 'The lowest social mobility: birth, not skill, decides, and talent waits behind rank.', ko: '신분 이동이 가장 낮다. 능력이 아닌 출신이 정하고, 재능은 신분 뒤에서 기다린다.' }
		],
		score: { military: 4, economy: 3, government: 5, stability: 5, diplomacy: 4, technology: 4, culture: 4, mobility: 1 },
		play: [
			{
				en: 'The most centralised and stable realm, but every great decision needs the council to agree unanimously. You win by persuasion and favours, or by removing the one dissenter, with a gift or a scandal.',
				ko: '가장 중앙집권적이고 안정되었지만, 큰 결정마다 회의의 만장일치가 필요하다. 설득과 호의로 이기거나, 하나뿐인 반대자를 선물이나 추문으로 치워서 이긴다.'
			},
			{
				en: 'Bone rank locks offices by birth: a gifted man of the sixth head rank can never be minister. Break the lock slowly, through a patron, the hwarang, a marriage or a war.',
				ko: '골품이 관직을 출신으로 잠근다. 재주 있는 6두품은 결코 대신이 될 수 없다. 후원자, 화랑, 혼인, 전쟁을 통해 천천히 연다.'
			},
			{ en: 'Hwarang bonds are a stat: friends are loyal past reason, and a friend’s death can break a commander.', ko: '화랑의 우정은 능력치다. 벗은 이치를 넘어 충성하고, 벗의 죽음은 장수를 무너뜨릴 수 있다.' },
			{ en: 'Coups are rare by design, so play is slow and political, closer to a long game of baduk than a brawl.', ko: '쿠데타가 드물게 짜여 있어 진행이 느리고 정치적이다. 난투보다 긴 바둑에 가깝다.' }
		]
	},
	gaya: {
		heart: {
			en: 'Smiths, shamans and sea-merchants. Open, mystical and free: the league that never made itself a throne.',
			ko: '대장장이, 무당, 바다 상인의 나라. 열려 있고 신비로우며 자유롭다. 왕좌를 만들지 않은 연맹.'
		},
		seat: { en: 'A league of courts with no crown over them; each answers for itself.', ko: '위에 왕관이 없는 여러 나라의 연맹. 저마다 스스로 답한다.' },
		strengths: [
			{ en: 'Iron: the iron of Byeonhan and Gaya was traded across the sea.', ko: '철. 변한과 가야의 철은 바다 건너까지 팔렸다.' },
			{ en: 'Welcome: smiths, shamans and merchants share one table, with ships to Yamato and the islands.', ko: '환대. 대장장이와 무당과 상인이 한 상에 앉고, 야마토와 섬으로 가는 배가 있다.' }
		],
		weaknesses: [
			{ en: 'A league cannot raise one army: six courts, six answers.', ko: '연맹은 하나의 군대를 일으킬 수 없다. 여섯 나라에 여섯 대답.' },
			{ en: 'Silla needs only take them one at a time.', ko: '신라는 하나씩 차례로 취하면 그만이다.' }
		],
		score: { military: 2, economy: 4, government: 1, stability: 3, diplomacy: 3, technology: 4, culture: 3, mobility: 4 },
		play: [
			{ en: 'You are not one ruler but a table of courts: each can sell iron to anyone, join an alliance or defect, and nobody can order the others.', ko: '한 명의 군주가 아니라 여러 나라가 둘러앉은 상이다. 각 나라는 철을 아무에게나 팔고, 동맹에 들고, 변절할 수 있으며, 누구도 남을 명령할 수 없다.' },
			{ en: 'Win by trade and song, not war: keep every neighbour needing your iron, and hold out as long as the league holds together.', ko: '전쟁이 아니라 교역과 노래로 이긴다. 모든 이웃이 내 철을 필요로 하게 하고, 연맹이 버티는 한 버틴다.' },
			{ en: 'Each court that defects to Silla makes the next one easier to take.', ko: '신라로 넘어가는 나라가 하나 늘 때마다 다음 나라는 더 쉽게 넘어간다.' }
		]
	},
	wa: {
		heart: {
			en: 'An island court watching the mainland: close enough to copy, far enough to choose.',
			ko: '바다 건너 본토를 바라보는 섬의 조정. 베끼기엔 가깝고 고르기엔 멀다.'
		},
		seat: { en: 'A sovereign and the great clans of the court, who welcome teachers, builders and monks from Baekje.', ko: '대왕과 조정의 큰 씨족들. 백제의 스승, 장인, 승려를 맞는다.' },
		strengths: [
			{ en: 'Distance: the sea keeps it safe and lets it choose which mainland fashion to take.', ko: '거리. 바다가 지켜 주고 어떤 본토의 것을 들일지 고르게 한다.' },
			{ en: 'A willing student: Baekje’s builders, books and Buddhism arrive and take root.', ko: '배우려는 학생. 백제의 장인, 책, 불교가 들어와 뿌리를 내린다.' }
		],
		weaknesses: [
			{ en: 'Far from the wars it arrives late: its fleet is crushed at the White River in 663.', ko: '전쟁터에서 멀어 늦게 닿는다. 663년 백강에서 함대가 부서진다.' },
			{ en: 'It leans on the mainland’s ideas and its allies.', ko: '본토의 생각과 동맹에 기댄다.' }
		],
		score: { military: 3, economy: 2, government: 3, stability: 3, diplomacy: 3, technology: 2, culture: 3, mobility: 2 },
		play: [
			{ en: 'You borrow rather than invent: take teachers from Baekje, send armies when your ally asks. Each loan makes you stronger at home and weaker abroad.', ko: '만들기보다 빌린다. 백제에서 스승을 받고, 동맹이 청하면 군대를 보낸다. 빌릴 때마다 안에서는 강해지고 밖에서는 약해진다.' },
			{ en: 'The sea is your wall: a fleet lost at the White River does not cost you the island.', ko: '바다가 성벽이다. 백강에서 함대를 잃어도 섬은 잃지 않는다.' }
		]
	},
	china: {
		heart: {
			en: 'An empire that takes itself for the classroom of every smaller calendar.',
			ko: '작은 나라들의 모든 달력을 가르치는 교실을 자처하는 제국.'
		},
		seat: { en: 'An emperor over a vast bureaucracy; investiture, hostages and protectorates turn allies into dependants.', ko: '방대한 관료제 위의 황제. 책봉, 인질, 보호령으로 동맹을 의존국으로 만든다.' },
		strengths: [
			{ en: 'Size: the largest city, army and treasury on earth.', ko: '크기. 세상에서 가장 큰 도시, 군대, 곳간.' },
			{ en: 'Reach: an armada by sea, an army by land, and the steppe’s riders on its side.', ko: '손길. 바다로 함대, 땅으로 군대, 초원의 기병까지 한편에 둔다.' }
		],
		weaknesses: [
			{ en: 'Goguryeo is the one campaign it cannot finish (Ansi, 645).', ko: '고구려는 끝내지 못한 단 하나의 전쟁이다(안시성, 645).' },
			{ en: 'The supply line is the enemy, and an ally once used will not stay a dependant (Silla pushes it out, 676).', ko: '보급선이 적이다. 한번 쓴 동맹은 의존국으로 남지 않는다(신라가 676년 몰아낸다).' }
		],
		score: { military: 5, economy: 5, government: 5, stability: 4, diplomacy: 4, technology: 5, culture: 5, mobility: 3 },
		play: [
			{ en: 'Invest and tame: crown kings, take hostages, set up protectorates. Each turns a friend into a debtor, but an army eats grain and the grain is far behind it.', ko: '책봉하고 길들인다. 왕을 세우고, 인질을 잡고, 보호령을 둔다. 그때마다 벗이 빚진 자가 되지만, 군대는 곡식을 먹고 곡식은 멀리 뒤에 있다.' },
			{ en: 'A long reach but one big mistake away from a ruined campaign: the game is logistics.', ko: '손은 길지만 큰 실수 하나면 원정이 무너진다. 이 판은 보급의 싸움이다.' }
		]
	}
};
