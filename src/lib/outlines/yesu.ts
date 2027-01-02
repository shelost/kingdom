import type { Episode, Outline } from './types';

function ep(title: string, ko: string, year: string, hook: string, beats: string[], next: string): Episode {
	return { title, ko, year, hook, beats, next };
}

/**
 * The Jesus story in Joseon under the four Han commanderies. The idea and the title are Heewon’s (2027-01-01); the
 * year, the cast, the clerk who tells it and every episode are a first draft by Claude. See docs/brain/story/yesu.md.
 */
export const yesu: Outline = {
	slug: 'yesu',
	title: 'Yesu',
	ko: '예수',
	hanja: '濊蘇',
	shelf: 'Yesu',
	badge: 'Four commanderies',
	tagline: 'A house builder from the Ye country, told by the tax clerk who wrote the board over his head',
	era: 'Joseon under the four Han commanderies',
	years: '110–82 BC',
	accent: '#b5532a',
	logline:
		'Han has taken Joseon and cut it into four. In a country where nobody used to shut their doors, everybody now has a bolt. Then a carpenter from a village named after a weed starts walking into the houses people have run away from. He calls the Sky “Appa”. Five months after a false prince is cut in two in Chang’an for riding up to the palace behind a calf, he rides into the old capital on one, and the crowd calls him king.',
	opening: '“The boy they’ve sent me from Liaodong says my sum is wrong, and he’s right, so I’ve told him to sit down.”',
	altTitles: [
		{ title: 'One Over', ko: '한 사람이 남는다', note: 'The clerk’s count never comes out. There’s always one living person more than there should be.' },
		{ title: 'Don’t Cross the Water', ko: '공무도하', note: 'The oldest song of Joseon, and the one this story is built on.' },
		{ title: 'Not Given Back', ko: '돌려주지 않는다', note: 'The law of the sodo: whoever gets inside the rope is never handed over.' }
	],
	images: [],
	maps: [
		{
			id: 'commanderies',
			title: 'From Nasae to Wanggum',
			years: '84–82 BC',
			caption:
				'Wanggum is at today’s Pyongyang, where the site puts Nakrang. The ford, Makdal and Nasae are invented. Nobody agrees on where Asadal was, or on where Imdun’s villages lay.',
			points: [
				{ id: 'wanggum', name: 'Wanggum', ko: '왕검성', at: [39.02, 125.75], kind: 'capital', side: 'left' },
				{ id: 'ford', name: 'The ford', ko: '나루', at: [39.4, 126.25], side: 'above' },
				{ id: 'asadal', name: 'Asadal', ko: '아사달', at: [38.5, 125.25], side: 'left' },
				{ id: 'nasae', name: 'Nasae', ko: '나새', at: [39.0, 127.45], side: 'right' },
				{ id: 'jin', name: 'Jin', ko: '진국', at: [36.8, 127.1], side: 'right' }
			],
			routes: [
				{ via: ['asadal', [37.6, 126.8], 'jin'], kind: 'flight', label: 'With the two thousand households' },
				{ via: ['nasae', 'ford', 'wanggum'], kind: 'journey', label: 'The road up to the feast' }
			]
		}
	],
	synopsis: [
		'It’s 45 BC, and an old clerk called Matae is counting every household in Nakrang. His sum always comes out one too high. A new boy from Liaodong asks him who the extra person is, and Matae gets up and makes them something hot, because the answer takes all night.',
		'He starts with a roof. In the last years of King Ugeo a young woman called Miri is patching the house she’s about to be married into, and somebody bright and embarrassed climbs the ladder. There are two comets that autumn. Three wise men from Han, sent to sea to find a way not to die, find a cattle shed in Asadal. Then Ugeo’s soldiers come, and the family walks south with two thousand others. Behind them the war comes. A minister called Sam ends it by having one man killed for the sake of a city.',
		'Twenty-odd years on there’s a wild man in a bearskin at the river, feeding people mugwort and telling them to become human. His cousin Yesu gets in line. After that it’s the road: a ferryman who’s afraid of water, a butcher who believes what he can put a knife in, a clerk with a new coat and no friends, a woman with seven voices, and Yuda, who keeps the purse and has a sister in slavery. Yesu builds new houses for people who’ve run from a death, and then he starts going into the old ones.',
		'It’s two bad harvests and a great many miracles later when the letter comes from Chang’an. A man on a calf cart had said he was the dead crown prince, and they’ve ruled that it made no difference whether he was. At the feast after the sowing Yesu rides into Wanggum on a calf. He turns over the tables in the one place in the country where nobody can be arrested. Yuda sells him for exactly what it costs to buy back a thief.',
		'The governor wants it seen, so they use the great pole of the sodo, with its bells. The bells ring every time he breathes. On the third morning a woman is singing the river song by an open stone, and she gets to its last line, which is a question. Somebody behind her answers.'
	],
	quotes: [
		{ text: 'Nim, don’t cross the water.\nNim, you’ve gone and crossed it.\nYou’ve fallen in, you’ve died there.\nNim, what’s to be done about you?', who: 'The song of the Joseon ford', source: 'Gongmudoha, which survives only in Chinese', original: '公無渡河 公竟渡河 墮河而死 當奈公何' },
		{ text: 'We wait for our lord. When he comes, we’ll live again.', who: 'Mencius, quoting the Documents', source: 'Mencius 1B', original: '徯我后，后來其蘇' },
		{ text: 'In the end these people did not steal from one another, and nobody shut their doors.', who: 'Ban Gu, on old Joseon', source: 'Hanshu 28', original: '其民終不相盜，無門戶之閉' },
		{ text: 'Fugitives who reach it are never given back.', who: 'Chen Shou, on the sodo', source: 'Sanguozhi 30', original: '諸亡逃至其中，皆不還之' }
	],
	cast: [
		{
			name: 'Yesu',
			lead: true,
			ko: '예수',
			hanja: '濊蘇',
			epithet: 'The Ye man',
			life: 'winter 110 BC – summer 82 BC, and after',
			side: 'Joseon',
			hex: '#b5532a',
			look: 'A builder’s forearms and plaster in his hair. Undyed hemp, one good coat woven in a single piece. He looks at joints and hinges when he comes into a room. Nothing about him tells you who he is except that he looks at you as if you’d just said something interesting.',
			want: 'To get people out.',
			voice: 'Short plain words, and a lot of questions. He teases. He talks to the Sky the way a child shouts for its father.',
			line: '“Leave it open.”',
			arc: 'He builds new houses for people who are running from a death, and then he goes into the houses they ran from, and then into the one nobody comes out of.'
		},
		{
			name: 'Matae',
			lead: true,
			ko: '마태',
			epithet: 'The Tax Man',
			life: 'born c. 109 BC, still counting in 45 BC',
			side: 'Joseon, in the pay of Han',
			hex: '#4f6a72',
			look: 'Small and neat. Ink on the right hand that never comes off. At twenty-six he has the only new coat in town; at sixty-four he has the same coat.',
			want: 'For it to come out even.',
			voice: 'Dry, exact, fond of lists, and he’ll admit to anything. He counts when he’s frightened.',
			line: '“They bolt the door when I come. I can hear them do it, all down the street.”',
			arc: 'The man everyone shuts out ends up with the only door on the street that’s never shut. He tells the story, and he wrote the board.'
		},
		{
			name: 'Miri',
			lead: true,
			ko: '미리',
			epithet: 'His Mother',
			life: 'nineteen in 110 BC',
			side: 'Joseon',
			hex: '#7f9a5a',
			look: 'Strong hands, straw in her hair in the first scene and grey in the last. She’s always in the middle of a job.',
			want: 'For somebody to eat something.',
			voice: 'Practical, unimpressed, and very funny. She says the names of the women of Asadal under her breath while she works.',
			line: '“Somebody’s asking. Nobody ever asks.”',
			arc: 'She says yes on a roof, and stands under the pole, and lives long enough to tell it to a clerk over a bowl of beans.'
		},
		{
			name: 'Bawi',
			lead: true,
			ko: '바위',
			epithet: 'The Ferryman',
			life: 'born Simo, at the ford',
			side: 'Joseon',
			hex: '#6b6558',
			look: 'Enormous, with a beard like a hedge. His sleeves are always dry.',
			want: 'To be as brave as he sounds.',
			voice: 'Loud, generous, first. He promises before he thinks and means every word.',
			line: '“I’m all mouth. I let people drown.”',
			arc: 'As a boy he could have reached the old man in the river and didn’t. He’s named after a rock, sinks, swears he never met him, and in the end jumps into the one piece of water he’s afraid of because of who’s on the other side.'
		},
		{
			name: 'Dallae',
			lead: true,
			ko: '달래',
			epithet: 'Of Makdal',
			life: 'joined them in 84 BC',
			side: 'Joseon',
			hex: '#a3476b',
			look: 'Tiny, with dark rings under her eyes that fade over the story. She holds her own wrist when it’s loud.',
			want: 'One voice, hers.',
			voice: 'Low. It surprises people. She sings better than she talks.',
			line: '“Tell me where you’ve put him and I’ll go and get him.”',
			arc: 'Seven voices used her mouth and two brothers sold tickets. He asks for her name and waits for it. She’s the first to hear him say it again.'
		},
		{
			name: 'Yuda',
			lead: true,
			ko: '유다',
			epithet: 'The Purse',
			life: 'from Jinbeon; died 82 BC',
			side: 'Joseon',
			hex: '#3d4b63',
			look: 'Quick, handsome, tired. He squares the edges of things: coins, mats, bread.',
			want: 'His sister Nari back. She’s a slave in a merchant’s house for stealing millet.',
			voice: 'Quiet and exact. He mentions the worst things as if they were the weather.',
			line: '“What am I supposed to do with sorry?”',
			arc: 'He watches a man heal everyone who sits down in the road and can’t understand why Nari is still carrying water. He sells him for the price of a thief, and she won’t walk out on that money.'
		},
		{
			name: 'Gayap',
			lead: true,
			ko: '가얍',
			epithet: 'The Cheongun',
			life: 'in office in 82 BC',
			side: 'Joseon, by the governor’s leave',
			hex: '#8c8577',
			look: 'Fine-boned, white robe, a bronze mirror on his chest that catches the light when he breathes. He hasn’t slept properly for years.',
			want: 'Forty thousand people alive on the day after the feast.',
			voice: 'Gentle. He waits until the others have finished shouting.',
			line: '“It’s better for one man to die than all of them. I’d have thought my family had shown you that.”',
			arc: 'His grandfather Sam had a king murdered to save a city, and died in a Han prison for trying to save a few more. He does the same sum and gets the same answer.'
		},
		{
			name: 'Bi Le',
			ko: '비락',
			hanja: '畢樂',
			epithet: 'The Governor',
			life: 'six years in Nakrang by 82 BC',
			side: 'Han',
			hex: '#7b2f2b',
			look: 'A good robe with a stain on it. One hand on his stomach.',
			want: 'To go home to a willow tree at his mother’s house.',
			voice: 'Educated, sarcastic, worn out. Asks real questions and leaves before the answer.',
			line: '“There isn’t a Joseon. It’s a county.”',
			arc: 'He knows the man is innocent, and he knows what the letter on his desk says. He washes his hands and dries them finger by finger.'
		},
		{
			name: 'Gom',
			ko: '곰',
			epithet: 'The Bear',
			life: 'died 83 BC',
			side: 'Joseon',
			hex: '#5a4632',
			look: 'A bearskin and hair out to here. You can smell the garlic before you see him.',
			want: 'To be the one who shouts, and then to stop.',
			voice: 'A roar, with jokes in it.',
			line: '“You’ve got bolts on your doors! You think that’s people?”',
			arc: 'Yesu’s cousin. He gets a whole country into cold water, hands it over to somebody else, and dies in a pit for telling a lord the truth about his marriage.'
		},
		{
			name: 'Doma',
			ko: '도마',
			epithet: 'The Butcher',
			life: 'last heard of on his way to India',
			side: 'Joseon',
			hex: '#94805a',
			look: 'Bald, careful, clean nails. He turns things over before he takes them.',
			want: 'To see inside it first.',
			voice: 'Apologetic, and immovable.',
			line: '“I’m sorry, but I’ve been a butcher. I know what dead is.”',
			arc: 'His name means cutting board. He’s lonely for eight days, and then says more than any of them.'
		},
		{
			name: 'Thunder and Lightning',
			ko: '천둥과 번개',
			epithet: 'Jebi’s Boys',
			life: 'from the ford',
			side: 'Joseon',
			hex: '#c49a3c',
			look: 'Brothers. One’s wide, one’s long, both are red in the face.',
			want: 'The seats on either side of the throne.',
			voice: 'At the same time.',
			line: '“Shall we call down fire on them?”',
			arc: 'They ask for the best places and find out who gets them. Thunder is the first of the twelve to be killed. Lightning is the last to die.'
		},
		{
			name: 'Maru, Mari and Naro',
			ko: '마루, 마리, 나로',
			epithet: 'The House an Hour from the City',
			life: '82 BC',
			side: 'Joseon',
			hex: '#6f8f86',
			look: 'Maru with a broom, Mari on the floor listening, Naro with the slightly startled look he has for the rest of his life.',
			want: 'Maru wants help. Mari wants to hear the end. Naro wants people to stop watching him eat.',
			voice: 'Maru says what everyone’s thinking.',
			line: '“There’ll be a smell.”',
			arc: 'The only house he goes to for a rest. Giving Naro back is what gets him killed.'
		},
		{
			name: 'Captain Guo',
			ko: '곽 군관',
			hanja: '郭',
			epithet: 'The Yan Man',
			life: 'thirty years in the army',
			side: 'Han',
			hex: '#51606b',
			look: 'Grey, scarred, hat always straight.',
			want: 'His sick boy well, and then to understand how it was done.',
			voice: 'Orders, and the silences between them.',
			line: '“Just say it. I know how orders work.”',
			arc: 'The best faith in the story belongs to a soldier of the occupation. Under the pole he says the one sentence that could get him executed.'
		},
		{
			name: 'Bara',
			ko: '바라',
			epithet: 'Seonggi’s Boy',
			life: 'let go in 82 BC',
			side: 'Joseon',
			hex: '#7d3b3b',
			look: 'Good-looking, a knife scar, a smile for the crowd.',
			want: 'To be his grandfather.',
			voice: 'Slogans, until the end, when he hasn’t got one.',
			line: '“Who’s that up there, then?”',
			arc: 'He’s meant to die that morning. He gets down off the step, walks to the pole, and can’t work out how to leave.'
		},
		{
			name: 'Nigo',
			ko: '니고',
			epithet: 'The Keeper Who Came at Night',
			life: '84–82 BC',
			side: 'Joseon',
			hex: '#5d5a7a',
			look: 'Old money, soft shoes, a lamp held low.',
			want: 'To be sure, without being seen to ask.',
			voice: 'Learned and hesitant. Every question has another inside it.',
			line: '“How does a man get born when he’s old?”',
			arc: 'He comes once in the dark. At the end he walks into the governor’s office in daylight and gives up his own grave.'
		},
		{
			name: 'Feng',
			ko: '풍',
			hanja: '馮',
			epithet: 'The New Clerk',
			life: 'eleven days in Nakrang, 45 BC',
			side: 'Han',
			hex: '#8aa0a8',
			look: 'Twenty, very clean.',
			want: 'To get the sum right.',
			voice: 'Polite, and harder to fool than he looks.',
			line: '“So who’s the extra one? And which house?”',
			arc: 'He comes to correct a figure and stays up all night. The last choice in the story is his: whether to shut the door.'
		}
	],
	bonds: [
		{ a: 'Yesu', b: 'Bawi', kind: 'The hand and the sleeve', body: 'Bawi carries one thing he’s never told anybody: he could have reached. Yesu catches him by the sleeve in the same water, and two years later tells him what the old man said.' },
		{ a: 'Yesu', b: 'Yuda', kind: 'The question he doesn’t answer', body: 'Yuda asks for one person. Yesu puts a hand on his face and is sorry. He washes Yuda’s feet longer than anybody’s.' },
		{ a: 'Matae', b: 'Yuda', kind: 'Two men who can add', body: 'The only two who do accounts. Matae hears the price of Nari a year and a half before Gayap does, and says nothing to anyone.' },
		{ a: 'Gayap', b: 'Bi Le', kind: 'A priest and a letter', body: 'Each of them would let the man go if it weren’t for the other, and for Chang’an.' },
		{ a: 'Miri', b: 'Matae', kind: 'Beans', body: 'Half the story is hers. He writes it down on the office’s slips while she shells, and she corrects him.' }
	],
	parts: [
		{
			id: 'comets',
			title: 'The Year of Two Comets',
			ko: '꼬리별 둘',
			years: '110–98 BC',
			summary: 'A clerk’s sum that won’t come out. A roof, a cattle shed, three men in beautiful sleeves, and a country that loses its king, its name and its open doors.',
			episodes: [
				ep('One Too Many', '한 사람이 남는다', '45 BC', 'The new boy has added it up four times, and every time there’s one person in Nakrang who shouldn’t be there.', ['Three wooden boards and twenty-five counties. Old Matae has done this count for most of forty years, and it’s always one over.', 'Feng, eleven days out of Liaodong, asks politely who the extra one is and which house he lives in.', 'It’s freezing, and the office door is standing open. Matae won’t have it shut.', 'He makes them something hot and starts with a girl on a roof.'], 'She’s got straw in her mouth and there’s someone on the ladder…!'),
				ep('The Ladder', '사다리', 'Autumn 110 BC', 'Miri was always careful to mention that she’d been working at the time.', ['She’s thatching the house that Seop the builder hasn’t got round to finishing for the two of them. Somebody very bright climbs up and tells her not to be afraid.', 'A son, a throne, a name: Yesu, because he’ll get people out. “Out of what?” He doesn’t answer that one.', 'Then he waits, and she understands that he won’t do it unless she says so.', 'Seop planes the same board for two days. On the third morning he comes round with his tools and finishes the roof.'], 'The king wants all the old families written down, in midwinter…!'),
				ep('Nine Houses', '아홉 집', 'Winter 110 BC', 'The song about Asadal has a palace in it. Matae went to see, and counted nine houses and a great many pigs.', ['Seop is a Han of King Jun’s line, the family Ugeo’s grandfather threw out. He has to go and be registered where they came from.', 'Everyone in Asadal does the sum on their fingers and shuts the door. He finds them a cattle shed and checks the roof.', 'Two comets. Night herders who say somebody sang at them. Miri hands one of them the baby.', 'She names him.'], 'Three gentlemen from Han have sailed straight past the island of the immortals…!'),
				ep('How Not to Die', '죽지 않는 법', 'Early 109 BC', 'The Emperor paid thousands of people to go and look for a way to live for ever, and three of them did the sums properly.', ['They kneel in the muck in their good sleeves: gold, incense, and a jar of the red stuff the Han put on their dead. “We were sent to find out how not to die. Is this it?”', 'They’ve already asked the king where the new one was born.', 'Seop dreams again. They’re gone with the ox before the soldiers come. We don’t see it. Miri says the women’s names, in a row, for the rest of her life.', 'On the road south they fall in with a minister who told Ugeo the truth, and the two thousand households who walked out after him.'], 'Two Han armies are on their way, and they hate each other…!'),
				ep('One Man for the City', '성 하나에 한 사람', '109–108 BC', 'It wasn’t a hard sum. There was a city, and there was a king.', ['Wanggum under siege for most of a year, with Matae a baby inside it. Less to eat every week, and a king who won’t give in.', 'A minister called Sam sends men up the stairs at the beginning of summer.', 'Old Seonggi shuts the gates and fights on for a dead man, until his own people are talked into killing him.', 'Four names go up over the gates. Sam gets a thousand households, and nine years later dies in prison for hiding runaways. He has a grandson.'], 'Somebody has to write the boy down…!'),
				ep('The Clean Character', '깨끗한 글자', 'c. 106 BC', 'You can write a sound a lot of ways, and for the Ye people the office always used the one that means filth.', ['Seop walks his family home, doesn’t like the look of it, and keeps walking, over the ridge to a village called Nasae, after a weed.', 'Bolts on the doors. The eight laws are sixty now.', 'A half-blind Han clerk registers the villages. He asks the name, looks at the boy, and picks the clean *ye*, and for *su* he writes 蘇, to come back to life.', 'At twelve they lose him at the feast, and find him in the sodo, asking the old men which of the eight laws they’ve forgotten. “Where else would I be?” Miri doesn’t think that’s funny.'], 'Nothing, for fourteen years. And then somebody starts shouting at the river…!')
			]
		},
		{
			id: 'bear',
			title: 'The Bear at the River',
			ko: '강가의 곰',
			years: '84 BC',
			summary: 'Gom in his bearskin. Twenty-one days in the dark with a tiger who’d like some company. A wedding, and a man with a boat who can’t swim.',
			episodes: [
				ep('Mugwort and Garlic', '쑥과 마늘', 'Spring 84 BC', 'The bear did it properly. She went into the dark and stayed there, and she came out a person.', ['There’s a comet in the northwest, and a man in a bearskin up to his waist in the Paesu, yelling at people to become human.', 'Matae is sent down with a slip to see if he has a licence. He reports a public nuisance. He doesn’t report the crying.', 'The next one in line is a carpenter with sawdust in his hair. Gom stops shouting, which nobody has ever seen.', 'The sky opens. Some people heard thunder. Gom heard “That’s my boy.”'], 'The tiger from the story never did get to be human, and it’s been waiting…!'),
				ep('The One Who Left', '나간 호랑이', '84 BC', '“Everyone tells it as if I failed,” said the tiger. “I had a think about it and I left.”', ['A cave, three weeks, nothing to eat. The tiger lies down in the entrance. It has a lovely voice.', 'Turn the stones to rice. Jump off the great pole and make him catch you.', 'Then it lies down next to him in the dark, warm, and shows him every kingdom there is. “You’d be so good at it. I’d just want you to lie down.”', 'He tells it that it can go. It’s always been able to. That’s its whole trouble.'], 'He comes out thin as a rake and goes straight to a wedding…!'),
				ep('The Third Day of the Wedding', '잔치 사흘째', '84 BC', 'They’d run out of drink, and the family would be hearing about it for forty years.', ['Nasae. Miri comes and finds him. “They’ve no wine.” He says it’s not time yet. She tells the servers to do whatever he says and walks off.', 'Six big jars for washing feet. He has them filled from the well.', 'The steward tastes it, and goes to ask the groom why he’s kept the good stuff back.', 'Only the servers know, and his mother, who has a second cup.'], 'At the ford there’s a man who’s caught nothing all night…!'),
				ep('All Mouth', '입만 산 사람', '84 BC', 'Simo had worked on that river all his life and never once put his foot in it.', ['The song, and where it came from: a white-haired man with a jug, his wife, her harp. What the song leaves out is that there was a boy in the boat.', 'A carpenter borrows the boat to talk from, and then tells four fishermen where the fish are.', 'Fish up to their knees. Simo sits down in them. “You don’t know what I’m like. I let people drown.”', '“I’m going to call you Bawi,” says Yesu. A rock. His brother laughs out loud.'], 'Next door there’s a house nobody has gone into for a year…!')
			]
		},
		{
			id: 'doors',
			title: 'Open Doors',
			ko: '열린 문',
			years: '84–83 BC',
			summary: 'Abandoned houses, a tax table, seven voices, five missing laws, a captain who understands orders, a storm in the worst place for one, and a hungry year.',
			episodes: [
				ep('The Abandoned House', '버리고 간 집', '84 BC', 'When somebody died of a sickness the Ye walked out and left the pots on the shelf. So a builder always had work.', ['A man with white skin lives in one of the empty houses, because where else would he. Matae, riding by with the takings, sees a carpenter prop the door and go in.', '“If you wanted to, you could make me clean.” “I do want to.” He touches him first, before anything’s changed.', 'The boy runs off down the road shouting. Yesu looks at the roof, takes off his coat and gets out a hammer.', 'Four friends take another roof to pieces to get a man down to him. “Your sins are forgiven,” he says, and the Keepers in the corner stop chewing.'], 'The tax man has gone home and can’t eat his dinner…!'),
				ep('What’s the Worst Part?', '뭐가 제일 힘드냐', '84 BC', 'He had a green awning, two soldiers and the only new coat in town, and his own sister left his dinner on the step.', ['Yesu stops at the table, still covered in plaster, and asks a tax clerk a question nobody asks a tax clerk.', '“They bolt the door when I come.” “Come on, then. Come with me.” Matae puts the lid on the ink, as if he’d be back.', 'A dinner for everybody he knows: tax men, dicers, girls from the soldiers’ street. The Keepers stand in the road and ask Bawi, loudly, what sort of teacher eats with that.', 'Matae gets up to bolt the door. “Leave it,” says Yesu, with his mouth full.'], 'In Makdal two brothers are selling tickets…!'),
				ep('Seven', '일곱', 'Summer 84 BC', 'He asked what her name was, and all seven of them answered.', ['Dallae hasn’t slept through a night in four years. The brothers charge by the question.', 'The village mudang, who’s good at her work and ashamed of this, brings Yesu to her.', '“No. Hers.” He waits. She says it, in a voice nobody has heard.', 'She and the other women pay for everything from now on. Bawi’s mother teaches her the river song. She always stops before the last line.'], 'The Keepers have caught a woman, and only a woman…!'),
				ep('The Other Five', '나머지 다섯', '84 BC', 'Anyone will tell you there were eight laws. Ask for them and you get three, and then a cough.', ['On a hill outside the ford he tells thousands of people who the lucky ones are: the poor, the hungry, the ones who are crying. Matae gets most of it down.', 'In the sodo yard they put the woman in front of him. If he frees her he’s against the law of Joseon, and if he doesn’t he’s against Han’s.', 'He squats down and writes in the dust. The eldest comes close, reads it, puts down his stone and leaves. They go in order of age.', 'Matae gets there on his hands and knees, too late. Five lines, and people have walked across them. He’ll ask for two years and never be told.'], 'There’s a Han captain at the door, with his hat in his hands…!'),
				ep('I Know How Orders Work', '명령이 무엇인지', '84 BC', 'Captain Guo had helped take the city. He came to ask for something anyway.', ['His boy is dying, and he won’t let Yesu come to the house. It would get a Joseon man into trouble to be seen there. “Just say it. I say go, and they go.”', 'Yesu turns round to the rest of them. “I haven’t met anyone here who believes like that.”', 'Lightning is disgusted. The man was at the siege.', 'That night old Nigo of the Keepers comes with his lamp held low. How does a man get born when he’s old? “You hear the wind, and you don’t know where it’s been.”'], 'They’re crossing at the ford tonight, and the river’s coming up…!'),
				ep('Don’t Cross the Water', '그 물을 건너지 마오', '83 BC', 'It was right over the place. There wasn’t one of them who hadn’t been told he was still down there, with his jug.', ['Five loaves, two fish, five thousand people and an accountant who keeps looking in his basket. “Appa, thank you for this.” They try to make him king, so he sends the boat away and goes up the hill.', 'The middle of the night, a flood, whole trees in the water. There’s a man out there. They think it’s the old man, and they scream.', '“If it’s you, tell me to come.” Bawi gets out of the boat. Four steps, five.', 'Then he remembers where he’s standing. A fist round his sleeve. Lying in the bottom of the boat he says, to nobody, “He could reach.”'], 'The lord of the eastern Ye is having a birthday…!'),
				ep('The Price of a Thief', '도둑 한 사람 값', '83 BC', 'It’s one of the three laws everybody remembers, and it costs five hundred thousand.', ['The harvest fails again. In Chang’an they write an edict about it. In Jinbeon Yuda’s sister took a bag of millet, and she belongs to the house she took it from.', 'Yuda tells Matae the figure, and how long it’d take to earn: a hundred and sixty-one years.', 'The lord of the Ye, who’s never annoyed anybody, promises a dancer whatever she likes. His wife tells her what to ask for. Gom is in the grain pit, and hears them coming down the ladder.', 'Yesu goes off alone to cry, and finds thousands of sick people waiting where he lands. He starts at the near end.'], 'On the road north he asks them who they think he is…!')
			]
		},
		{
			id: 'road',
			title: 'The Road to Wanggum',
			ko: '왕검성 가는 길',
			years: '83–82 BC',
			summary: 'Bawi says it out loud. A Yan man does the decent thing. A friend is given back. And a letter comes down the post road from Chang’an.',
			episodes: [
				ep('Say Nothing', '말하지 마라', 'Autumn 83 BC', 'In the office there are two words for the Sky’s son, and one man they belong to.', ['“Who do you say I am?” Bawi says it. Matae looks behind him to see who’s on the road. The Emperor is the Son of Heaven, and if there’s ever a second one, there’s a procedure.', 'He tells them he’s going to Wanggum, and that they’ll kill him, and that he’ll get up on the third day.', 'Bawi takes him aside and says no. “Get behind me. I know that voice. It was warmer than you.”', 'On a mountain three of them see him shining, with Dangun and somebody they don’t know, and Bawi offers to build huts.'], 'A woman from Yan is drawing water at noon, when nobody else will be there…!'),
				ep('The People of Yan', '연나라 사람들', 'Winter 83 BC', 'Their grandparents had come over the river with Wiman, and nobody had eaten with them since.', ['A well, at noon. He asks a Yan woman for a drink. She’s had five husbands and a sharp tongue, and she’s the first person he tells outright.', 'A Keeper wants to know who counts as a neighbour. Yesu tells him a story: a Joseon man beaten and left in the road, a priest who crosses over, a Keeper who crosses over, and a man from Yan who stops.', '“Which of them was the neighbour?” The Keeper can’t bring himself to say “the Yan man”. He says, “The one who was kind.”', 'And there’s one about a father with two sons and a pig farm. Yuda gets up and walks off in the middle.'], 'Maru has sent a message. It’s about her brother…!'),
				ep('Four Days', '나흘', 'Winter 83–82 BC', 'He loved Naro, and when they sent for him he stayed where he was for two more days.', ['Among our people the dead go under a little earth and some branches, until there’s only bone for the long family box. Naro’s been there four days.', 'Maru comes down the road with her sleeves rolled up. “If you’d been here.” “I’m what that’s about, Maru. I’m the getting up.”', 'He stands in the road and cries. Then he shouts.', 'The first useful thing anyone does is Maru getting a blanket, and she hits him with it first.'], 'Half the city comes out to watch him eat. The other half has had a letter…!'),
				ep('The Man in Yellow', '누런 옷 입은 사람', '1st month, 82 BC', 'The crown prince had been dead for nine years when he drove up to the palace behind a yellow calf.', ['Chang’an. A man all in yellow at the north gate. Tens of thousands come out to look. The ministers and the generals stand in the road and not one will speak, in case it’s true.', 'Jun Buyi arrives late and has him tied up. Shouldn’t they find out first? “Even if he is the prince, he’s a criminal.”', 'They cut him in two in the market. A copy goes out to every governor.', 'In Wanggum, Bi Le reads it twice, and leaves it on his desk. Gayap hears about Naro.'], 'It’s nearly time for the sowing feast, and he’s asked for a calf…!')
			]
		},
		{
			id: 'feast',
			title: 'The Sowing Feast',
			ko: '씨뿌리기 잔치',
			years: '5th month, 82 BC',
			summary: 'Seven days. The whole country has come in to stamp on the ground and wake up the seed. There’s one place where nobody can be arrested, and he won’t stay in it.',
			episodes: [
				ep('The Calf', '송아지', 'Day 1', '“A calf?” said Matae. “It’s never been ridden,” said Yesu. “Tell them I’ll bring it back.”', ['Coats in the road, branches, the old song with the palace in it that you got a beating for. Son of Dangun. King.', 'A Keeper begs him to make them stop, for everyone’s sake. “If they were quiet the stones would do it.”', 'He comes round the hill and sees the city, and stops laughing.', 'At the governor’s window somebody’s standing with a letter in his hand.'], 'The safest place in Joseon has put in a cash box…!'),
				ep('Inside the Rope', '금줄 안', 'Day 2', 'If you got inside the straw rope, then whatever you’d done, they wouldn’t give you back.', ['The sodo, the great pole, the bells. The Han say it’s why we like to be thieves. The priests have rented out the ground.', 'A widow’s hen has a bad foot, they tell her, and she’ll have to buy one of theirs.', 'He picks up some ends of rope and plaits them. Tables, coins, hens, a pig, a man running with a chair on his head. Nobody can touch him.', 'The blind and the lame, who’ve always been kept at the edge, come in through the gap.'], 'Some polite men have a question about tax…!'),
				ep('Five Grains', '오수전', 'Day 3', 'In some countries they put the king’s face on the money. Ours only says what it weighs.', ['“Is it right to pay the Emperor?” “Show me one.” Nobody wants to be seen to have one. Matae has one.', '“Whose writing is that?” “Then I should think he wants it back. What about you, though? Who wrote you?”', 'A widow puts in two coins. Matae enters it as the largest gift of the day, and his old boss sends it back for correction. He sends it in again.', 'He tells them that the pole’s coming down, rope and bells and all. Gayap’s people write down every word.'], 'Gayap does a sum his grandfather did…!'),
				ep('Five Hundred Thousand', '오십만', 'Day 4', 'They could see him every day from sunrise, and they couldn’t lay a finger on him. They needed somebody who knew which trees.', ['“It’s better for one man to die than all of them.” Gayap says it gently. He’s seen what it costs.', 'In Maru’s house Mari breaks a jar of perfume over his feet. It’s worth a year’s wages. Yuda says what it would have bought, and only Matae hears what he means.', 'Yuda goes to them by himself. He doesn’t haggle. He’s had the figure ready for a year and a half.', '“That’s what a thief costs,” says Gayap. “Yes,” says Yuda.'], 'They’ve got a room over a potter’s shop, and a bowl of the cloudy wine…!'),
				ep('Supper', '저녁밥', 'Day 5, evening', 'Lightning had his eye on Hyeondo.', ['They’re arguing over who gets what when he’s king, and he gets up and kneels down with a basin. He takes a long time over Yuda. “Not mine,” says Bawi. “Then do my head as well.”', '“One of you’s going to hand me over.” And every one of them says, “Is it me?”', 'Yuda goes out and leaves the door open. Rice cake, and the bowl held out with both hands. “This is me. It’s for you.”', '“You’ll all run tonight.” “I won’t,” says Bawi. “I’d die.” “Before the cock crows,” says Yesu.'], 'Three hundred paces away there’s a rope they can’t cross…!'),
				ep('Outside the Rope', '금줄 밖', 'Day 5, night', 'He could see the sodo from where he was lying. All he had to do was walk over there.', ['Under the pear trees, on his face. “Appa, you can do anything. Take it away.” Matae’s awake and hears it, and hears that there isn’t an answer. “All right. What you want, then.”', 'Lanterns. Yuda bows, right down. “My friend. With a bow?”', 'Bawi cuts off a man’s ear, because he’s a fisherman. Yesu puts it back on. They tie the same hands.', 'They all run. Matae loses a shoe.'], 'Bawi has turned round in the road…!'),
				ep('By the Fire', '모닥불', 'Day 6, before dawn', 'People don’t give him credit for it, but he was the only one who went back.', ['Gayap’s yard, a fire, a girl with an armful of wood. “You were with him.”', 'Inside, the witnesses all say something different. Gayap asks him outright, and he answers.', 'Three times by the fire. He swears by the Sky and by his mother.', 'A cock on the roof. They’re bringing him across the yard, and he turns his head. It’s the same look as in the boat.'], 'The governor wants his breakfast…!'),
				ep('Even If He Is', '설령 그렇다 해도', 'Day 6, morning', 'There wasn’t a king of Joseon, the governor said. There wasn’t a Joseon. It was a county.', ['Matae has gone to the office, because he doesn’t know where else people go. Somebody puts a brush in his hand.', '“What’s true?” says Bi Le, and gets up before the answer. He’ll have him beaten and let him go. His wife has sent a note.', '“I understand Your Honour’s had a letter,” says Gayap. At the feast a prisoner goes free: the healer, or Seonggi’s boy, who knifed a clerk. The crowd wants Bara.', 'The governor washes his hands. Matae writes the board: 濊蘇朝鮮王, in the clean character. Bi Le holds it up to the light, puts his finger on 蘇, and knows the line.'], 'The captain says it isn’t in the code…!'),
				ep('The Great Pole', '솟대', 'Day 6, noon', 'They went in over the rope with their boots on. Nobody had ever done that.', ['The market holds five hundred and there are forty thousand at the feast. So they use the pole. An ox driver from Buyeo is made to carry the beam.', 'The bells ring when anything moves. Every time he breathes, they ring.', '“Appa, let them off.” “That’s your mother.” “You’ll be with me today.” The sky goes dark. There’s no eclipse in the Han books for that day; Matae has looked. Somebody starts the river song, and the soldiers let them.', 'The bells stop. Captain Guo takes off his hat. “That was the Sky’s son,” he says, and in his language it’s treason. He and the clerk look at each other, and the clerk doesn’t write it down.'], 'Bara’s still sitting inside the rope…!')
			]
		},
		{
			id: 'back',
			title: 'Given Back',
			ko: '돌아온 사람',
			years: '5th–7th months, 82 BC',
			summary: 'A stone that’s been moved, a question that gets an answer, a bolt that stays shut, fish for breakfast, and half an occupation gone by autumn.',
			episodes: [
				ep('The Bolt on Nari’s Door', '나리네 빗장', 'Day 6, evening', 'It weighs more than the oxen, five hundred thousand.', ['Yuda unloads it in the merchant’s yard. Nari’s free. “Where did you get that?” He’s never lied to her.', 'She goes back in, and he hears her push the bolt across. Gayap’s people won’t take it back. He’s dead before night, and Matae won’t say more.', 'Bara asks who it was that died instead of him. Nobody can tell him what to do about it.', 'Nigo walks into the governor’s office in daylight and asks for the body. He gives him his own family’s stone.'], 'It took six men to walk the door slab across…!'),
				ep('What’s to Be Done About You', '이 일을 어찌하리오', 'Day 8, dawn', 'The song has four lines. She’d never sung the last one.', ['The day in between, when nothing happens. Nobody says a word to Bawi.', 'The slab’s lying flat in the grass. There’s a dice cup and a helmet. The men run out, look, and come home for breakfast.', 'Dallae stays. She’s crying, and she’s singing without noticing, and she gets to the question: *Nim, what’s to be done about you?*', '“That’s a good question,” says somebody behind her. She thinks it’s the man who looks after the trees. He says her name.'], 'Eleven men are about to be very kind to her about it…!'),
				ep('The Bolted Room', '빗장 지른 방', 'Day 8, evening, and eight days on', 'Matae had done both doors himself. He had the habit back.', ['“Peace, everybody.” He’s standing by the stove. Matae looks at the bolt. It’s still across, with the peg in.', '“Have you got anything to eat?” He eats Matae’s fish and licks his fingers.', 'Doma’s out buying bread. He’s sorry, but he’s been a butcher. Eight days, in the middle of everybody being happy.', '“Give me your hand.” He doesn’t need to.'], 'Nobody’s said anything to Bawi, and Bawi’s noticed…!'),
				ep('Breakfast at the Ford', '나루터의 아침', '6th month, 82 BC', 'All he had to do was sit in the boat, and they’d have rowed him across.', ['They’ve caught nothing. A man on the far bank has a fire going. “Try the right-hand side.”', 'Bawi ties his coat round his waist and jumps into the one piece of water in the world he’s afraid of.', 'Fish and rice round a charcoal fire. “Simo. Do you love me?” Three times, because it was three times.', '“There was an old man,” says Bawi. “I went in after him,” says Yesu. “He heard you shouting. He wanted me to tell you.”'], 'There’s a horse coming down the post road, and it isn’t stopping…!'),
				ep('One Over', '하나 더', '7th month, 82 BC, and 45 BC', 'They’d closed Jinbeon and they’d closed Imdun, and nobody in Joseon had lifted a finger.', ['He’s gone, off a hill, into cloud. Fifty days from the feast they’re behind the shutters when the edict comes. People are dancing in the street. There’s a wind in the room.', 'Bawi goes down the stairs and gets up on a barrow. Every person in that street hears it in the language his mother talked to him in. Matae goes round with his slips and checks.', 'What became of them all. Matae came back to the office, because somebody ought to open the door to the tax man.', 'It’s light. Feng has understood who the extra one is. “They’ll never get it to come out.” He stops with his hand on the door and asks if he should shut it.'], 'In 1990 or so somebody opens a clerk’s grave in Pyongyang and finds three boards. The experts still don’t agree on the total…!')
			]
		}
	],
	themes: [
		{ title: 'Doors', body: ['Old Joseon had no shut doors, and that’s on record. Han brought thieves and bolts. Yesu goes into houses people have abandoned, Yuda leaves a door open, Nari bolts one, a stone one is found lying in the grass, and a bolt stays across while he stands inside the room. The last line is about a door.'] },
		{ title: 'One for many', body: ['Sam, Gayap and Yesu all say that one man should die for the people. Sam killed somebody else. Gayap kills somebody else. Yesu goes himself.'] },
		{ title: 'Counting', body: ['The narrator is an accountant. He counts crowds, baskets, houses, denials. Every miracle is a sum that won’t come out, and he reports it as a discrepancy.'] },
		{ title: 'The river song', body: ['A woman begs somebody not to cross, and he crosses. Everyone in Joseon knows how it ends. It’s sung five times, and the last time it gets an answer.'] },
		{ title: 'Decent men on the wrong side', body: ['The governor is tired, the priest is frightened for his people, and the best faith belongs to a Han captain. Nobody in it is a stand-in for a whole nation.'] }
	],
	legends: [
		{ name: 'The bear and the tiger', ko: '곰과 호랑이', body: 'They asked Hwanung to make them human, and he gave them mugwort and garlic and told them to keep out of the sunlight. The bear lasted and became a woman, Dangun’s mother. The tiger left. Samguk Yusa, 13th century.' },
		{ name: 'Nim, don’t cross the water', ko: '공무도하가', hanja: '公無渡河歌', body: 'A ferry soldier of Joseon, Gwakri Jago, saw a white-haired man run into the river with a jug while his wife called after him. He drowned. She sang, and followed him. Jago’s wife Yeo-ok put the tune to the harp and taught it to her neighbour. In this story Bawi is their son, which is invented.' }
	],
	concepts: [
		{ name: 'The sodo', ko: '소도', hanja: '蘇塗', body: 'Holy ground with a great pole hung with bells and drums. Fugitives who reach it aren’t handed over. Recorded of the Mahan in the 3rd century, and borrowed here for Wanggum. Its first character is the 蘇 in Yesu’s name.' },
		{ name: 'The Cheongun', ko: '천군', hanja: '天君', body: 'The one person in each town who leads the worship of the Sky. Same source, same loan.' },
		{ name: 'The eight laws', ko: '팔조법금', hanja: '犯禁八條', body: 'Killing is paid for with death and wounding with grain, and a thief becomes a slave of the house he robbed unless he can find 500,000 cash. The Hanshu gives only those three. Under Han they grew to more than sixty.' },
		{ name: 'The sowing feast', ko: '오월제', body: 'After the seed is in, in the fifth month: days and nights of drinking, singing and stamping the ground together. Sanguozhi 30, of the Mahan.' },
		{ name: 'Five-grain coins', ko: '오수전', hanja: '五銖錢', body: 'Han’s bronze coin from 118 BC. Two characters, a square hole, and nobody’s face.' }
	],
	arcs: [
		{ who: 'Bawi', steps: ['Doesn’t reach', 'Gets out of the boat', 'Sinks', 'Swears he never met him', 'Jumps in'], mirror: 'Yuda, who lets him down the same night and isn’t there on the third day.' },
		{ who: 'Matae', steps: ['Takes the money', 'Puts the lid on the ink', 'Looks in the basket', 'Writes the board', 'Leaves the door open'], mirror: 'Gayap, the other man who counts.' },
		{ who: 'Dallae', steps: ['Seven voices', 'One', 'Three lines of a song', 'The fourth'], mirror: 'Nari, who shuts the door.' }
	],
	plants: [
		{ plant: 'The comets’ wise men bring cinnabar, which the Han use on their dead.', payoff: 'Miri has kept the jar. It’s what the women carry to the stone.' },
		{ plant: 'Bawi’s wet sleeve.', payoff: 'Yesu catches him by it, where he didn’t catch the old man.' },
		{ plant: 'Dallae never sings the last line.', payoff: 'She sings it at the open stone, and it’s answered.' },
		{ plant: 'The law of the sodo: nobody inside is given back.', payoff: 'They hang him on its pole. Bara, who should have died, is sitting at the foot of it.' },
		{ plant: 'A half-blind clerk writes 蘇, “to come back to life”.', payoff: 'The governor reads it on the board and recognises Mencius.' },
		{ plant: 'Sam’s sum.', payoff: 'Gayap says it out loud.' },
		{ plant: 'The total is one over.', payoff: 'The real boards of 45 BC are damaged, and scholars still read their totals differently.' }
	],
	timeline: [
		{ year: '194 BC', text: 'Wiman of Yan takes the throne from King Jun, who sails south. The kin who stay take the surname Han.' },
		{ year: '128 BC', text: 'Namnyeo of the Ye goes over to Han with 280,000 people.' },
		{ year: '110 BC', text: 'Two comets in the autumn. The Emperor sends thousands to look for Penglai. Yesu is born that winter (ours).' },
		{ year: '109–108 BC', text: 'Han invades. Sam has King Ugeo killed. Seonggi holds out and is killed by his own people. Four commanderies.' },
		{ year: '99 BC', text: 'Sam dies in a Han prison for hiding Joseon runaways.' },
		{ year: '91 BC', text: 'The crown prince of Han dies in the witchcraft purge.' },
		{ year: '87 BC', text: 'Emperor Wu dies. His heir is eight; a regent rules.' },
		{ year: '84 BC', text: 'A comet in spring. Gom at the river; the road begins (ours).' },
		{ year: '83 BC', text: 'An edict admits that the harvests have failed for years.' },
		{ year: '82 BC, 1st month', text: 'A man in yellow on a calf cart says he’s the dead prince, and is executed.' },
		{ year: '82 BC, 5th month', text: 'The sowing feast at Wanggum (ours).' },
		{ year: '82 BC, 6th month', text: 'Jinbeon is closed, and Imdun with it.' },
		{ year: '45 BC', text: 'Every household in Nakrang is counted. Matae tells the story (ours).' }
	],
	sources: [
		{ title: 'The four Gospels', body: ['The order of things is mostly Markos, with the wedding, the well, Naro, the feet, the garden and the breakfast from Yohanan, and the birth from Loukas and Matthaios. Nothing is quoted word for word; everyone talks the way Matae remembers it.'] },
		{ title: 'The Han histories', body: ['Shiji 115 and Hanshu 95 for the fall of Joseon; Hanshu 7 and 71 for 82 BC; Hanshu 17 for Sam’s end; Hanshu 28 for the eight laws and the open doors; Shiji 28 and Hanshu 26 for the comets.'] },
		{ title: 'The neighbours', body: ['Sanguozhi 30 and Hou Hanshu 85 for Buyeo, the Ye, the sodo, the Cheongun and the feasts. Both are later, and mostly about other peoples of the peninsula.'] },
		{ title: 'The count', body: ['Park Dae-Jae, International Journal of Korean History 22-2 (2017), on the household boards of 45 BC from tomb 364 at Jeongbaek-dong, Pyongyang.'] }
	],
	research: [],
	places: [
		{ name: 'Wanggum', ko: '왕검성', now: 'Pyongyang', note: 'The old capital, now the seat of Nakrang. Stands for Yerushalayim.' },
		{ name: 'Asadal', ko: '아사달', now: 'unknown', note: 'Dangun’s first city. Stands for Bet-Lehem. Nine houses.' },
		{ name: 'Nasae', ko: '나새', now: 'invented', note: 'Yesu’s village in the Ye country, named for shepherd’s purse. Stands for Natsrat.' },
		{ name: 'The ford', ko: '나루', now: 'invented', note: 'Bawi’s ferry on the Paesu, where the song happened. Stands for Kepar-Nahum and its lake.' },
		{ name: 'Makdal', ko: '막달', now: 'invented', note: 'Dallae’s town, down the river. Stands for Magdala.' }
	],
	contested: [
		'Where the commanderies were, and whether Wanggum was at Pyongyang. The story follows the site.',
		'Whether the river song was made in Joseon or among Joseon people in China.',
		'How much the 3rd-century accounts of Mahan and Buyeo can tell us about Joseon four centuries before.',
		'The Gospels’ own trial scene, which has been used against Jews for centuries. Here the occupier gives the order and a crowd is only a crowd.'
	],
	invented: [
		'Every person here except Ugeo, Sam, Seonggi, King Jun, Namnyeo, Jun Buyi, and Jago and Yeo-ok of the song.',
		'Matae, his job, and the idea that the boards come out one too high because of him.',
		'The name written 濊蘇. Yesu is the Korean form of Jesus’s name, which came through Chinese 耶穌.',
		'A sodo and a Cheongun at Wanggum in 82 BC.',
		'The execution on the pole. Han law had no such thing.',
		'Gayap as Sam’s grandson, and Bara as Seonggi’s.'
	],
	production: []
};
