import type { Text } from '../core/types';

/**
 * Who comes to the pavilion: every god the hall of dress has for the three courts, in the hall's own
 * kin groups. `id` is the hall's figure; `person` is the entry in `src/lib/people.ts`, which gives the
 * name and the English line (a test keeps them the same). People.ts has no Korean for most of these
 * lines, so the Korean here is ours, and drafts for the author.
 *
 * No three.js here: the rules and the tests read this file.
 */

export type CourtId = 'living' | 'dead' | 'flower';

export type God = {
	/** The hall of dress's figure (`makeActor(id)`). */
	id: string;
	/** The entry in `people.ts`: the name, the line and the motif in `leitmotifs.ts` all go by it. */
	person: string;
	court: CourtId;
	/** Kin stand together: one knot on their court's bank. */
	kin: string;
	name: Text;
	/** What the HUD says they are, under the name. */
	role: Text;
	/** Their `quote` in people.ts. */
	line: Text;
	/** A motif in `src/lib/leitmotifs.ts`, played the first time they are greeted. */
	motif?: string;
};

const g = (id: string, person: string, court: CourtId, kin: string, name: Text, role: Text, line: Text, motif?: string): God => ({ id, person, court, kin, name, role, line, motif });
const T = (en: string, ko: string): Text => ({ en, ko });

export const GODS: God[] = [
	// the Living: the Little Star with the sky and the sun beside him
	g('sobyul', 'sobyeol', 'living', 'throne', T('Sobyul', '소별왕'), T('King of the living world', '이승의 왕'), T('I wanted the warm side. I got the thieves too.', '따뜻한 쪽을 원했지. 도둑들까지 딸려 왔지만.'), 'sobyeol'),
	g('ibiga', 'ibiga', 'living', 'throne', T('Ibiga', '이비가'), T('God of the sky', '하늘의 신'), T('Desire is a kind of weather — it does not ask permission.', '욕망은 날씨 같은 것이다. 허락을 구하지 않는다.'), 'ibiga'),
	g('haemosu', 'haemosu', 'living', 'throne', T('Haemosu', '해모수'), T('Son of heaven, who drives the sun', '해를 모는 하늘의 아들'), T('I stop the chariot once. That once is enough.', '수레는 한 번 멈춘다. 그 한 번이면 족하다.'), 'haemosu'),
	// the grandmother of births and her three daughters, the mountain goddesses
	g('samsin', 'samsin', 'living', 'samsin', T('Samsin', '삼신녀'), T('Grandmother of births', '아기를 점지하는 삼신'), T('Look if you want. I like being looked at.', '보고 싶으면 봐. 보여지는 건 좋아하니까.'), 'samsin'),
	g('narim', 'narim', 'living', 'samsin', T('Narim', '나림'), T('Eldest of the three mountain goddesses', '세 산신의 맏이'), T('Counsel first. Hunger second — usually.', '조언이 먼저. 허기는 그다음 — 대개는.')),
	g('hyulle', 'hyulle', 'living', 'samsin', T('Hyullé', '혈레'), T('The quiet mountain goddess', '조용한 산신'), T('Love quietly. Stay longest.', '조용히 사랑하고, 가장 오래 머물러.')),
	g('golhwa', 'golhwa', 'living', 'samsin', T('Golhwa', '골화'), T('Youngest of the three mountain goddesses', '세 산신의 막내'), T('Quality control. Underwater. Don’t ask for a receipt.', '품질 검사야. 물속에서. 영수증은 묻지 마.')),
	// the river god and his three daughters
	g('habek', 'habek', 'living', 'habek', T('Habek', '하백'), T('Lord of the river', '물의 신'), T('The Amnok keeps its own court.', '압록은 제 궁을 따로 지킨다.'), 'habek'),
	g('yuhwa', 'yuhwa', 'living', 'habek', T('Lady Yuhwa', '유화부인'), T('Habek’s youngest, who keeps the night', '밤을 지키는 하백의 막내딸'), T('Still… across from you is fine.', '그래도… 당신 맞은편이면 괜찮아요.'), 'yuhwa'),
	g('hwahye', 'hwahye', 'living', 'habek', T('Hwonhwa', '훤화'), T('Habek’s eldest daughter', '하백의 맏딸'), T('Look up if you must. We are leaving.', '올려다보려면 봐. 우리는 간다.')),
	g('wihye', 'wihye', 'living', 'habek', T('Wihwa', '위화'), T('Habek’s middle daughter', '하백의 둘째 딸'), T('If he is watching, he is already too late.', '그가 보고 있다면, 이미 늦은 거야.')),
	// the sea kings
	g('dragonking', 'dragonking', 'living', 'sea', T('Dragon King', '동해용왕'), T('King of the East Sea', '동쪽 바다의 왕'), T('Eat.', '먹어라.')),
	g('rabbitking', 'rabbitking', 'living', 'sea', T('Rabbit King', '서천토왕'), T('Keeper of the clouds of the western heaven', '서쪽 하늘 구름의 왕'), T('Hold still.', '가만히 있어.')),
	// the mountain mothers of Gaya and Tamla
	g('jeonggyeon', 'jeonggyeon', 'living', 'mothers', T('Lady of the Right View', '정견모주'), T('Goddess of Mount Gaya', '가야산의 여신'), T('Nights when heaven kneels are not so common.', '하늘이 무릎 꿇는 밤은 그리 흔하지 않지.')),
	g('sulmun', 'sulmun', 'living', 'mothers', T('Sulmun', '설문대할망'), T('The grandmother who made the island', '섬을 지은 할망'), T('They found ninety-nine. The collar was never finished.', '아흔아홉 개를 찾았지. 옷깃은 끝내 다 짓지 못했어.')),
	// the four furies of wind, lightning, thunder and fire
	g('pungudosa', 'pungudosa', 'living', 'furies', T('Pung-Woo', '풍우도사'), T('The wind sage', '바람과 비의 도사'), T('Beasts first.', '짐승이 먼저다.')),
	g('beongae', 'beongae', 'living', 'furies', T('Bungé', '번개장군'), T('The lightning general', '번개의 장군'), T('The left side is mine.', '왼쪽은 내 자리야.')),
	g('byeorak', 'byeorak', 'living', 'furies', T('Byurak', '벼락장군'), T('The thunder marshal', '벼락의 장군'), T('You are late. Again.', '늦었군. 또.')),
	g('hwadeok', 'hwadeok', 'living', 'furies', T('Hwaduk', '화덕진군'), T('The fire warrior', '불의 장수'), T('They were all touching.', '다 맞닿아 있었다니까.')),

	// the Dead: the Big Star and his judge, the two who fetch, the road and the river
	g('daebyul', 'daebyeol', 'dead', 'rulers', T('Daebyul', '대별왕'), T('King of the land of the dead', '저승의 왕'), T('Take the living world if you must. Leave me the minutes.', '이승을 가져가야겠다면 가져가라. 기록은 내게 남겨라.'), 'daebyeol'),
	g('yumla', 'yumla', 'dead', 'rulers', T('Yumla', '염라대왕'), T('Judge of the dead', '저승의 재판관'), T('The living argue. We keep the sentence.', '산 자들은 다툰다. 우리는 판결을 지킨다.'), 'yumla'),
	g('kangrim', 'kangrim', 'dead', 'reapers', T('Kangrim', '강림'), T('Messenger of the dead', '저승차사'), T('One question, then we walk.', '질문 하나, 그리고 걷읍시다.'), 'kangrim'),
	g('haewonmek', 'haewonmek', 'dead', 'reapers', T('Haewonmek', '해원맥'), T('Messenger of the dead, with the red book', '붉은 명부를 든 저승차사'), T('Kangrim asks the Question. I ask for last words. Neither of us bargains.', '강림은 질문을 묻고, 나는 유언을 묻는다. 우리 둘 다 흥정은 하지 않는다.'), 'haewonmek'),
	g('bari', 'bari', 'dead', 'road', T('Bari', '바리공주'), T('Princess of the road of the dead', '저승길을 걷는 공주'), T('I was thrown out. I walked back with the medicine.', '나는 버려졌다. 그리고 약을 들고 걸어 돌아왔다.')),
	g('gusamsin', 'yongnyeo', 'dead', 'road', T('Gusamsin', '구삼신'), T('Keeper of the children who never reach fifteen', '열다섯을 넘기지 못한 아이들의 삼신'), T('The sea stays mine.', '바다는 여전히 내 것이다.')),
	g('taripa', 'taripa', 'dead', 'river', T('Taripa', '탈의파'), T('She takes the clothes of the dead', '망자의 옷을 벗기는 노파'), T('Off. The life is not in the silk.', '벗어라. 삶은 비단 속에 있지 않다.')),
	g('hyuniong', 'hyuniong', 'dead', 'river', T('Hyuniong', '현의옹'), T('He weighs the clothes on the tree', '나무에 옷을 걸어 다는 노인'), T('The tree knows. I only read it.', '나무가 안다. 나는 읽을 뿐이다.')),

	// the Western Flower Field: the gardener, his father, and the monk at the spring
	g('hallakgungi', 'sara', 'flower', 'field', T('Hallakgungi', '할락궁이'), T('Keeper of the Western Flower Field', '서천꽃밭의 꽃감관'), T('Father kept the rows. I keep the gate.', '아버지는 꽃밭을 지키셨다. 나는 문을 지킨다.'), 'sara'),
	g('saradoryeong', 'saradoryeong', 'flower', 'field', T('Sara', '사라'), T('The gardener before his son', '아들에게 꽃밭을 물려준 꽃감관'), T('I counted every bloom. Counting is a younger man’s work now.', '꽃송이를 다 세었지. 이제 세는 일은 젊은이 몫이다.')),
	g('mujangsung', 'mujangsung', 'flower', 'field', T('Mujangsung', '무장승'), T('Armed monk at the western spring', '서천 샘을 지키는 무장승'), T('Drink. Then walk.', '마셔라. 그리고 걸어라.'))
];

export const godById = (id: string): God | undefined => GODS.find((x) => x.id === id);
