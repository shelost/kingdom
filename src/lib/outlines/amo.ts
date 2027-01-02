import type { Episode, Outline } from './types';

function ep(title: string, ko: string, year: string, hook: string, beats: string[], next: string): Episode {
	return { title, ko, year, hook, beats, next };
}

/**
 * A Jesus story in Goryeo under the Yuan. The setting is Heewon’s (2027-01-01); the title, the year, the cast and every
 * episode are a first draft by Claude. See docs/brain/story/amo.md.
 */
export const amo: Outline = {
	slug: 'amo',
	title: 'Amo',
	ko: '아모',
	hanja: '某',
	shelf: 'Amo',
	badge: 'Goryeo under the Yuan',
	tagline: 'A horse hand from Tamna whose name means “anyone”, told by the interpreter who sold him',
	era: 'Goryeo under the Yuan',
	years: '1271–1301',
	accent: '#8a6a2f',
	logline:
		'In 1299 the Yuan sends Goryeo a governor who wears a cross and says the Lord’s Prayer every morning. He has one idea, which is to free the children of slaves. Then a horse hand with no father on his papers starts doing it without permission. A polite old minister offers the governor a trade: hang this one man before the lantern festival, and the council will stop fighting your law.',
	opening: '“I sold him for a hundred bolts of cloth. I didn’t haggle, because you can’t.”',
	altTitles: [
		{ title: 'King Anyone', ko: '왕모', note: 'The two characters on the board over his head, 王某. Also how you write “a certain Mr Wang”.' },
		{ title: 'Buried Incense', ko: '매향', note: 'The wood village women bury in the mud for a Buddha who isn’t due for billions of years.' },
		{ title: 'Misiha', ko: '미시하', note: '彌施訶, an old Chinese spelling of Messiah, read in Korean.' }
	],
	images: [],
	maps: [
		{
			id: 'goryeo',
			title: 'From Jindo to Uiju',
			years: '1271–1301',
			caption:
				'He’s born on Jindo while rebels hold it, grows up on Tamna among the Yuan’s horses, and dies in Gaegyeong. The sea opens a road at Jindo for about an hour on the biggest tides.',
			points: [
				{ id: 'gaegyeong', name: 'Gaegyeong', ko: '개경', at: [37.97, 126.55], kind: 'capital', side: 'right' },
				{ id: 'ganghwa', name: 'Ganghwa', ko: '강화', at: [37.71, 126.45], side: 'left' },
				{ id: 'jindo', name: 'Jindo', ko: '진도', at: [34.45, 126.27], side: 'right' },
				{ id: 'tamna', name: 'Tamna', ko: '탐라', at: [33.38, 126.55], side: 'right' },
				{ id: 'uiju', name: 'Uiju', ko: '의주', at: [40.2, 124.53], side: 'left' },
				{ id: 'samilpo', name: 'Samilpo', ko: '삼일포', at: [38.69, 128.3], side: 'right' }
			],
			routes: [
				{ via: ['ganghwa', [36.2, 125.8], 'jindo'], kind: 'flight', label: '1270' },
				{ via: ['jindo', 'tamna'], kind: 'flight', label: '1271' },
				{ via: ['gaegyeong', 'uiju'], kind: 'journey', label: 'After the governor, 1301' }
			]
		}
	],
	synopsis: [
		'Bak Hong is the governor’s interpreter. The history books give him one unkind sentence, and they skip two weeks in the second month of 1301. He’s going to tell us what happened in them, and he says at the start that he’s the one who sold the man, and for how much.',
		'So he goes back. In 1271 a runaway kitchen slave has a baby in a boat shed on Jindo, while everybody else is down on the shore picking up octopus. A clerk asks who the father is and she says heaven, and he leaves the space blank. She and the boy get away to Tamna, where the Yuan keeps its horses, and where the word for “anyone” is amo. So whenever somebody shouts for anyone to come, he comes.',
		'Thirty years later he’s living over a bun shop in the capital with a retired rebel, a tax man who’s giving back eleven years of chickens, and the king’s best singer, who has walked out. He learns the name of everybody in the poorhouse, and some of them get up. Governor Körgis, who wants to free slaves himself, offers him a job. The chief minister, whose grandson he raises from the dead, will be grateful to him for life, and will have him killed.',
		'It takes one week. The crowd gives him the shout that belongs to the Khan. He washes the ink off three hundred people’s debts. The minister does a sum, and the governor does the same sum, and neither of them can find the mistake in it. Körgis knows this story by heart, and he doesn’t recognise it until he sees the shape of the pole. Then the incense women bury him in the tide with the wood they’re saving for the Buddha to come, and the wood comes up a thousand years old.',
		'In the Gospels, the man who sells him never sees him again. Here there’s a fire on a beach, and breakfast, and a question he’s been asked twice already: what’s your name?'
	],
	quotes: [
		{ text: 'These low people are of a different seed. Be careful never to let them become free.', who: 'King Chungnyeol to the Khan, quoting the founder, 1300', source: 'Goryeosa 85 (our translation, shortened)', original: '凡此賤類其種有別 慎勿使斯類從良' },
		{ text: 'Are generals and ministers born of some special seed?', who: 'Manjeok, a slave, on the hill behind Gaegyeong, 1198', source: 'Goryeosa 129 (our translation)' },
		{ text: 'He could not bring the people together, and was dismissed.', who: 'On Körgis, the 3rd month of 1301', source: 'Goryeosa 32 (our translation)', original: '不能和輯人民 罷之' },
		{ text: 'He followed Körgis to the Yuan, plotted to change the customs of the country, failed, and came home.', who: 'On Bak Hong, the same day', source: 'Goryeosa 32 (our translation)', original: '隨闊里吉思如元 謀變國俗 不遂而歸' }
	],
	cast: [
		{
			name: 'Amo',
			lead: true,
			ko: '아모',
			hanja: '某',
			epithet: 'Anyone',
			life: 'spring 1271 – spring 1301, and after',
			side: 'Tamna',
			hex: '#8a6a2f',
			look: 'Lean and weathered, rope burns on his palms, his hair tied up with a bit of rope. Undyed hemp that smells of horse. He squats down to talk to people. Nothing about him would make you look twice until he asks your name.',
			want: 'To know what everybody’s called.',
			voice: 'Short questions. Laughs at his own jokes. Speaks Mongolian with a dreadful herder’s accent and Korean like an islander. Can’t haggle.',
			line: '“What’s your name?”',
			arc: 'Comes whenever anyone’s called for, always late, and in the end is called for by name.'
		},
		{
			name: 'Bak Hong',
			lead: true,
			ko: '박홍',
			hanja: '朴洪',
			epithet: 'The Governor’s Mouth',
			life: 'about 40 in 1301; the history mentions him once',
			side: 'The governor’s office',
			hex: '#3f5a73',
			look: 'Neat, quick, well dressed, with the shaved head and plait of a Yuan official. Ears that stick out. Ink in the cracks of his hands since he was eleven.',
			want: 'A paper that says he was born free.',
			voice: 'Chatty, vain about his grammar, and hard on himself in brackets. He lies best in Mongolian.',
			line: '“My Mongolian was perfect. It always is when I’m lying.”',
			arc: 'Sells a man for his own price, and then spends the money on his mother and a kitchen boy. He tells the whole story with a false name, and gives us the real one on the beach.'
		},
		{
			name: 'Körgis',
			lead: true,
			ko: '활리길사',
			hanja: '闊里吉思',
			epithet: 'The Man With One Idea',
			life: 'in Goryeo from the 10th month of 1299 to the 3rd month of 1301',
			side: 'Yuan',
			hex: '#7a3b2e',
			look: 'Past fifty, heavy, bad knees. A plain brown Yuan coat, with a thumb-sized bronze cross on a cord inside it. By the last week he’s been fasting for a month and his eyes have gone thin.',
			want: 'To do one good thing before he retires.',
			voice: 'Slow and exact, as if he’s waiting for you to write it down.',
			line: '“I did the sum right. I can’t find the mistake.”',
			arc: 'His name is George in English. He could free a country’s children for the price of one man, pays it, and loses both. He’s known how the story ends since he was a child.'
		},
		{
			name: 'Tak Jun',
			lead: true,
			ko: '탁준',
			epithet: 'Everyone’s Friend',
			life: '68 in 1301',
			side: 'The council',
			hex: '#6c5b7b',
			look: 'Small, silver-haired, beautifully warm clothes, a charcoal hand-warmer up his sleeve that he’ll lend to anybody.',
			want: 'For the country to still be here when he’s dead.',
			voice: 'Gentle. He asks after your health before he ruins you, and he never tells a lie.',
			line: '“I said I’d be grateful. I don’t say things.”',
			arc: 'Gets his grandson back from the dead, has the man who did it killed, pays for the linen, and keeps every promise he made.'
		},
		{
			name: 'Yeonji',
			lead: true,
			ko: '연지',
			epithet: 'The Bun Song',
			life: '37 in 1301',
			side: 'The king’s troupe, then not',
			hex: '#b0453f',
			look: 'Tall, tired and striking, in a horsehair hat and a young man’s coat, which is the costume. She keeps wearing it after she leaves.',
			want: 'Never to sing that song again.',
			voice: 'Filthy, fast and in tune.',
			line: '“It was mud. He lost his trousers.”',
			arc: 'Finishes a song while a man is being killed, and can’t forgive herself. She stays at the pole when the men have run, and she’s the first one he calls by name.'
		},
		{
			name: 'Sora',
			ko: '소라',
			epithet: 'His Mother',
			life: 'nineteen in 1271',
			side: 'Jindo, then Tamna',
			hex: '#4f8a8b',
			look: 'A diver. Broad shoulders, salt-white eyebrows, a knife on a cord.',
			want: 'Her son home on time, once.',
			voice: 'One flat sentence and back to work.',
			line: '“He asked me who the father was, and I told him.”',
			arc: 'Walks out of a kitchen with a rebellion, and ends up sitting by an empty trench with some dried fish for him.'
		},
		{
			name: 'Dokki',
			ko: '도끼',
			epithet: 'Axe',
			life: '58 in 1301; fought on Jindo',
			side: 'Jindo',
			hex: '#5a5f4a',
			look: 'The size of a door. An old soldier’s scars and a very loud voice.',
			want: 'Another king to lose for.',
			voice: 'South-coast, and there’s no hiding it.',
			line: '“Nah. Never been here.”',
			arc: 'Gets six steps across the water. Runs, and then turns round and comes back, and then says he’s never met him.'
		},
		{
			name: 'Songgol',
			ko: '송골',
			epithet: 'The Chicken Man',
			life: '35 in 1301',
			side: 'The Falconry Office, then not',
			hex: '#a08040',
			look: 'Thin, with a falconer’s glove he forgets to take off and a ledger on a strap.',
			want: 'For the birds to be all right.',
			voice: 'A number, then an apology.',
			line: '“Four thousand two hundred and twelve.”',
			arc: 'Took chickens off poor people for eleven years and wrote down every one, so he can give them back.'
		},
		{
			name: 'Ibrahim',
			ko: '이브라힘',
			epithet: 'The Bun Seller',
			life: '60 in 1301',
			side: 'The market',
			hex: '#2f6f5e',
			look: 'Round, floury to the elbow, white cap.',
			want: 'To be paid for the forty.',
			voice: 'Prices. He complains all the way through being kind.',
			line: '“They’re for sale.”',
			arc: 'Feeds a street out of forty buns and can’t close his books. His own scripture tells him what happened at the grave, and it isn’t what the others think.'
		},
		{
			name: 'Jangma',
			ko: '장마',
			epithet: 'The Rainy Monk',
			life: 'died in the autumn of 1300',
			side: 'The river',
			hex: '#54708a',
			look: 'Enormous wet robes, a voice you can hear from the harbour.',
			want: 'For people to undo their hair.',
			voice: 'Shouting, except once.',
			line: '“There! Who’s that? I know him! Go home!”',
			arc: 'Undoes the Mongol plaits of half the civil service, says in the market what everyone’s thinking about the king’s wife, and is killed between two verses of a song.'
		}
	],
	bonds: [
		{ a: 'Amo', b: 'Bak Hong', kind: 'the question', body: 'He asks the same man his name three times. In the poorhouse he gets the bought one, and at supper he gets it again. The third time is on the beach, afterwards.' },
		{ a: 'Körgis', b: 'Amo', kind: 'two men who want the same thing', body: 'One has the seal and the other has the people. They like each other, and they talk without an interpreter.' },
		{ a: 'Körgis', b: 'Tak Jun', kind: 'the sum', body: 'Two honest old men agree on a price. Both of them keep their word.' },
		{ a: 'Yeonji', b: 'Bak Hong', kind: 'the messenger', body: 'She stayed and he sold him. She has to bring him the invitation, and she hits him first.' }
	],
	parts: [
		{
			id: 'interpreter',
			title: 'The Interpreter',
			ko: '통사',
			years: '1299–1300',
			summary: 'A governor with one idea, an interpreter with a secret, and a shout that belongs to the Khan.',
			episodes: [
				ep('The Price of a Man', '사람값', 'Looking back', 'He sold him for a hundred bolts, and the number’s in the law book.', ['Two handcarts under a straw mat, because of the neighbours.', 'A friend in the History Office shows Bak Hong the one sentence they’ve written about him.', 'The king’s diary skips from the tenth to the twenty-sixth.', 'So he’s going to fill it in.'], 'But first you need to meet the governor…!'),
				ep('The Governor Who Wore a Cross', '십자가를 건 평장', 'Winter 1299', 'The Khan sent somebody to help our king, the way you’d help a drunk man down some stairs.', ['Körgis prays at the window every morning. “Our father in heaven.” Whose? “Everyone’s.”', 'There are no taxes to look into. There’s a street full of people who say they aren’t slaves.', 'If one parent’s free, he says, the child should be free. That’s the whole idea.', '“And your own parents?” “Free, sir. Both of them.”'], 'Somebody at the lantern festival knows better…!'),
				ep('Ten Thousand Years', '만세', 'Spring 1300', 'Bak Hong is asked what the crowd’s shouting, and he’s proud of being accurate.', ['Three cracks of a whip, a yellow umbrella, and the shout that’s only for the Khan.', 'Körgis gets out his notebook.', 'Tak Jun lends the governor his hand-warmer, and looks at Bak Hong’s ears.', '“He says the lanterns are very fine this year.”'], 'Thirty years before, on an island full of rebels…!')
			]
		},
		{
			id: 'tide',
			title: 'Low Tide',
			ko: '썰물',
			years: '1271–1300',
			summary: 'A boat shed on Jindo, a childhood among horses on Tamna, and a queue in a river.',
			episodes: [
				ep('The Boat Shed', '배 창고', '1271', 'People say that rebellion was about honour. It was about a list.', ['A runaway from a palace kitchen gets on one of a thousand boats.', 'Who’s the father? “Heaven.” The clerk writes 某 and calls the next one.', 'The sea opens, everybody runs down for the octopus, and the midwife goes with them.', 'An old woman puts down her bucket and bows, and is embarrassed about it.'], 'The rebels’ king is up the hill, and the fleet is coming for him…!'),
				ep('The Island of Horses', '말의 섬', '1271–1290s', 'On Tamna, “amo” is a word. It means anyone.', ['A ship’s carpenter called Neul bails all night and offers to be written down as the father.', 'Nine hundred ships for Japan. Neul goes down in one he’d told them wasn’t finished.', 'The Yuan’s herders teach the boy to ride, and to swear in Mongolian.', 'One of them tells him about a man in the far west who got up again. He falls off the fence laughing.'], 'In a river near the capital, somebody’s shouting about hair…!'),
				ep('The Rainy Monk', '장마 스님', 'Spring 1300', 'Jangma undoes the plaits the king ordered, one head at a time.', ['Half the civil service is in the queue, crying.', 'A man gets to the front with no plait at all, and for once Jangma stops shouting.', '“Same as everyone.” “It ought to be you doing me.” “Go on. It’s freezing.”', 'Thunder, or a cart on the bridge. Bak Hong was looking at his list.'], 'Who’s that? “Anyone”…!')
			]
		},
		{
			id: 'anyone',
			title: 'Anyone',
			ko: '아모',
			years: '1300',
			summary: 'A poorhouse, a bun shop, a party, a stable, a mudflat and a child’s bedroom.',
			episodes: [
				ep('What’s Your Name?', '이름이 뭐요', '1300', 'They’d given up on names. They had the cough by the door, and the leg, and the two fevers.', ['Amo learns every name in the Hall of Great Compassion.', 'A mother who hasn’t spoken since the Yuan took her daughter says the girl’s name.', 'Forty-one people on the mats, and then twenty-nine.', '“And what’s yours?” “Bak Hong.” “I’ll ask you again some time.”'], 'He’s living over the bun shop, and it isn’t his shop…!'),
				ep('The Bun Shop', '쌍화점', 'Summer 1300', 'Forty buns, and they’re for sale.', ['Songgol of the Falconry Office has written down every chicken he ever took.', 'Dokki has a sword under his mattress, and it sticks out.', 'In the hungry month two thousand people fill the street, and they all eat.', 'Ibrahim still hasn’t closed the books.'], 'The king wants his favourite song…!'),
				ep('The Bun Song', '쌍화곡', 'Autumn 1300', 'She’s been singing it for him since she was nineteen, and she’s thirty-seven.', ['Lady Kim’s brother leans down and asks the king for something.', '“Does it have to be today?”', 'Yeonji sees what the paper is. “Go on,” says the king. “It’s the best bit.”', 'She finishes the song. Then she walks out through the kitchens and across the city to buy a bun.'], 'The council has written to the Khan…!'),
				ep('The Governor’s Offer', '평장의 제안', 'Winter 1300', 'Bak Hong comes along to interpret, and nobody needs him.', ['The king tells the Khan that slaves are of a different seed.', 'A lame mare, a lamp, and two men talking in Mongolian.', '“I’m offering you the country.” “Somebody offered me more than that once.”', '“Find out where he sleeps. I want to be able to get him out.”'], 'Remember that it started as that…!'),
				ep('Up to the Waist', '허리까지', 'Winter 1300', 'You’ll have heard this one told with waves.', ['A boat stuck between Ganghwa and the mainland, at night, with the tide coming in.', 'He’s walking out to them with no light, and he’s in no hurry.', 'Dokki does six steps and looks down.', 'There’s no bottom to it there, mud or water.'], 'At the minister’s house, they’ve stopped sending for doctors…!'),
				ep('The Minister’s Grandson', '대감의 손자', 'Winter 1300', '“Get up. You’ve missed supper.”', ['The cook lets Amo in by the back, too late.', 'The boy opens his eyes and wants a persimmon.', '“Ask me for anything.” “Let your cook go home.” “Ask me for something else.”', 'The cook gives Bak Hong a bowl of hot water and calls him sir. She’s his mother.'], 'Tak Jun will be grateful for the rest of his life, whatever happens…!')
			]
		},
		{
			id: 'week',
			title: 'Seven Days',
			ko: '이레',
			years: 'The 9th to the 14th of the 2nd month, 1301',
			summary: 'A pony, a well, a sum, a supper, a kitchen yard, two characters on a board, and a lantern pole.',
			episodes: [
				ep('Ten Thousand Years, Again', '다시 만세', 'The 9th', 'Every mother in the city has been awake for six nights.', ['A prince has sent two beautiful falcons and a request for girls.', 'Amo comes in on a Tamna pony, holding his feet up.', 'One voice, and then the whole street. It’s the Khan’s shout.', 'He’s the only one there who isn’t enjoying himself.'], 'He could have got away with the shouting…!'),
				ep('The Washed Paper', '씻은 종이', 'The 11th', 'You walked through the loan office to get to the Buddha.', ['A man at a table explains to a girl of eight that it’s only until the autumn.', 'Amo turns the table over and carries the box of pledges to the well.', 'They read out every name, and then wash it off.', 'The first things hung on the lantern ropes that year are 312 blank sheets.'], 'The chief minister comes to call, alone…!'),
				ep('The Arithmetic', '셈', 'The 12th', 'There wasn’t a lie in it anywhere.', ['One man, before the festival. In return, the council drops its fight against the law.', 'Every child with one free parent, this year’s and all the ones after.', 'Körgis does the sum. “On which day?”', 'Some cloth will be sent round. Bak Hong can keep it, or bring it back and be given his paper.'], 'He’s late for supper, because he’s looking at two handcarts…!'),
				ep('Upstairs at the Bun Shop', '쌍화점 이층', 'The 13th', 'There’s a space at the table, and it’s been kept for him.', ['Amo goes round with a basin. He washes Bak Hong’s hands, and the ink won’t come out.', '“What’s your name?” “You know my name.” “I do. I’d like you to tell me.”', 'He tears up a bun. “This is me. Go on. I mean it.”', '“You’ll be late.” Everyone thinks he means the governor.'], 'It smells of cut juniper in the yard by the river…!'),
				ep('The Cook', '찬모', 'The night of the 13th', 'Two men deny somebody at the same fire.', ['“You came yourself. That was good of you.”', 'Dokki hits a fence with his sword, runs a mile, and comes back.', 'He can’t open his mouth without being from the south coast.', '“Do you know this woman, sir?” “No.” And the cock crows.'], 'The governor sends everybody out of the room…!'),
				ep('Two Characters', '두 글자', 'The morning of the 14th', 'The trial’s in Mongolian, so the interpreter takes notes.', ['“I can’t have a man saying that Heaven’s his father.” “You say it. Every morning, at that window.”', '“What’s the true thing to do?” Bak Hong leaves a space for the answer.', 'Körgis signs, and washes his hands twice.', 'The board says 王某: a certain Mr Wang, or the king, whoever he is.'], 'Nobody wants a mess on the king’s road…!'),
				ep('The Lantern Pole', '등간', 'The 14th', 'They were up already, twice as high as a house, with a bar across the top.', ['“Don’t be hard on them. They can’t read what it says.”', 'He shouts something in the island speech that only his mother understands.', 'It doesn’t get dark. There isn’t any thunder. It hasn’t rained since the first month, and it doesn’t rain now.', 'Körgis comes up on the wall and sees the shape.'], '“It’s the wrong week. I’ve been counting”…!')
			]
		},
		{
			id: 'early',
			title: 'Ahead of Schedule',
			ko: '때 이른',
			years: '1301 and after',
			summary: 'A grave under the sea, three explanations, a dismissal, a breakfast, and how he spent the money.',
			episodes: [
				ep('Buried Incense', '매향', 'The night of the 14th', 'There happened to be a hole ready.', ['Tak Jun asks for the body, and brings his own good linen.', 'Every few years the village women bury juniper in the tide for Maitreya, who’s due in 5,670 million years.', 'They say he can go in with the logs.', 'The governor’s seal goes on a post, and by dawn there’s only the sea to guard.'], 'You can’t visit a grave that’s underwater…!'),
				ep('Nearly Noon', '거의 한낮', 'The 16th', 'Everyone says it was at dawn.', ['Yeonji waits for the tide, and takes the man on the mud for one of the diggers.', 'He says her name, the one from before.', 'The juniper they buried on Friday is black, and it sinks. “That’s a thousand years.”', 'Ibrahim, the incense women and the governor each know what it means, and they don’t agree.'], 'A file has to be closed…!'),
				ep('The Governor’s File', '평장의 문서', 'Spring 1301', 'Six guards have each been given a bolt of silk to help them remember.', ['“And what did you see?” “They’ll say you’ve gone mad, sir.”', 'Tak Jun keeps his word. For a fortnight nothing stands between Körgis and his law.', 'Then the rider comes. The governor was dismissed before he ever signed.', 'Yeonji hits Bak Hong, and gives him the message. “And tell the one with the ears.”'], 'It’s five days to Jindo in a salt boat…!'),
				ep('The Sea Road', '바닷길', 'The new moon, spring 1301', 'Somebody’s squatting over a fire, doing something to an octopus.', ['“I sold you.” “I know. Sit down, you’re blocking the wind. How much?”', '“What’s your name?” And this time he says it.', 'Amo washes the fish off his hands and undoes the plait.', 'The sea opens all the way to the next island, and everyone runs down with buckets.'], 'There are a hundred bolts of cloth in his house…!'),
				ep('A Hundred Bolts', '베 백 필', '1301–1309', 'A woman over fifty is sixty bolts. His mother was sixty-one.', ['That leaves forty, and a kitchen boy is fifty. Ibrahim’s two are a loan, and he never mentions them again.', 'At Uiju market the governor’s telling the story in Mongolian, and nobody asks Bak Hong what he said.', 'They argue for the law at the Khan’s court for two years, under a star with a tail, and lose.', '“Plotted to change the customs of our country, and failed, and came home.” He asks them to leave it in.'], 'THE END. Sixty-five years on, a monk whose mother was a temple slave is given the same job…!')
			]
		}
	],
	themes: [
		{ title: 'Names', body: ['A slave is a name on a list that belongs to somebody else. Amo’s own name is a blank, and he spends the book asking everyone for theirs.'] },
		{ title: 'The good sum', body: ['Körgis isn’t weak and Tak Jun isn’t a villain. They work out that one man is a fair price for a hundred thousand, and the arithmetic is right.'] },
		{ title: 'Knowing the story', body: ['Goryeo has a governor who’s heard the Gospel every spring of his life. It doesn’t help him recognise it.'] },
		{ title: 'The one who sold him', body: ['The Gospels give Petros a breakfast on the shore. This one gives it to the other man.'] },
		{ title: 'Being understood', body: ['An interpreter is somebody who’s always needed and never spoken to. His best day is the one when nobody needs him.'] }
	],
	arcs: [
		{ who: 'Bak Hong', steps: ['Lies about his parents', 'Finds out where he sleeps, to save him', 'Takes the cloth', 'Says he doesn’t know his mother', 'Says his name', 'Spends the money'], mirror: 'Dokki, who denies him at the same fire and is forgiven first.' },
		{ who: 'Körgis', steps: ['One idea', 'The notebook', 'The offer', 'The sum', 'The shape on the hill', 'Argues for the law anyway'], mirror: 'Tak Jun, who does the same sum and sleeps.' },
		{ who: 'Yeonji', steps: ['Finishes the song', 'Buys a bun', 'Washes the paper', 'Stays at the pole', 'Is called by her name'], mirror: 'Lady Kim’s brother, who also got what he asked for at that party.' }
	],
	plants: [
		{ plant: '“What’s your name?” in the poorhouse.', payoff: 'Asked again at supper, and answered on the beach.' },
		{ plant: 'A hundred bolts is the legal price of a man.', payoff: 'It’s his own price. It buys his mother, and nearly buys a boy.' },
		{ plant: '“Our father in heaven,” at the window.', payoff: 'Amo reminds the governor of it at the trial.' },
		{ plant: 'Körgis reports the ten thousand years.', payoff: 'His own letter is what traps him.' },
		{ plant: 'The plait the king ordered.', payoff: 'Jangma undoes half the city’s. Amo undoes Bak Hong’s.' },
		{ plant: 'The ink that won’t come off his hands.', payoff: 'The ink that does come off, at the well.' },
		{ plant: 'The herder’s story: “They say he got up again.”', payoff: 'Nobody in the book says whether Amo was following it.' },
		{ plant: 'Kublai promises Goryeo its customs (Khagan).', payoff: 'It’s the promise the king uses to keep his slaves.' }
	],
	timeline: [
		{ year: '986', text: 'Goryeo law sets the price of a slave: 100 bolts for a man of 15 to 60, 120 for a woman of 15 to 50, and 50 or 60 outside those ages.' },
		{ year: '1198', text: 'The slave Manjeok’s plot in Gaegyeong. About a hundred are killed.' },
		{ year: '1270', text: 'The court leaves Ganghwa. The Sambyeolcho’s roster is taken, and they rebel and sail to Jindo.' },
		{ year: '1271', text: 'Amo is born in the 2nd month (ours). Jindo falls in the 5th.' },
		{ year: '1273', text: 'Tamna falls. The Yuan keeps horses there from 1277.' },
		{ year: '1274, 1281', text: 'Two fleets to Japan, with about 900 ships built by Goryeo.' },
		{ year: '1278', text: 'Officials are ordered to wear Mongol hair and dress.' },
		{ year: '1299', text: 'The Yuan’s branch office opens in Gaegyeong in the 10th month under Körgis.' },
		{ year: '1300', text: 'The lantern festival, the whips and the shout. In the 10th month the king writes to the Khan against the slave law.' },
		{ year: '1301, 2nd month', text: 'The 3rd: two falcons, and a request for girls. The 11th to the 25th: the annals are silent. The 15th is the lantern festival, and also Passover.' },
		{ year: '1301, 3rd month', text: 'The 2nd: Körgis is dismissed. Bak Hong goes with him.' },
		{ year: '1301, autumn', text: 'Halley’s comet, for 46 days. A Dragon Flower assembly is held in Gaegyeong.' },
		{ year: '1302', text: 'The people Körgis freed are returned to their owners.' },
		{ year: '1309', text: 'The stone at Samilpo: 1,500 logs of incense buried for Maitreya.' },
		{ year: '1366', text: 'The monk Shin Don, whose mother was a temple slave, is put in charge of freeing people. The slaves call him a saint.' }
	],
	sources: [
		{ title: 'The four Gospels', body: ['The order of the last week, the trial, the garden and the breakfast are closest to Yohanan. Nothing is quoted word for word; everybody talks the way Bak Hong remembers it.'] },
		{ title: 'Goryeosa', body: ['Chapter 32 for 1299 to 1302: Körgis, Bak Hong, the falcons, the gap, the drought, the comet and the return of the freed. Chapter 85 for the slave laws, the prices and the king’s letter of 1300.'] },
		{ title: 'Yuanshi', body: ['Chapter 208 for Körgis’s reports on Goryeo, and chapter 20 for the comet.'] },
		{ title: 'The Encyclopedia of Korean Culture', body: ['The branch office, the Sambyeolcho, the warships, the king’s troupe, the incense stone at Samilpo, the temple lending houses, the sea road at Jindo, and Shin Don.'] },
		{ title: 'On Körgis’s faith', body: ['Jeong Jeong-ho, “Christianity in the Goryeo Period” (Sinhak Sasang 160, 2013). His name is the Mongol form of Giwargis, George. We found no old source that states his religion.'] }
	],
	research: [
		{ title: 'The day', body: ['The 15th of the 2nd month of 1301 was 25 March in the Julian calendar, a Saturday, and by the Jewish calendar the first day of Passover. This was worked out from the moon and checked against the day names in Goryeosa. The church’s own Easter that year was 2 April, which is why Körgis thinks he has another week.'] }
	],
	places: [
		{ name: 'Gaegyeong', ko: '개경', now: 'Kaesong', note: 'The capital. Stands for Yerushalayim.' },
		{ name: 'Jindo', ko: '진도', now: 'Jindo, South Jeolla', note: 'Where he’s born, and where the sea opens. Stands for Bet-Lehem, and for the shore of the lake.' },
		{ name: 'Tamna', ko: '탐라', now: 'Jeju', note: 'The island of horses. Stands for Egypt and for Galil.' },
		{ name: 'The bun shop', ko: '쌍화점', now: 'invented, from a song', note: 'Stands for the upper room.' },
		{ name: 'The mouth of the Yesung River', ko: '예성강 어귀', now: 'near Kaesong', note: 'Where the incense women dig.' }
	],
	contested: [
		'Whether Körgis was a Christian. His name was.',
		'When he was dismissed: Yuanshi gives the 2nd month in one chapter and the 12th in another, and Goryeosa says the news came on the 2nd of the 3rd month.',
		'Whether the lantern festival was held in 1301. The annals don’t mention it.',
		'Whether the “aloes” of the Gospel burial were the same scented wood the women bury.',
		'The Gospels’ own trial scene, which has been used against Jews for centuries. Here the people who want him dead own slaves, and they’re afraid of losing them.'
	],
	invented: [
		'Amo, and everybody except King Chungnyeol, Lady Kim, Körgis and Bak Hong.',
		'Bak Hong’s birth, his mother, his real name and the betrayal. The history says only that he sold favours, took bribes, and went to the Yuan.',
		'Körgis’s prayers, his fast and the bargain with the council. His slave law and its defeat are on record.',
		'The death on a lantern pole. We found no record of anyone put to death that way in Goryeo.',
		'Children pledged at the temple’s loan office, and the washing of the papers.',
		'The line on the stone at Samilpo.'
	],
	production: []
};
