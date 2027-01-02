/**
 * Kingdom of YHWH. Three rows, twelve books, in the order of the outline. Dawid’s seven short parts make three.
 *
 * One Kingdom: the prisoner in Babylon starts at the beginning, and gets to Dawid and Shelomo.
 * Two Kingdoms: Rehabam splits it, and the prophets walk between the halves.
 * The Exile: Assyria takes the north, Babylon takes the south, and one door opens.
 *
 * Titles and hooks match the outline, `$lib/outlines/kingdom`; `kings.test.ts` keeps them the same.
 */
import { buildStoryShelf, type StoryPartSrc } from './storyShelf';

const PARTS_SRC: StoryPartSrc[] = [
	{
		id: 'one',
		title: 'One Kingdom',
		ko: '한 나라',
		years: '597 BC, and c. 1025–931 BC',
		arcs: [
			{
				id: 'one',
				title: 'One Kingdom',
				ko: '한 나라',
				volumes: [
					{
						id: 'kl-beginning',
						title: 'In the Beginning',
						ko: '태초에',
						spine: '#c1b2a2',
						years: '597 BC, and before',
						blurb: {
							en: 'An eighteen-year-old king sits in a cell in Babel. The guard wants to know what kind of god lets this happen, so he starts at the beginning.',
							ko: '열여덟 살 왕이 바벨론의 옥에 앉아 있다. 간수가 어떤 신이 이런 일을 두고 보느냐고 묻자, 그는 맨 처음부터 이야기한다.'
						},
						episodes: [
							{ title: 'The Prisoner', ko: '포로', year: '597 BC', hook: 'Yehoyakin was eighteen, had been king for three months, and was now the property of Babel.' },
							{ title: 'Let There Be Light', ko: '빛이 있으라', year: 'Bereshit 1', hook: 'Before there were kings, there was a word spoken over water in the dark.', flashback: true },
							{ title: 'The Tree', ko: '나무', year: 'Bereshit 2–3', hook: 'They had everything in the garden except the right to decide for themselves what good and evil were.', flashback: true },
							{ title: 'Brothers', ko: '형제', year: 'Bereshit 4', hook: 'The first two brothers born into the world brought God a gift each, and one of them came home.', flashback: true },
							{ title: 'Rain', ko: '비', year: 'Bereshit 6–9', hook: 'God was sorry he had made man, and it rained for forty days.', flashback: true },
							{ title: 'Babel', ko: '바벨', year: 'Bereshit 11', hook: 'The first empire tried to build a tower to heaven, on the plain where Babel now stands.', flashback: true }
						]
					},
					{
						id: 'kl-shepherd',
						title: 'The Shepherd',
						ko: '목동',
						spine: '#c1b2a2',
						years: 'c. 1025–1010 BC',
						blurb: {
							en: 'Nobody thinks to fetch Dawid in from the sheep. He kills a giant, the king’s son loves him, and the king throws a spear at him, so he goes and lives in a cave.',
							ko: '아무도 양 치는 다윗을 부를 생각을 하지 않는다. 그는 거인을 죽이고, 왕의 아들은 그를 사랑하고, 왕은 그에게 창을 던진다. 그래서 그는 굴에 가서 산다.'
						},
						episodes: [
							{ title: 'The Eighth Son', ko: '여덟째 아들', year: '1 Shemuel 16', hook: 'Yishai showed the prophet seven sons, and forgot the one with the sheep.' },
							{ title: 'The Lyre', ko: '수금', year: '1 Shemuel 16', hook: 'The king needed a musician, and a servant said he knew a boy.' },
							{ title: 'Ela', ko: '엘라', year: '1 Shemuel 17', hook: 'For forty days the giant came out to talk, and nobody in Yisrael answered him.' },
							{ title: 'The Robe', ko: '겉옷', year: '1 Shemuel 18', hook: 'Yehonatan gave Dawid his robe, his sword, his bow and his belt, and his father noticed.' },
							{ title: 'The Spear', ko: '창', year: '1 Shemuel 18–19', hook: 'Sha’ul threw his spear at Dawid twice, and both times apologised.' },
							{ title: 'Three Arrows', ko: '화살 세 개', year: '1 Shemuel 20', hook: 'If the arrows fell short, Dawid was safe, and Yehonatan shot them long.' },
							{ title: 'Nob', ko: '놉', year: '1 Shemuel 21–22', hook: 'Dawid lied to a priest to get bread and a sword, and the priest’s whole town paid for it.' },
							{ title: 'The Hem', ko: '옷자락', year: '1 Shemuel 24', hook: 'The king went into a cave to relieve himself, and it was the wrong cave.' },
							{ title: 'Abigayil', ko: '아비가일', year: '1 Shemuel 25', hook: 'Nabal’s name meant fool, and his wife wanted to make sure Dawid knew she agreed.' },
							{ title: 'Tsiqlag', ko: '시글락', year: '1 Shemuel 27–30', hook: 'For sixteen months Dawid raided the enemies of Yehuda and told the Pelishtim he was raiding Yehuda.' }
						]
					},
					{
						id: 'kl-crown',
						title: 'King',
						ko: '왕',
						spine: '#c1b2a2',
						years: 'c. 1010–1000 BC',
						blurb: {
							en: 'Sha’ul asks a witch what’s going to happen, and she tells him. Dawid writes the song for him, takes the crown and a city, and dances in front of both.',
							ko: '사울은 신접한 여인에게 앞일을 묻고 답을 듣는다. 다윗은 그를 위한 노래를 짓고, 왕관과 도성을 얻고, 모두가 보는 앞에서 춤춘다.'
						},
						episodes: [
							{ title: 'En-Dor', ko: '엔돌', year: '1 Shemuel 28', hook: 'Sha’ul had banned all mediums, and then he went looking for one in disguise.' },
							{ title: 'The Mountain', ko: '산', year: '1 Shemuel 31', hook: 'Yehonatan died first, and his father watched.' },
							{ title: 'How the Mighty Have Fallen', ko: '어찌하여 용사들이 엎드러졌는가', year: '2 Shemuel 1', hook: 'An Amaleqi brought Dawid Sha’ul’s crown and expected a reward.' },
							{ title: 'Abner', ko: '아브넬', year: '2 Shemuel 2–3', hook: 'Sha’ul’s general came to make peace with Dawid, and Yoab met him at the gate.' },
							{ title: 'Yebus', ko: '여부스', year: '2 Shemuel 5', hook: 'The Yebusi said even the blind and lame could hold their city, and Dawid came up through the water shaft.' },
							{ title: 'The Dance', ko: '춤', year: '2 Shemuel 6', hook: 'The king danced before the Ark in a linen apron, and his wife watched from the window.' },
							{ title: 'The King’s Table', ko: '왕의 식탁', year: '2 Shemuel 7–9', hook: 'Dawid asked if anyone was left of Sha’ul’s house, for Yehonatan’s sake, and also so he would know.' }
						]
					},
					{
						id: 'kl-abshalom',
						title: 'Abshalom',
						ko: '압살롬',
						spine: '#c1b2a2',
						years: 'c. 995–970 BC',
						blurb: {
							en: 'One evening Dawid looks down from his roof. Everything he does about it, his sons do after him, and the one he loves best comes for the throne.',
							ko: '어느 저녁 다윗은 지붕에서 아래를 내려다본다. 그가 그 일로 저지른 것을 아들들이 그대로 따라 하고, 가장 사랑한 아들이 왕좌를 노린다.'
						},
						episodes: [
							{ title: 'The Evening', ko: '저녁', year: '2 Shemuel 11', hook: 'It was the time of year when kings go out to battle, and Dawid stayed in Yerushalayim.' },
							{ title: 'Uriya', ko: '우리아', year: '2 Shemuel 11', hook: 'Dawid tried to send Uriya home to his wife, and Uriya slept at the palace door.' },
							{ title: 'The Lamb', ko: '어린 양', year: '2 Shemuel 12', hook: 'Natan told the king about a rich man, a poor man and a little ewe lamb, and asked for a ruling.' },
							{ title: 'Tamar', ko: '다말', year: '2 Shemuel 13', hook: 'Amnon pretended to be sick, and asked his father to send Tamar to make him cakes.' },
							{ title: 'The Shearing', ko: '양털 깎는 날', year: '2 Shemuel 13–14', hook: 'Abshalom waited two full years, then invited all the princes to a party.' },
							{ title: 'The Gate', ko: '성문', year: '2 Shemuel 15–16', hook: 'Abshalom got up early every day and stood by the gate, and when men came to the king for justice, he got there first.' },
							{ title: 'Counsel', ko: '모략', year: '2 Shemuel 17', hook: 'Ahitopel gave Abshalom the right advice, and Hushai gave him the beautiful one.' },
							{ title: 'The Oak', ko: '상수리나무', year: '2 Shemuel 18', hook: 'Dawid asked his captains to deal gently with the young man, for his sake, and everyone heard him say it.' },
							{ title: 'Abishag', ko: '아비삭', year: '1 Melakim 1', hook: 'King Dawid was old, and they covered him with clothes, but he could not get warm.' },
							{ title: 'The Mule', ko: '노새', year: '1 Melakim 1', hook: 'Adoniyahu decided not to wait for his father to die, and it nearly worked.' },
							{ title: 'Grey Hairs', ko: '백발', year: '1 Melakim 2', hook: 'Dawid told Shelomo to be strong and show himself a man, and then gave him a list.' }
						]
					},
					{
						id: 'kl-wisdom',
						title: 'Wisdom',
						ko: '지혜',
						spine: '#c1b2a2',
						years: '970–931 BC',
						blurb: {
							en: 'Shelomo asks for wisdom and gets everything. He builds God a house, and then a few more for the gods of his wives.',
							ko: '솔로몬은 지혜를 구하고 모든 것을 받는다. 하나님의 집을 짓고, 아내들의 신에게도 몇 채 지어 준다.'
						},
						episodes: [
							{ title: 'Settling Accounts', ko: '정리', year: '1 Melakim 2', hook: 'Shelomo began his reign by carrying out his father’s list.' },
							{ title: 'You Are the Man', ko: '당신이 그 사람이라', year: '2 Shemuel 11–12', hook: 'Shelomo’s mother had been another man’s wife, and his father had had the husband killed.', flashback: true },
							{ title: 'The Baby', ko: '아기', year: '1 Melakim 3', hook: 'Two prostitutes came to the king with one living baby and one dead one, and both said the living one was hers.' },
							{ title: 'The House', ko: '성전', year: '1 Melakim 5–8', hook: 'They built the Temple without a hammer sounding on the site, because all the stone was cut at the quarry.' },
							{ title: 'The Tent', ko: '성막', year: 'Shemot 25–40', hook: 'Before the Temple there was a tent that could be packed on a cart.', flashback: true },
							{ title: 'Sheba', ko: '스바', year: '1 Melakim 10', hook: 'Malkat-Sheba heard the stories, and came to prove them with hard questions.' },
							{ title: 'Seven Hundred', ko: '칠백', year: '1 Melakim 11', hook: 'Shelomo married seven hundred princesses, and when he was old they turned his heart.' },
							{ title: 'Whither Thou Goest', ko: '어머니께서 가시는 곳에', year: 'Rut 1–4', hook: 'Shelomo built a shrine to Kemosh, god of Moab, for his wives from Moab. His great-great-grandmother was a Moabiya who had given Kemosh up.', flashback: true }
						]
					}
				]
			}
		]
	},
	{
		id: 'two',
		title: 'Two Kingdoms',
		ko: '두 나라',
		years: '931–798 BC',
		arcs: [
			{
				id: 'two',
				title: 'Two Kingdoms',
				ko: '두 나라',
				volumes: [
					{
						id: 'kl-split',
						title: 'The Split',
						ko: '분열',
						spine: '#c1b2a2',
						years: '931–874 BC',
						blurb: {
							en: 'One rude answer costs Rehabam ten tribes. Yarobam gets them, and he’s so afraid of losing them that he makes two calves.',
							ko: '무례한 대답 하나로 르호보암은 열 지파를 잃는다. 그것을 얻은 여로보암은 잃을까 두려워 송아지 둘을 만든다.'
						},
						episodes: [
							{ title: 'Scorpions', ko: '전갈', year: '1 Melakim 12', hook: 'The old men told Rehabam to be gentle for one day, and his friends told him to be a man.' },
							{ title: 'Shekem', ko: '세겜', year: 'Bereshit 37', hook: 'Shekem, where the kingdom split, was where Ya’aqob’s sons once sold their brother.', flashback: true },
							{ title: 'Two Calves', ko: '두 송아지', year: '1 Melakim 12–13', hook: 'Yarobam worried that if his people went to Yerushalayim to worship, they’d go back to Rehabam, so he gave them gods closer to home.' },
							{ title: 'The Calf at Sinai', ko: '시내 산의 송아지', year: 'Shemot 32', hook: 'Yarobam’s words over his calves were not new. Aharon had said them first.', flashback: true },
							{ title: 'Bet-El', ko: '벧엘', year: 'Bereshit 28', hook: 'Ya’aqob ran from his brother and slept on a stone, and saw a ladder to heaven.', flashback: true },
							{ title: 'The Disguise', ko: '변장', year: '1 Melakim 14', hook: 'Yarobam’s son was sick, so the king who had made his own gods sent his wife to ask the old one.' },
							{ title: 'Bronze Shields', ko: '놋 방패', year: '1 Melakim 14', hook: 'Shelomo had five hundred gold shields hanging in his palace, and five years after he died they were on their way to Mitsrayim.' },
							{ title: 'Seven Days', ko: '칠 일', year: '1 Melakim 15–16', hook: 'Zimri commanded half the king’s chariots, and he was king of Yisrael for seven days.' }
						]
					},
					{
						id: 'kl-fire',
						title: 'Fire',
						ko: '불',
						spine: '#c1b2a2',
						years: '874–850 BC',
						blurb: {
							en: 'Izebel comes from Tsidon with her gods. Eliyahu comes from nowhere and turns off the rain.',
							ko: '이세벨은 시돈에서 자기 신들을 데리고 온다. 엘리야는 어디선가 나타나 비를 멈춘다.'
						},
						episodes: [
							{ title: 'The Princess from Tsidon', ko: '시돈의 공주', year: '1 Melakim 16; 18', hook: 'Izebel grew up in a palace by the sea, and then she was sent inland to marry Ahab, who was already the kind of man who does what he’s told.' },
							{ title: 'Yeriho', ko: '여리고', year: 'Yehoshua 2; 6', hook: 'The first town Yisrael took fell to seven trumpets, and Yehoshua said that nobody should ever build it again.', flashback: true },
							{ title: 'Drought', ko: '가뭄', year: '1 Melakim 17', hook: 'Eliyahu walked into the king’s court, said there would be no rain until he said so, and walked out.' },
							{ title: 'Karmel', ko: '갈멜', year: '1 Melakim 18', hook: 'Four hundred and fifty prophets of Baal danced on their altar all morning, and Eliyahu made fun of them.' },
							{ title: 'Horeb', ko: '호렙', year: '1 Melakim 19', hook: 'The man who called down fire got one letter from the queen and ran for his life.' },
							{ title: 'The Cleft of the Rock', ko: '바위 틈', year: 'Shemot 33–34', hook: 'Eliyahu fled to Horeb, the mountain of God, where Moshe had once asked to see God’s face.', flashback: true },
							{ title: 'God of the Hills', ko: '산의 신', year: '1 Melakim 20', hook: 'Bar-Hadad of Dammeseq surrounded Shomeron with thirty-two kings and asked Ahab for his silver, his gold, his wives and his children, and Ahab said yes.' },
							{ title: 'Nabot’s Vineyard', ko: '나봇의 포도원', year: '1 Melakim 21', hook: 'Ahab wanted a vegetable garden, and his neighbour wouldn’t sell.' },
							{ title: 'A Bow at a Venture', ko: '무심코 쏜 화살', year: '1 Melakim 22', hook: 'Ahab went into battle disguised as a common soldier, and an archer shot an arrow at nobody in particular.' },
							{ title: 'The Lattice', ko: '난간', year: '2 Melakim 1', hook: 'King Ahazyahu fell through the lattice of his upstairs room, and sent to ask a Pelishti god whether he’d get better.' },
							{ title: 'The Chariot', ko: '불 병거', year: '2 Melakim 2', hook: 'Every prophet in Yisrael knew Eliyahu was being taken that day, and Eliyahu kept trying to go alone.' },
							{ title: 'Yarden', ko: '요단', year: 'Debarim 34; Yehoshua 3', hook: 'Moshe died on a mountain looking at a land he could not enter, and nobody knows where he is buried.', flashback: true }
						]
					},
					{
						id: 'kl-mantle',
						title: 'The Mantle',
						ko: '겉옷',
						spine: '#c1b2a2',
						years: '852–842 BC',
						blurb: {
							en: 'Elisha has the cloak now. He spends it on a widow, a foreign general, and four men with nothing to lose.',
							ko: '이제 겉옷은 엘리사의 것이다. 그는 그것을 과부와 외국 장군과 잃을 것 없는 네 사람에게 쓴다.'
						},
						episodes: [
							{ title: 'Three Kings and No Water', ko: '물 없는 세 왕', year: '2 Melakim 3', hook: 'Mesha of Moab kept sheep, and he paid Yisrael the wool of two hundred thousand of them, until Ahab died and he stopped.' },
							{ title: 'The Room on the Roof', ko: '지붕 위의 방', year: '2 Melakim 4', hook: 'A woman in Shunem built Elisha a little room on her roof, with a bed, a table, a stool and a lamp, and wanted nothing for it.' },
							{ title: 'Sara Laughs', ko: '사라가 웃다', year: 'Bereshit 18; 21', hook: 'Three strangers came to Abraham’s tent in the heat of the day, and one of them said that his wife would have a son.', flashback: true },
							{ title: 'Seven Times', ko: '일곱 번', year: '2 Melakim 5', hook: 'Naaman ran the army of Aram, and the only person in his house who knew how to help him was a girl his soldiers had stolen from Yisrael.' },
							{ title: 'More With Us', ko: '우리와 함께한 자', year: '2 Melakim 6', hook: 'Every time the king of Aram set an ambush, Yisrael walked round it, so he asked his officers which of them was the spy.' },
							{ title: 'Four Men at the Gate', ko: '성문 앞의 네 사람', year: '2 Melakim 6–7', hook: 'The siege of Shomeron got so bad that a donkey’s head cost eighty pieces of silver.' },
							{ title: 'The Wet Cloth', ko: '젖은 이불', year: '2 Melakim 8', hook: 'Bar-Hadad was ill, and he sent his officer Hazael to ask Elisha whether he was going to die.' }
						]
					},
					{
						id: 'kl-driving',
						title: 'The Driving',
						ko: '질주',
						spine: '#c1b2a2',
						years: '841–798 BC',
						blurb: {
							en: 'Yehu drives like a madman and kills everyone he was told to, and then some. In Yerushalayim an aunt hides a baby.',
							ko: '예후는 미친 듯이 병거를 몰고, 죽이라던 사람을 다 죽이고도 더 죽인다. 예루살렘에서는 고모가 아기 하나를 숨긴다.'
						},
						episodes: [
							{ title: 'Furiously', ko: '미친 듯이', year: '2 Melakim 9', hook: 'A young prophet poured oil on Yehu’s head in a back room and ran, and his fellow officers asked what the madman wanted.' },
							{ title: 'The Window', ko: '창', year: '2 Melakim 9–10', hook: 'When Izebel heard Yehu was coming, she painted her eyes, did her hair, and looked out of the window.' },
							{ title: 'Sisera’s Mother', ko: '시스라의 어미', year: 'Shopetim 4–5', hook: 'Izebel was not the first woman in Yisrael’s songs to wait at a window for a chariot.', flashback: true },
							{ title: 'The Hidden Prince', ko: '숨겨진 왕자', year: '2 Melakim 11', hook: 'Atalya killed all her grandsons, all but one, who was under a bed in the Temple.' },
							{ title: 'The Basket', ko: '갈대 상자', year: 'Shemot 1–2', hook: 'Yoash was not the first boy in the story hidden from a ruler who killed babies.', flashback: true },
							{ title: 'The Chest', ko: '궤', year: '2 Melakim 12; 2 Dibre-Hayamim 24', hook: 'Yoash had been hidden in the Temple as a baby, so when he was king he wanted it mended.' },
							{ title: 'The Last Arrow', ko: '마지막 화살', year: '2 Melakim 13', hook: 'Elisha was dying of an ordinary illness, and the king of Yisrael wept over him with the words Elisha had once shouted at a chariot of fire.' }
						]
					}
				]
			}
		]
	},
	{
		id: 'exile',
		title: 'The Exile',
		ko: '포로',
		years: '760–561 BC',
		arcs: [
			{
				id: 'exile',
				title: 'The Exile',
				ko: '포로',
				volumes: [
					{
						id: 'kl-assyria',
						title: 'Ashur',
						ko: '앗수르',
						spine: '#c1b2a2',
						years: '760–686 BC',
						blurb: {
							en: 'The north has never been richer, and then it’s gone. The south watches Ashur come up the road to its own gate.',
							ko: '북쪽은 더없이 부유하다가 사라진다. 남쪽은 앗수르가 제 성문까지 올라오는 것을 본다.'
						},
						episodes: [
							{ title: 'The Shepherd from Teqoa', ko: '드고아의 목자', year: 'Amos 5–7; 2 Melakim 14', hook: 'Business had never been better in Yisrael, and Amos, who kept sheep in the other kingdom, walked up to Bet-El to say that it was over.' },
							{ title: 'A Sign', ko: '징조', year: 'Yeshayahu 7; 2 Melakim 16', hook: 'God told King Ahaz to ask for any sign he liked, as deep or as high as he wanted, and Ahaz very politely said no, thank you.' },
							{ title: 'Shomeron', ko: '사마리아', year: '2 Melakim 17', hook: 'The northern kingdom had nineteen kings in two hundred years, and not one of them was good.' },
							{ title: 'Yona', ko: '요나', year: 'Yona 1–4; 2 Melakim 14:25', hook: 'A prophet of the north had once been sent to Ninwe, the capital of Ashur, and was furious when it repented.', flashback: true },
							{ title: 'The Rab-shaqe', ko: '랍사게', year: '2 Melakim 18–19', hook: 'The envoy from Ashur stood by the city’s aqueduct and spoke Hebrew so everyone on the wall could hear.' },
							{ title: 'The Night of the Lamb', ko: '어린양의 밤', year: 'Shemot 12', hook: 'On the night Yisrael left Mitsrayim, death walked through the land and passed over the doors marked with blood.', flashback: true },
							{ title: 'Envoys', ko: '사절', year: '2 Melakim 20', hook: 'Hizqiyahu got fifteen more years, and spent one afternoon of them showing Babel’s envoys his treasury.' }
						]
					},
					{
						id: 'kl-scroll',
						title: 'The Scroll',
						ko: '두루마리',
						spine: '#c1b2a2',
						years: '686–609 BC',
						blurb: {
							en: 'They’re repairing the Temple, and they find a book. The king who reads it does everything it says, and it isn’t enough.',
							ko: '성전을 고치다 책 한 권을 찾는다. 그것을 읽은 왕은 적힌 대로 다 하지만, 그것으로는 모자란다.'
						},
						episodes: [
							{ title: 'Fifty-Five Years', ko: '오십오 년', year: '2 Melakim 21; 2 Dibre-Hayamim 33', hook: 'Hizqiyahu was given fifteen extra years, and three years into them he had a son, who turned out to be the worst king Yehuda ever had.' },
							{ title: 'The Almond Branch', ko: '살구나무 가지', year: 'Yirmeyahu 1', hook: 'Yirmeyahu told God that he was too young and no good at speaking, and God said that wasn’t a reason.' },
							{ title: 'Found', ko: '발견', year: '2 Melakim 22–23', hook: 'They were repairing the Temple, and the high priest found a book nobody had read in years.' },
							{ title: 'The Book of the Law', ko: '율법책', year: 'Debarim 17; 31', hook: 'Moshe had said that when Yisrael had a king, the king must write out the law with his own hand and read it every day.', flashback: true },
							{ title: 'Megiddo', ko: '므깃도', year: '609 BC', hook: 'Paro told Yoshiyahu he had no quarrel with him, and Yoshiyahu went out to fight him anyway.' },
							{ title: 'By the Waters of Megiddo', ko: '므깃도 물가', year: 'Shopetim 5', hook: 'Megiddo, where Yoshiyahu fell, was the battlefield where the stars once fought for Yisrael.', flashback: true }
						]
					},
					{
						id: 'kl-babylon',
						title: 'Babel',
						ko: '바벨론',
						spine: '#c1b2a2',
						years: '605–561 BC',
						blurb: {
							en: 'Yirmeyahu says to surrender, and they throw him in a well. The city burns. Thirty-seven years later, somebody opens the cell.',
							ko: '예레미야는 항복하라 하고, 사람들은 그를 웅덩이에 던진다. 도성이 불탄다. 서른일곱 해 뒤, 누군가 옥문을 연다.'
						},
						episodes: [
							{ title: 'The Penknife', ko: '주머니칼', year: 'Yirmeyahu 36', hook: 'Every time the scribe read three or four columns of Yirmeyahu’s scroll, the king cut them off and threw them in the fire.' },
							{ title: 'The First Siege', ko: '첫 번째 포위', year: '597 BC', hook: 'Yehoyakin was eighteen and king for three months, and he opened the gates.' },
							{ title: 'The Yoke', ko: '멍에', year: 'Yirmeyahu 27–29', hook: 'Hananya told everyone that the exile would be over in two years, and people liked him a lot better than Yirmeyahu.' },
							{ title: 'The Cistern', ko: '웅덩이', year: 'Yirmeyahu 37–38', hook: 'The princes threw Yirmeyahu into a muddy cistern, and a Kushi eunuch pulled him out with old rags.' },
							{ title: 'Ribla', ko: '리블라', year: '586 BC', hook: 'The city wall broke in the night, and the king ran for the river by the garden gate.' },
							{ title: 'Shimshon’s Eyes', ko: '삼손의 눈', year: 'Shopetim 16', hook: 'Tsidqiyahu was not the first strong man of Yisrael to be blinded and bound in bronze.', flashback: true },
							{ title: 'By the Rivers', ko: '강변에서', year: '585 BC · Yehezqel 33; Tehillim 137', hook: 'It takes months to walk from Yerushalayim to Babel, so for months the exiles went on praying towards a Temple that had already burned down.' },
							{ title: 'Mitspa', ko: '미스바', year: '2 Melakim 25; Yirmeyahu 40–43', hook: 'Babel left a governor to look after the poor who were still in Yehuda, and he was honest and sensible and wouldn’t hear a bad word about anyone.' },
							{ title: 'Bread', ko: '빵', year: '561 BC', hook: 'Thirty-seven years after the first siege, a new king of Babel let the old king of Yehuda out of prison.' },
							{ title: 'Out of the Pit', ko: '구덩이에서', year: 'Bereshit 39–41', hook: 'Yosep went down into a pit and then into a prison, and came out to sit beside a king.', flashback: true },
							{ title: 'Get Thee Out', ko: '너는 떠나라', year: 'Bereshit 12; 15', hook: 'The story of Yisrael began among the Kasdim, with a man told to leave it.', flashback: true },
							{ title: 'A House Forever', ko: '영원한 집', year: '2 Shemuel 7', hook: 'Dawid wanted to build God a house, and God said he would build Dawid one instead.', flashback: true }
						]
					}
				]
			}
		]
	}
];

const KNOWN = new Set(PARTS_SRC.flatMap((p) => p.arcs.flatMap((a) => a.volumes.flatMap((v) => v.episodes.map((e) => e.title)))));

const shelf = buildStoryShelf({
	shelf: 'kings',
	story: '/stories/kingdom',
	known: KNOWN,
	parts: PARTS_SRC
});

export const KINGS_PARTS = shelf.parts;
export const KINGS_VOLUMES = shelf.volumes;
export const KINGS_ROWS = shelf.rows;
