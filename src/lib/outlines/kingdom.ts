import type { Outline } from './types';

/** The main story of YHWH. Dawid’s part was a book of its own, Lord and Shepherd, until 2027-01-01. */
export const kingdom: Outline = {
	slug: 'kingdom',
	title: 'Kingdom of YHWH',
	ko: '야훼의 나라',
	shelf: 'YHWH',
	originalNames: true,
	tagline: 'Dawid to the fall of Yerushalayim · a shepherd, his son, two kingdoms, the prophets who told forty kings off, and the memory of everything before them, back to the first light',
	era: 'Iron Age Yisrael and Yehuda',
	years: 'c. 1040–561 BC',
	accent: '#6a3a9a',
	logline:
		'The youngest son of a sheep farmer kills a giant, is hunted by a king, becomes one, and can’t rule his own house. His son builds a temple of gold and a harem of a thousand. His grandson splits the kingdom with one arrogant sentence. For more than three hundred years, two rival kingdoms, Yisrael in the north and Yehuda in the south, are ruled by kings good and mostly bad, and hounded by prophets who call down fire, outrun chariots, and walk around naked to make a point. Ashur takes the north. Babel burns the temple. A blind king is led away in chains, and in a cell in Babel another one tells it all to his guard.',
	opening: '“In the beginning there was no king. Then the people asked for one, and God told them they’d be sorry, and they said they wanted one anyway. It lasted about four hundred and fifty years. You’ve got time, haven’t you?”',
	altTitles: [
		{ title: 'Kings', ko: '열왕', note: 'The working title, after the two books it follows.' },
		{ title: 'Still Small Voice', ko: '세미한 소리', note: 'What Eliyahu heard after the fire. The quiet title.' },
		{ title: 'The Driving of Yehu', ko: '예후의 병거', note: 'For an action-forward pitch: “he driveth furiously.”' },
		{ title: 'Painted Eyes', ko: '눈을 그린 왕비', note: 'Izebel’s last scene.' },
		{ title: 'Divide the Child', ko: '아이를 나누라', note: 'Shelomo’s judgment, and the split kingdom it foreshadows.' },
		{ title: 'By the Rivers of Babel', ko: '바벨론 강변에서', note: 'The ending as the title.' },
		{ title: 'Lord and Shepherd', ko: '주와 목자', note: 'What Dawid’s part was called when it was a book of its own.' },
		{ title: 'Beloved', ko: '사랑받는 자', note: 'What the name Dawid means. Ironic by the last act.' },
		{ title: 'You Are the Man', ko: '당신이 그 사람이라', note: 'Natan’s line. The hinge of the book.' },
		{ title: 'How the Mighty Have Fallen', ko: '어찌하여 용사들이 엎드러졌는가', note: 'Dawid’s lament for Sha’ul and Yehonatan.' },
		{ title: 'The Sweet Singer', ko: '노래 잘하는 자', note: 'From 2 Shemuel 23. The poet half of the king.' },
		{ title: 'Abshalom, My Son', ko: '내 아들 압살롬', note: 'The ending as the title.' }
	],
	images: [
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/kings/poster.jpg?v=1794205401746',
			alt: 'Elisha reaches up for a falling mantle as a chariot of fire spirals away into the sky',
			caption: 'The chariot. Eliyahu goes up; the cloak comes down. Elisha catches it.',
			kind: 'poster'
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/lord-and-shepherd/poster.jpg?v=1794205400548',
			alt: 'Young Dawid stands on Golyat’s fallen shield and raises the giant’s sword in a shaft of sunlight',
			caption: 'Ela. The shepherd boy, the giant’s sword, and every army on the hill holding its breath.',
			kind: 'poster'
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/lord-and-shepherd/roof.jpg?v=1794205400483',
			alt: 'From a palace roof, over Dawid’s shoulder, Bat-Sheba bathing in a courtyard below at dusk, her back bare',
			caption: 'The roof. One evening, one look down. Everything after it is the bill.',
			kind: 'romance',
			nsfw: true,
			episode: 'The Evening',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/lord-and-shepherd/elah.jpg?v=1794205399746',
			alt: 'A red-haired shepherd boy whirls a sling at a giant armoured warrior holding a spear, armies on the slopes behind',
			caption: 'The Valley of Ela. One stone, one giant, and both armies watching.',
			year: 'c. 1025 BC',
			episode: 'Ela',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/lord-and-shepherd/spear.jpg?v=1794205400425',
			alt: 'A bearded king in purple hurls a spear past a young harpist, who ducks against a brick wall by firelight',
			caption: 'Giba. Dawid plays to soothe the king. Sha’ul throws the spear instead.',
			year: 'c. 1020 BC',
			episode: 'The Spear',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/lord-and-shepherd/nathan.jpg?v=1794205399847',
			alt: 'An old white-haired prophet points at a crowned king who grips his throne in shock',
			caption: 'Yerushalayim. Natan finishes the story of the poor man’s lamb. “You are the man.”',
			year: 'c. 995 BC',
			episode: 'The Lamb',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/lord-and-shepherd/absalom.jpg?v=1794205399263',
			alt: 'A long-haired prince in red hangs by his hair from an oak branch as his mule runs on beneath him',
			caption: 'The forest of Eprayim. Abshalom’s famous hair catches in an oak, and the mule keeps going.',
			year: 'c. 980 BC',
			episode: 'The Oak',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/kings/sheba.jpg?v=1794205401882',
			alt: 'Shelomo and Malkat-Sheba on a moonlit palace balcony, close, her hand on his',
			caption: 'Sheba. She came with hard questions. She left with everything she asked for.',
			kind: 'romance',
			nsfw: true,
			episode: 'Sheba',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/kings/solomon.jpg?v=1794205401991',
			alt: 'A young king on an ivory lion throne raises his hand as a soldier lifts a sword over a baby; one woman lunges forward screaming while the other stands with folded arms',
			caption: 'Yerushalayim. “Divide the living child in two.” One mother screams; the other shrugs.',
			year: 'c. 965 BC'
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/kings/carmel.jpg?v=1794205400830',
			alt: 'A wild-haired prophet raises his arms as fire crashes down on a stone altar drenched in water; priests in red cower and a king watches from a chariot',
			caption: 'Mount Karmel. Twelve jars of water on the altar, and the fire falls anyway.',
			year: 'c. 860 BC',
			episode: 'Karmel',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/kings/jezebel.jpg?v=1794205401566',
			alt: 'A queen in purple and gold with painted eyes looks down from a window as a charioteer drives furiously through the city gate below',
			caption: 'Yizre’el. Izebel paints her eyes and does her hair, and waits at the window for Yehu.',
			year: '841 BC',
			episode: 'The Window',
		},
		{
			src: 'https://pub-5124ab5db2944603a07562ea9fafdd76.r2.dev/stories/kings/jerusalem.jpg?v=1794205401088',
			alt: 'A chained king in purple is led by a soldier of Babel on a hillside at night as Yerushalayim and its temple burn behind',
			caption: 'Yerushalayim burns. Tsidqiyahu is led away to Ribla; it is the last thing he will see.',
			year: '586 BC'
		}
	],
	synopsis: [
		'Babel, 597 BC. Yehoyakin is eighteen, was king of Yehuda for three months, and is now in a cell. His guard, Ahushunu, lost a brother in the war, and wants to know what kind of god lets his own house be robbed. Yehoyakin says that it’s long, and starts at the beginning: light, a garden, two brothers, a flood, a tower. Then he gets to the kings.',
		'Yisrael wanted a king like the other nations, and got Sha’ul: tall, handsome, brave and afraid. When he disobeys, the old prophet Shemuel goes to Bet-Lehem and anoints the youngest of Yishai’s eight sons, a ruddy boy with good eyes who is out with the sheep. Nobody tells Sha’ul. Dawid comes to court to play the lyre for the king’s dark moods, then kills the Pelishti giant Golyat with a sling. The women sing that Sha’ul has slain his thousands and Dawid his ten thousands. Sha’ul hears every word.',
		'Sha’ul’s son Yehonatan loves Dawid and gives him his own robe and sword. Sha’ul’s daughter Mikal loves him and marries him. Sha’ul throws a spear at him. For ten years Dawid lives as an outlaw in caves with four hundred debtors and malcontents, twice spares the king’s life, and ends up as a mercenary for the Pelishtim. On Mount Gilboa, Sha’ul and Yehonatan die in the same battle. Dawid writes the most beautiful lament in the Bible.',
		'Dawid becomes king, first of Yehuda, then of all Yisrael. He takes Yerushalayim, brings the Ark into it dancing, and wins every war. Then one spring evening, when kings go out to battle, he stays home, walks on his roof and sees Bat-Sheba bathing. He sleeps with her and has her husband Uriya, one of his best soldiers, killed. The prophet Natan tells him a story about a rich man who stole a poor man’s only lamb. Dawid is furious at the rich man. “You are the man.”',
		'The sword never leaves his house. His son Amnon rapes his half-sister Tamar; her brother Abshalom kills Amnon; Dawid does nothing, then forgives, then is overthrown by Abshalom and flees Yerushalayim barefoot, weeping. In the forest, Abshalom’s hair catches in a tree and Yoab kills him against orders. Dawid’s cry for his son is the end of the hero. Old and cold, he lets Bat-Sheba and Natan make Shelomo king, gives his last bloody instructions, and dies.',
		'Shelomo kills his rivals, asks God for wisdom, and judges two prostitutes fighting over a baby by calling for a sword. He builds the Temple and a palace twice its size, trades with Malkat-Sheba, and marries seven hundred princesses, who bring their gods. When he dies, his son Rehabam is asked to lighten the taxes and answers that his little finger is thicker than his father’s loins. Ten tribes walk out and crown Yarobam, who sets up golden calves so nobody needs to go to Yerushalayim again.',
		'In the north, King Ahab marries Izebel, a princess of the Tsidonim who brings Baal and kills the prophets. Eliyahu arrives from nowhere, shuts the sky for three years, and challenges four hundred and fifty prophets of Baal to call down fire on Mount Karmel. He wins, and then runs away and asks to die. God speaks to him not in the wind, earthquake or fire, but in a still small voice. Izebel has a neighbour killed for his vineyard. Eliyahu is taken up in a chariot of fire; Elisha picks up his cloak.',
		'Elisha’s years are smaller and stranger. A widow’s oil doesn’t run out, a dead boy sneezes, an enemy general washes in the wrong river and is cured, and an army that came to arrest him is given lunch. He can also see what’s coming, and when he meets Hazael of Dammeseq he cries.',
		'Elisha has an army commander, Yehu, anointed in secret. Yehu drives his chariot like a madman, shoots one king, kills another, and has Izebel thrown from her window, where she has painted her eyes to meet him. In Yehuda, Izebel’s daughter Atalya murders her grandchildren to rule, and one baby is hidden in the Temple for six years. Ashur rises, and Shomeron falls. In Yerushalayim, King Hizqiyahu watches Sin-ahhe-eriba’s army surround the city and prays; in the morning, a hundred and eighty-five thousand are dead.',
		'The boy king Yoshiyahu finds a lost scroll of the law in the Temple, tears his robes and reforms everything, and dies young at Megiddo. Babel replaces Ashur. Yirmeyahu warns; the king cuts his scroll into the fire piece by piece. Nabu-kudurri-usur takes Yerushalayim twice. The last king, Tsidqiyahu, flees by night, is caught, watches his sons killed, and is blinded. The Temple burns. The book ends in Babel, with an old exiled king released from prison and given a seat at the conqueror’s table, and the narrator remembers that a man from Paras is coming.'
	],
	quotes: [
		{
			text: 'For YHWH seeth not as man seeth; for man looketh on the outward appearance, but YHWH looketh on the heart.',
			who: 'YHWH to Shemuel, at Bet-Lehem',
			source: '1 Shemuel 16:7 (KJV)'
		},
		{
			text: 'Sha’ul hath slain his thousands, and Dawid his ten thousands.',
			who: 'The women of Yisrael',
			source: '1 Shemuel 18:7 (KJV)'
		},
		{
			text: 'The beauty of Yisrael is slain upon thy high places: how are the mighty fallen!',
			who: 'Dawid, for Sha’ul and Yehonatan',
			source: '2 Shemuel 1:19 (KJV)',
			original: 'הַצְּבִי יִשְׂרָאֵל עַל־בָּמוֹתֶיךָ חָלָל אֵיךְ נָפְלוּ גִבּוֹרִים'
		},
		{
			text: 'Thou art the man.',
			who: 'Natan to Dawid',
			source: '2 Shemuel 12:7 (KJV)',
			original: 'אַתָּה הָאִישׁ'
		},
		{
			text: 'O my son Abshalom, my son, my son Abshalom! would God I had died for thee, O Abshalom, my son, my son!',
			who: 'Dawid, at the gate of Mahanayim',
			source: '2 Shemuel 18:33 (KJV)'
		},
		{
			text: 'YHWH is my shepherd; I shall not want.',
			who: 'A psalm of Dawid',
			source: 'Tehillim 23:1 (KJV)'
		},
		{
			text: 'Divide the living child in two, and give half to the one, and half to the other.',
			who: 'Shelomo',
			source: '1 Melakim 3:25 (KJV)'
		},
		{
			text: 'My little finger shall be thicker than my father’s loins.',
			who: 'Rehabam',
			source: '1 Melakim 12:10 (KJV)'
		},
		{
			text: 'How long halt ye between two opinions? if YHWH be God, follow him: but if Baal, then follow him.',
			who: 'Eliyahu on Karmel',
			source: '1 Melakim 18:21 (KJV)'
		},
		{
			text: 'And after the fire a still small voice.',
			who: 'The narrator of 1 Melakim',
			source: '1 Melakim 19:12 (KJV)',
			original: 'וְאַחַר הָאֵשׁ קוֹל דְּמָמָה דַקָּה'
		},
		{
			text: 'The driving is like the driving of Yehu the son of Nimshi; for he driveth furiously.',
			who: 'The watchman of Yizre’el',
			source: '2 Melakim 9:20 (KJV)'
		},
		{
			text: 'Himself, like a caged bird, I shut up in Yerushalayim, his royal city.',
			who: 'Sin-ahhe-eriba, on Hizqiyahu',
			source: 'Sin-ahhe-eriba’s annals (Taylor Prism), c. 690 BC'
		},
		{
			text: 'By the rivers of Babel, there we sat down, yea, we wept, when we remembered Tsiyon.',
			who: 'The exiles',
			source: 'Tehillim 137:1 (KJV)'
		}
	],
	cast: [
		{
			name: 'Yehoyakin',
			lead: true,
			ko: '여호야긴',
			epithet: 'Three Months',
			life: 'king 598–597 BC, freed 561 BC',
			side: 'Yehuda, in Babel',
			hex: '#7a5ab0',
			look: 'Eighteen when we meet him and fifty-five when we leave him. Thin, with careful hands and a beard that goes grey in the cell. He still wears the robe he surrendered in, and its purple hem has nearly gone brown.',
			want: 'Somebody to tell it to before he forgets it.',
			voice: 'Polite and dry. He was brought up to talk like a king and got to do it for three months. He jokes when he’s frightened.',
			line: '“You asked what kind of god lets his own house be robbed. Sit down, it’s long.” (invented)',
			arc: 'Opens the gates to save the city and is locked up for it. Tells the whole story to one guard. Hears from that guard that the Temple’s gone. Thirty-seven years on he’s given clean clothes and a chair at the king’s table.'
		},
		{
			name: 'Ahushunu',
			lead: true,
			ko: '아후슈누',
			epithet: 'Their Brother',
			life: 'invented',
			side: 'Babel',
			hex: '#2f6f8f',
			look: 'A broad man with a nose that was broken once and set badly. He takes his pointed helmet off when he’s listening.',
			want: 'To know what his brother died for.',
			voice: 'Blunt. His Hebrew is bad at first and good by the end. He asks what a child would ask.',
			line: '“So he had one son he liked best, and the others knew. That’s the whole trouble with you people.” (invented)',
			arc: 'Starts by mocking the prisoner, then stays past the end of his watch, then corrects him when he gets the order wrong. He has to bring the news about the Temple. At the end he’s the one with the razor and the clean clothes, asking who the king will be.'
		},
		{
			name: 'Dawid',
			lead: true,
			ko: '다윗',
			epithet: 'The Sweet Singer of Yisrael',
			life: 'c. 1040–970 BC',
			side: 'Yehuda, then all Yisrael',
			hex: '#c9a227',
			want: 'To be loved by God and by everyone else, which are not always the same people.',
			voice: 'Poet and politician in one breath. Charming, quick, generous in public, ruthless by proxy. Weeps easily and means it.',
			line: '“Who is this uncircumcised Pelishti, that he should defy the armies of the living God?” (1 Shemuel 17:26)',
			arc: 'Shepherd, harpist, giant-killer, son-in-law, outlaw, mercenary, king, adulterer, broken father, old man in a cold bed. In the very last episode we see him once more, on the floor in front of the Ark, being promised a house that lasts for ever.'
		},
		{
			name: 'Sha’ul',
			lead: true,
			ko: '사울',
			epithet: 'Head and Shoulders Above',
			life: 'd. c. 1010 BC',
			side: 'Yisrael',
			hex: '#5a3a7a',
			want: 'To keep a crown he never asked for, and his son’s love.',
			voice: 'Big, sudden, tender then murderous. Talks to himself. Begs.',
			line: '“Is this thy voice, my son Dawid?” (1 Shemuel 24:16)',
			arc: 'Hides among the baggage at his own coronation, wins, disobeys, is abandoned by the prophet, hunts the boy who soothes him, consults a witch, falls on his sword.'
		},
		{
			name: 'Yehonatan',
			lead: true,
			ko: '요나단',
			epithet: 'The Prince Who Gave Away His Crown',
			life: 'd. c. 1010 BC',
			side: 'Yisrael',
			hex: '#3a8a6a',
			want: 'Dawid safe, his father sane, and both of them to love him.',
			voice: 'Warm, brave, funny, open. Speaks to Dawid the way nobody else does.',
			line: '“Thou shalt be king over Yisrael, and I shall be next unto thee.” (1 Shemuel 23:17)',
			arc: 'Climbs a cliff alone to rout a garrison, gives Dawid his robe and sword, shoots the arrows of warning, dies beside his father.'
		},
		{
			name: 'Mikal',
			ko: '미갈',
			epithet: 'The Woman at the Window',
			life: 'fl. c. 1020–1000 BC',
			side: 'Sha’ul’s house',
			hex: '#b05a7a',
			want: 'Dawid. Then, for him to have wanted her.',
			voice: 'Bold, sharp, proud, and finally contemptuous.',
			line: '“How glorious was the king of Yisrael to day, who uncovered himself… as one of the vain fellows!” (2 Shemuel 6:20)',
			arc: 'The only woman in the Bible said to love a man. Lets him down from the window, is given to another husband, is taken back as a political prize, despises him dancing, dies childless.'
		},
		{
			name: 'Shemuel',
			ko: '사무엘',
			epithet: 'The Kingmaker',
			life: 'd. c. 1015 BC',
			side: 'YHWH',
			hex: '#e8e0c8',
			want: 'For Yisrael never to have wanted a king.',
			voice: 'Old, grim, final. Even dead, he is bad news.',
			line: '“To obey is better than sacrifice.” (1 Shemuel 15:22)',
			arc: 'Anoints two kings, grieves for the first, and is called up from the dead by a witch to tell Sha’ul he will die tomorrow.'
		},
		{
			name: 'Yoab',
			ko: '요압',
			epithet: 'The King’s Knife',
			life: 'd. c. 970 BC',
			side: 'Dawid',
			hex: '#7a2a2a',
			want: 'Dawid’s throne safe, by whatever means, and his own place beside it.',
			voice: 'Blunt, rough, loyal, insolent. Says what Dawid can’t.',
			line: '“Thou hast shamed this day the faces of all thy servants.” (2 Shemuel 19:5)',
			arc: 'Dawid’s nephew and general. Kills Abner, arranges Uriya’s death, reconciles Abshalom, then kills him. Executed on Shelomo’s first orders.'
		},
		{
			name: 'Bat-Sheba',
			ko: '밧세바',
			epithet: 'Daughter of the Oath',
			life: 'fl. c. 1000–970 BC',
			side: 'Dawid',
			hex: '#d0a080',
			want: 'To survive what was done to her, and then to win.',
			voice: 'Few lines early; by the end, precise, unhurried and in control.',
			line: '“The child is with me.” (2 Shemuel 11:5, paraphrase of “I am with child”)',
			arc: 'Seen on a roof, widowed by the king, loses a child, bears Shelomo, and is the one who gets Dawid’s last decision out of him. When she walks in, King Shelomo gets up and bows, and has a chair brought for her.'
		},
		{
			name: 'Uriya the Hitti',
			ko: '헷 사람 우리아',
			epithet: 'The Loyal One',
			life: 'd. c. 995 BC',
			side: 'Dawid’s Mighty Men',
			hex: '#6a7a8a',
			want: 'To do his duty.',
			voice: 'Plain, honourable, devastating.',
			line: '“The ark, and Yisrael, and Yehuda, abide in tents… shall I then go into mine house, to eat and to drink, and to lie with my wife?” (2 Shemuel 11:11)',
			arc: 'A foreigner more loyal than the king. Carries his own death warrant to Yoab.'
		},
		{
			name: 'Natan',
			ko: '나단',
			epithet: 'The Storyteller',
			life: 'fl. c. 1000–970 BC',
			side: 'YHWH',
			hex: '#a0a0b0',
			want: 'For the king to hear himself.',
			voice: 'Calm, patient, then the knife.',
			line: '“Thou art the man.” (2 Shemuel 12:7)',
			arc: 'Promises Dawid a house, convicts him with a parable, and anoints Shelomo.'
		},
		{
			name: 'Abshalom',
			ko: '압살롬',
			epithet: 'The Most Beautiful Man in Yisrael',
			life: 'd. c. 980 BC',
			side: 'His own',
			hex: '#c43030',
			want: 'Justice for his sister, then his father’s attention, then his father’s throne.',
			voice: 'Charming, patient, smiling at the gate. He waits two years for anything.',
			line: '“Oh that I were made judge in the land!” (2 Shemuel 15:4)',
			arc: 'Avenges Tamar, flees, is recalled, steals the hearts of Yisrael, takes Yerushalayim, dies in a tree.'
		},
		{
			name: 'Tamar',
			ko: '다말',
			epithet: 'The Desolate',
			life: 'fl. c. 990 BC',
			side: 'Abshalom’s house',
			hex: '#d4789a',
			want: 'To be spoken for.',
			voice: 'She argues clearly with her rapist and is not heard. Then silence.',
			line: '“Whither shall I cause my shame to go?” (2 Shemuel 13:13)',
			arc: 'Raped by her half-brother Amnon; Dawid is angry and does nothing.'
		},
		{
			name: 'Ahitopel',
			ko: '아히도벨',
			epithet: 'The Oracle of God',
			life: 'd. c. 980 BC',
			side: 'Dawid, then Abshalom',
			hex: '#8a8a5a',
			want: 'Revenge, perhaps: he is Bat-Sheba’s grandfather.',
			voice: 'Cold, flawless advice.',
			line: '“I will arise and pursue after Dawid this night.” (2 Shemuel 17:1)',
			arc: 'Defects to Abshalom. When his advice is overruled, he goes home, sets his house in order and hangs himself.'
		},
		{
			name: 'Abigayil',
			ko: '아비가일',
			epithet: 'Good Understanding',
			life: 'fl. c. 1015 BC',
			side: 'Karmel, then Dawid',
			hex: '#9ac070',
			want: 'To stop a massacre.',
			voice: 'The best speech in Shemuel: flattering, fast, prophetic.',
			line: '“Upon me, my lord, upon me let this iniquity be.” (1 Shemuel 25:24)',
			arc: 'Talks Dawid out of murdering her husband. Her husband dies ten days later. She marries Dawid.'
		},
		{
			name: 'Mepiboshet',
			ko: '므비보셋',
			epithet: 'The Dead Dog',
			life: 'fl. c. 1000–980 BC',
			side: 'Sha’ul’s house',
			hex: '#8a7a6a',
			want: 'To live.',
			voice: 'Abject, then dignified.',
			line: '“What is thy servant, that thou shouldest look upon such a dead dog as I am?” (2 Shemuel 9:8)',
			arc: 'Yehonatan’s lame son, kept at Dawid’s table: kindness and surveillance at once.'
		},
		{
			name: 'Shelomo',
			lead: true,
			ko: '솔로몬',
			epithet: 'The Wisest of All Men',
			life: 'r. c. 970–931 BC',
			side: 'United Yisrael',
			hex: '#d4a017',
			want: 'Everything. He gets it and writes that it’s vanity.',
			voice: 'Measured, clever, a proverb for everything, colder than his father.',
			line: '“Vanity of vanities; all is vanity.” (Qohelet 1:2, traditionally his)',
			arc: 'Crowned by his mother’s plot, kills his rivals, asks for wisdom, builds the Temple, marries the world, turns to other gods.'
		},
		{
			name: 'Malkat-Sheba',
			ko: '스바 여왕',
			epithet: 'Queen of the South',
			life: 'fl. c. 950 BC',
			side: 'Sheba',
			hex: '#8a5a2a',
			want: 'To see if the stories are true.',
			voice: 'Testing, amused, frank.',
			line: '“Behold, the half was not told me.” (1 Melakim 10:7)',
			arc: 'One visit, hard questions, spices and gold; and in Kushi tradition, a son.'
		},
		{
			name: 'Yarobam',
			ko: '여로보암',
			epithet: 'Who Made Yisrael to Sin',
			life: 'r. 931–910 BC',
			side: 'Yisrael (north)',
			hex: '#c4a040',
			want: 'His own kingdom, and to stop his people going south to worship.',
			voice: 'Practical, a labour foreman who became a king.',
			line: '“It is too much for you to go up to Yerushalayim: behold thy gods, O Yisrael.” (1 Melakim 12:28)',
			arc: 'Shelomo’s overseer, told by a prophet tearing a cloak into twelve pieces that ten are his. Calves at Bet-El and Dan.'
		},
		{
			name: 'Rehabam',
			ko: '르호보암',
			epithet: 'The Little Finger',
			life: 'r. 931–913 BC',
			side: 'Yehuda (south)',
			hex: '#7a5a3a',
			want: 'To sound like a king.',
			voice: 'His friends’ voice: young, boastful, eager to be hard.',
			line: '“My father chastised you with whips, but I will chastise you with scorpions.” (1 Melakim 12:11)',
			arc: 'Loses ten tribes in one sentence.'
		},
		{
			name: 'Ahab',
			ko: '아합',
			epithet: 'Troubler of Yisrael',
			life: 'r. c. 874–853 BC',
			side: 'Yisrael',
			hex: '#5a4a7a',
			want: 'A quiet life, Nabot’s vineyard and a wife who handles things.',
			voice: 'Sulky, brave in battle, weak at home, half-repentant.',
			line: '“Art thou he that troubleth Yisrael?” (1 Melakim 18:17)',
			arc: 'Strong king, weak man. Sulks on his bed for a vineyard. Dies disguised in battle from a random arrow; dogs lick his blood.'
		},
		{
			name: 'Izebel',
			lead: true,
			ko: '이세벨',
			epithet: 'Daughter of the Tsidonim',
			life: 'd. 841 BC',
			side: 'Yisrael, from Tsidon',
			hex: '#7a2a8a',
			want: 'Baal on the hill and her husband to act like a king.',
			voice: 'Imperious, contemptuous, funny, brave to the end.',
			line: '“Dost thou now govern the kingdom of Yisrael? arise, and eat bread.” (1 Melakim 21:7)',
			arc: 'Kills the prophets, threatens Eliyahu, frames Nabot, paints her eyes for Yehu.'
		},
		{
			name: 'Obadyahu',
			ko: '오바댜',
			epithet: 'The Steward',
			life: 'fl. c. 860 BC',
			side: 'Yisrael',
			hex: '#7f8a5a',
			want: 'To keep his job, and his conscience, and the hundred men he’s hiding.',
			voice: 'Terrified, and he does it anyway. He gives five reasons why he can’t and then goes.',
			line: '“What have I sinned, that thou wouldest deliver thy servant into the hand of Ahab, to slay me?” (1 Melakim 18:9)',
			arc: 'Runs Ahab’s household by day and feeds YHWH’s prophets in two caves by night. Eliyahu asks him to carry one message, which could get him killed, and he carries it.'
		},
		{
			name: 'Eliyahu',
			lead: true,
			ko: '엘리야',
			epithet: 'The Tishbi',
			life: 'fl. c. 870–850 BC',
			side: 'YHWH',
			hex: '#e86820',
			want: 'For Yisrael to choose.',
			voice: 'Mocking, then despairing. Hairy, leather-belted, appears and vanishes.',
			line: '“Cry aloud: for he is a god; either he is talking, or he is pursuing, or he is in a journey, or peradventure he sleepeth.” (1 Melakim 18:27)',
			arc: 'Drought, ravens, the widow’s son, Karmel, flight, the still small voice, Nabot, the chariot of fire.'
		},
		{
			name: 'Elisha',
			ko: '엘리사',
			epithet: 'Double Portion',
			life: 'fl. c. 850–800 BC',
			side: 'YHWH',
			hex: '#3a8a6a',
			want: 'A double portion of his master’s spirit.',
			voice: 'Practical miracles, odd humour, a bald man with bears.',
			line: '“My father, my father, the chariot of Yisrael, and the horsemen thereof.” (2 Melakim 2:12)',
			arc: 'Burns his plough, follows Eliyahu, catches the cloak, heals Naaman, sends a boy to anoint Yehu.'
		},
		{
			name: 'The Woman of Shunem',
			ko: '수넴 여인',
			epithet: 'It Is Well',
			life: 'fl. c. 845 BC',
			side: 'Yisrael',
			hex: '#c08a5a',
			want: 'Nothing, she says. Then she’s given a son, and she wants him back.',
			voice: 'Few words, and she means every one of them.',
			line: '“Did I desire a son of my lord? did I not say, Do not deceive me?” (2 Melakim 4:28)',
			arc: 'Builds a room for a stranger, is promised a child she didn’t ask for, loses him, and rides to Karmel to have it out with the prophet. Nobody recorded her name.'
		},
		{
			name: 'Naaman',
			ko: '나아만',
			epithet: 'Captain of the Host',
			life: 'fl. c. 845 BC',
			side: 'Aram',
			hex: '#8f3a3a',
			want: 'To be cured in a way that suits a man of his rank.',
			voice: 'Loud, proud, and fair once he has calmed down.',
			line: '“Are not Abana and Parpar, rivers of Dammeseq, better than all the waters of Yisrael?” (2 Melakim 5:12)',
			arc: 'A great soldier with a skin disease. Saved by a stolen girl’s kindness and his own servants’ good sense. Goes home with two mule-loads of Yisrael’s earth, so that he can pray on it.'
		},
		{
			name: 'Gehazi',
			ko: '게하시',
			epithet: 'The Servant Who Ran After It',
			life: 'fl. c. 845 BC',
			side: 'Yisrael',
			hex: '#6f6a4a',
			want: 'What everyone else would have taken.',
			voice: 'Helpful, quick, always doing the sums.',
			line: '“Thy servant went no whither.” (2 Melakim 5:25)',
			arc: 'Elisha’s Elisha, or he should have been. He sees every miracle from close by, and he sells one.'
		},
		{
			name: 'Hazael',
			ko: '하사엘',
			epithet: 'Son of a Nobody',
			life: 'r. c. 842–796 BC',
			side: 'Aram',
			hex: '#5a3030',
			want: 'He says that he doesn’t want anything.',
			voice: 'Humble, and very well prepared.',
			line: '“But what, is thy servant a dog, that he should do this great thing?” (2 Melakim 8:13)',
			arc: 'Comes to ask about his master’s health and goes home to end it. Becomes everything that Elisha cried about.'
		},
		{
			name: 'Yehu',
			ko: '예후',
			epithet: 'He Driveth Furiously',
			life: 'r. 841–814 BC',
			side: 'Yisrael',
			hex: '#c43030',
			want: 'To wipe out the house of Ahab, every last one.',
			voice: 'Fast, profane, grinning, a soldier who enjoys it.',
			line: '“What hast thou to do with peace? turn thee behind me.” (2 Melakim 9:18)',
			arc: 'Anointed in a back room, drives to Yizre’el, kills two kings and a queen, seventy princes, the priests of Baal. Later bows to Salmanu-ashared (Black Obelisk).'
		},
		{
			name: 'Atalya',
			ko: '아달랴',
			epithet: 'Daughter of Izebel',
			life: 'r. 841–835 BC',
			side: 'Yehuda',
			hex: '#5a1a4a',
			want: 'To survive her family’s massacre by doing one of her own.',
			voice: 'Her mother’s, colder.',
			line: '“Treason, treason.” (2 Melakim 11:14)',
			arc: 'Kills the royal seed, rules six years, killed when the hidden boy is crowned.'
		},
		{
			name: 'Yehosheba',
			ko: '여호세바',
			epithet: 'The Aunt',
			life: 'fl. 841–835 BC',
			side: 'Yehuda',
			hex: '#6a8a9a',
			want: 'One of them alive.',
			voice: 'She has no lines in the text at all.',
			line: '(None recorded. She picks up the baby and goes.)',
			arc: 'A king’s daughter married to the priest. While her brother’s children are being murdered she steals the youngest, and hides him in the Temple for six years. Without her there’s no line of Dawid.'
		},
		{
			name: 'Hizqiyahu',
			ko: '히스기야',
			epithet: 'Who Trusted in YHWH',
			life: 'r. c. 715–686 BC',
			side: 'Yehuda',
			hex: '#2a8ab0',
			want: 'Yerushalayim to stand.',
			voice: 'Pious, anxious, then vain.',
			line: '“Good is the word of YHWH… Is it not good, if peace and truth be in my days?” (2 Melakim 20:19)',
			arc: 'Digs a tunnel, spreads the letter from Ashur before God, survives the siege, recovers from illness, shows his treasures to Babel.'
		},
		{
			name: 'Yeshayahu',
			ko: '이사야',
			epithet: 'The Prince of Prophets',
			life: 'fl. c. 740–700 BC',
			side: 'YHWH',
			hex: '#e0d8b0',
			want: 'For the king not to trust horses or Mitsrayim.',
			voice: 'The greatest poet in the book.',
			line: '“Behold, the days come, that all that is in thine house… shall be carried into Babel.” (2 Melakim 20:17)',
			arc: 'Comforts Hizqiyahu in the siege and condemns him after it.'
		},
		{
			name: 'Menashe',
			ko: '므낫세',
			epithet: 'Fifty-Five Years',
			life: 'r. 686–642 BC, crowned with his father from c. 697',
			side: 'Yehuda',
			hex: '#3a3a3a',
			want: 'To undo his father.',
			voice: 'He never speaks in 2 Melakim. In Dibre-Hayamim he prays once, and it isn’t written down.',
			line: '(None recorded.)',
			arc: 'King at twelve. The worst of them, for longer than any of them. Dibre-Hayamim gives him a prison in Babel and a change of heart, and 2 Melakim doesn’t mention either.'
		},
		{
			name: 'Yoshiyahu',
			ko: '요시야',
			epithet: 'The Last Good King',
			life: 'r. 640–609 BC',
			side: 'Yehuda',
			hex: '#4ab070',
			want: 'To undo three centuries.',
			voice: 'Young, earnest, decisive.',
			line: '“Great is the wrath of YHWH that is kindled against us.” (2 Melakim 22:13)',
			arc: 'King at eight, finds the scroll at twenty-six, smashes the altars, holds the great Passover, rides out to stop Paro at Megiddo.'
		},
		{
			name: 'Hulda',
			ko: '훌다',
			epithet: 'The One They Asked',
			life: 'fl. 622 BC',
			side: 'Yehuda',
			hex: '#a06a9a',
			want: 'To say it once and correctly.',
			voice: 'Calm. She calls the king “the man that sent you”.',
			line: '“Tell the man that sent you to me, Thus saith YHWH.” (2 Melakim 22:15–16)',
			arc: 'The priest and the king’s own scribe find a book that they aren’t sure about, and they take it to her. She tells them that it’s real, and what’s going to happen.'
		},
		{
			name: 'Yirmeyahu',
			lead: true,
			ko: '예레미야',
			epithet: 'The Weeping Prophet',
			life: 'fl. c. 627–580 BC',
			side: 'YHWH',
			hex: '#6a7a9a',
			want: 'To be wrong, for once.',
			voice: 'Bitter, desperate, tender, unheeded. Wears a yoke.',
			line: '“Is it nothing to you, all ye that pass by?” (Eka 1:12, traditionally his)',
			arc: 'Warns forty years. Scroll burned, beaten, thrown in a cistern, freed by a foreigner, sees it all come true.'
		},
		{
			name: 'Baruk',
			ko: '바룩',
			epithet: 'The Scribe',
			life: 'fl. c. 605–580 BC',
			side: 'Yehuda',
			hex: '#7a7a5a',
			want: 'To get it down right, and to live through it.',
			voice: 'Exact. He answers the question he was asked.',
			line: '“He pronounced all these words unto me with his mouth, and I wrote them with ink in the book.” (Yirmeyahu 36:18)',
			arc: 'Writes the scroll, reads it out to a hall full of officials who go pale, hides, and writes it all out again after the king burns it.'
		},
		{
			name: 'Tsidqiyahu',
			ko: '시드기야',
			epithet: 'The Last King',
			life: 'r. 597–586 BC',
			side: 'Yehuda',
			hex: '#4a3a5a',
			want: 'For someone to tell him what to do, secretly.',
			voice: 'Weak, frightened, summons Yirmeyahu at night and asks him not to tell.',
			line: '“Is there any word from YHWH?” (Yirmeyahu 37:17)',
			arc: 'Installed by Babel, rebels, flees, caught, sees his sons die, blinded.'
		},
		{
			name: 'Nabu-kudurri-usur',
			ko: '느부갓네살',
			epithet: 'King of Babel',
			life: 'r. 605–562 BC',
			side: 'Babel',
			hex: '#2a4a8a',
			want: 'The West, and order in it.',
			voice: 'Seen mostly through his commanders. Efficient, not cruel for fun.',
			line: '(Babylonian Chronicle) “He seized the city and captured the king.”',
			arc: 'Takes Yerushalayim in 597, burns it in 586.'
		}
	],
	returning: [
		{
			title: 'From Judges of YHWH',
			body: [
				'Rut’s son Obed is the father of Yishai, the father of Dawid. Giba’s crime is why Sha’ul, a man of Binyamin from Giba, is a strange choice of king. Yabesh-Gilad is the town he saved, and its men walk all night to bring his body home.'
			]
		},
		{
			title: 'Into Prophets of YHWH',
			body: [
				'While Yehoyakin is in his cell, a boy from the same city is at the king’s school across town. Daniyel and he meet once, at the table where Amel-Marduk gives him a chair. That story goes on after this one stops, all the way home.'
			]
		},
		{
			title: 'Into Shahanshah',
			body: [
				'The Temple vessels carried off in 586 are brought out at Bel-shar-usur’s feast in Babel and returned by Kurush in 538 BC (Ezra 1). The last frame of this series and a beat in Shahanshah should match.'
			]
		}
	],
	bonds: [
		{
			a: 'Yehoyakin',
			b: 'Ahushunu',
			kind: 'The cell',
			body: 'A prisoner and his guard, and a story that takes thirty-seven years. One lost a kingdom and the other lost a brother in the same war. They’re never quite friends, and nobody else is still there at the end.'
		},
		{
			a: 'Dawid',
			b: 'Yehonatan',
			kind: 'Love surpassing the love of women',
			body: 'The soul of Yehonatan is knit with the soul of Dawid. He gives away his robe, his sword, his bow and his throne. The arrow scene in the field is their goodbye. The lament is the book’s emotional peak: “thy love to me was wonderful.”'
		},
		{
			a: 'Dawid',
			b: 'Sha’ul',
			kind: 'Father and son, rival and rival',
			body: 'Sha’ul calls him “my son Dawid” and throws spears at him. Dawid cuts the hem of his robe in a cave and cannot kill him. Neither can stop loving or fearing the other.'
		},
		{
			a: 'Dawid',
			b: 'Yoab',
			kind: 'The clean hands and the dirty ones',
			body: 'Yoab does every murder Dawid needs and some he doesn’t. Dawid curses him and can’t do without him. On his deathbed Dawid tells Shelomo to deal with him.'
		},
		{
			a: 'Dawid',
			b: 'Abshalom',
			kind: 'The son he could not punish',
			body: 'Dawid does nothing about Tamar, nothing about Amnon’s death, then lets Abshalom back without seeing him for two years. Abshalom sets Yoab’s field on fire just to be noticed. The kiss of reconciliation is the start of the revolt.'
		},
		{
			a: 'Dawid',
			b: 'Mikal',
			kind: 'The first love',
			body: 'She saves his life from a window. Later, from a window, she watches him dance half-naked before the Ark and despises him. Bookend both scenes on the same frame.'
		},
		{
			a: 'Eliyahu',
			b: 'Izebel',
			kind: 'Prophet and queen',
			body: 'They never share a scene. She sends him one message, “So let the gods do to me, and more also, if I make not thy life as the life of one of them by to morrow about this time,” and he runs a hundred miles. His prophecy about her ends with dogs.'
		},
		{
			a: 'Ahab',
			b: 'Izebel',
			kind: 'The marriage',
			body: 'He sulks; she acts. She loves him in her way: “arise, and eat bread, and let thine heart be merry: I will give thee the vineyard.” The most functional couple in 1 Melakim, and the most damned.'
		},
		{
			a: 'Eliyahu',
			b: 'Elisha',
			kind: 'Master and successor',
			body: 'Eliyahu tries three times to leave him behind. “As YHWH liveth… I will not leave thee.” The cloak falls; the river parts for the student.'
		},
		{
			a: 'Elisha',
			b: 'Gehazi',
			kind: 'The successor who wasn’t',
			body: 'Elisha followed Eliyahu and got the cloak. Gehazi follows Elisha and gets Naaman’s disease. He had the same teacher and the same chances, and he wanted the silver.'
		},
		{
			a: 'Yoash',
			b: 'Yehoyada',
			kind: 'The boy and the priest',
			body: 'Yehoyada hides him, crowns him and brings him up. Yoash does what’s right for as long as the old man is alive to tell him what that is, and then he has the old man’s son killed.'
		},
		{
			a: 'Hizqiyahu',
			b: 'Yeshayahu',
			kind: 'King and prophet',
			body: 'In the siege, Yeshayahu is his comfort. When the envoys from Babel come and Hizqiyahu shows them everything, Yeshayahu says: all of it, and your sons, to Babel. Hizqiyahu: at least there’ll be peace in my days.'
		},
		{
			a: 'Yirmeyahu',
			b: 'Tsidqiyahu',
			kind: 'The night meetings',
			body: 'The king throws the prophet in a cistern by day and asks for him by night. Every time, the same answer: surrender and live. Every time, he doesn’t.'
		}
	],
	parts: [
		{
			id: 'beginning',
			title: 'In the Beginning',
			ko: '태초에',
			years: 'Bereshit 1–11 · told in 597 BC',
			summary: 'A young king in a cell in Babel tells a guard where the story starts: light, a garden, two brothers, a flood and a tower in this same country.',
			episodes: [
				{
					title: 'The Prisoner',
					ko: '포로',
					year: '597 BC',
					hook: 'Yehoyakin was eighteen, had been king for three months, and was now the property of Babel.',
					beats: [
						'Nabu-kudurri-usur’s army takes Yerushalayim. The boy king walks out to surrender with his mother, his wives and his officers.',
						'Babel. A cell near the Ishtar Gate: blue glazed brick, yellow lions, a guard who speaks a little Hebrew.',
						'The guard is called Ahushunu, which means “their brother”. He had one, who marched west with the army and didn’t come home.',
						'The guard asks what kind of god lets his own house be robbed. Yehoyakin says the answer is long, and starts at the beginning.',
						'The frame of the series: every flashback is something an exile remembers, or is told, in Babel.'
					],
					next: 'In the beginning, God created the heaven and the earth…!'
				},
				{
					title: 'Let There Be Light',
					ko: '빛이 있으라',
					year: 'Bereshit 1',
					flashback: true,
					hook: 'Before there were kings, there was a word spoken over water in the dark.',
					beats: [
						'Darkness upon the face of the deep. The Spirit moves upon the waters.',
						'“Let there be light.” Six days: sky, sea, land, lights, fish and birds, animals.',
						'Man and woman made in the image of God and given the earth to rule. The first crown is handed to everyone.',
						'The seventh day: God rests. In the cell, the guard says Babel’s gods made the world out of a murdered goddess. Yehoyakin says his did it by talking.'
					],
					next: 'A garden, and one tree they may not touch…!'
				},
				{
					title: 'The Tree',
					ko: '나무',
					year: 'Bereshit 2–3',
					flashback: true,
					hook: 'They had everything in the garden except the right to decide for themselves what good and evil were.',
					beats: [
						'Eden, its four rivers. Two of them, the Hiddeqel and the Perat, run past the cell window.',
						'The serpent: “Ye shall be as gods, knowing good and evil.”',
						'She eats; he eats. They hide among the trees. “Where art thou?”',
						'Cherubim and a flaming sword at the east of the garden. Parallel: Shelomo will ask for exactly this, “that I may discern between good and bad”, and be given it as a gift.'
					],
					next: 'Two brothers bring offerings…!'
				},
				{
					title: 'Brothers',
					ko: '형제',
					year: 'Bereshit 4',
					flashback: true,
					hook: 'The first two brothers born into the world brought God a gift each, and one of them came home.',
					beats: [
						'Hebel’s firstling of the flock is accepted; Qayin’s fruit is not. Sin crouches at the door.',
						'In the field. “Am I my brother’s keeper?”',
						'The blood cries from the ground. Qayin is marked, and builds the first city.',
						'Ahushunu gets up and goes out before the end of this one.',
						'Parallel: Shelomo’s reign opens with a brother killed (Adoniyahu). Every throne in the book is built on a Qayin.'
					],
					death: 'Hebel',
					next: 'The earth is filled with violence…!'
				},
				{
					title: 'Rain',
					ko: '비',
					year: 'Bereshit 6–9',
					flashback: true,
					hook: 'God was sorry he had made man, and it rained for forty days.',
					beats: [
						'Noah, an ark of gopher wood, a pair of everything.',
						'The fountains of the deep break open. The mountains go under.',
						'A raven, a dove, an olive leaf. A rainbow, and a promise never to do it again.',
						'Parallel: Eliyahu will shut the sky for three years and open it with one small cloud like a man’s hand.'
					],
					next: 'One language, and a tower in Shinar…!'
				},
				{
					title: 'Babel',
					ko: '바벨',
					year: 'Bereshit 11',
					flashback: true,
					hook: 'The first empire tried to build a tower to heaven, on the plain where Babel now stands.',
					beats: [
						'“Let us make us a name.” Brick for stone, slime for mortar.',
						'God comes down to see the city. Their language is confused; they scatter.',
						'The guard points out of the window at the great ziggurat of Babel, Etemenanki. Yehoyakin says, that one.',
						'The exile has come back to the spot where the scattering began.'
					],
					next: 'Ahushunu says that’s plenty of beginnings, he asked about kings. So, there was a boy nobody thought to call in from the sheep…!'
				}
			]
		},
		{
			id: 'shepherd',
			title: 'The Shepherd',
			ko: '목동',
			years: 'c. 1025 BC',
			summary: 'A secret anointing, a lyre, a giant and a prince’s robe.',
			episodes: [
				{
					title: 'The Eighth Son',
					ko: '여덟째 아들',
					year: '1 Shemuel 16',
					hook: 'Yishai showed the prophet seven sons, and forgot the one with the sheep.',
					beats: [
						'Shemuel mourns Sha’ul and comes to Bet-Lehem with a horn of oil and a cover story about a sacrifice.',
						'Eliab is tall; YHWH says no. Seven sons, seven noes.',
						'“Are here all thy children?” Someone runs for the youngest.',
						'Oil on red hair in front of his brothers. Nobody says anything to anybody.'
					],
					next: 'Meanwhile, an evil spirit troubles the king…!'
				},
				{
					title: 'The Lyre',
					ko: '수금',
					year: '1 Shemuel 16',
					hook: 'The king needed a musician, and a servant said he knew a boy.',
					beats: [
						'Sha’ul’s rages. His servants suggest music.',
						'Dawid arrives with a donkey, bread, wine and a goat from his father.',
						'He plays; the spirit leaves; Sha’ul loves him and makes him armour-bearer.',
						'Sha’ul has no idea who he is.'
					],
					next: 'The Pelishtim are camped at Ela. Their champion is nine feet tall…!'
				},
				{
					title: 'Ela',
					ko: '엘라',
					year: '1 Shemuel 17',
					hook: 'For forty days the giant came out to talk, and nobody in Yisrael answered him.',
					beats: [
						'Dawid brings cheese to his brothers at the front. Eliab: “I know thy pride.”',
						'He asks what the reward is. Sha’ul offers his armour; Dawid can’t walk in it.',
						'Five smooth stones from the brook. Golyat laughs: “Am I a dog?”',
						'One stone. He cuts off the head with the giant’s own sword. Sha’ul: “Whose son is this youth?”'
					],
					next: 'The prince takes off his robe…!'
				},
				{
					title: 'The Robe',
					ko: '겉옷',
					year: '1 Shemuel 18',
					hook: 'Yehonatan gave Dawid his robe, his sword, his bow and his belt, and his father noticed.',
					beats: [
						'The covenant: Yehonatan’s soul knit to Dawid’s.',
						'The women dance in the towns: thousands and ten thousands.',
						'“What can he have more but the kingdom?” Sha’ul eyes him from that day.',
						'Plant: the hem of a royal robe.'
					],
					next: 'The king picks up his spear while Dawid plays…!'
				}
			]
		},
		{
			id: 'outlaw',
			title: 'The Outlaw',
			ko: '도망자',
			years: 'c. 1020–1010 BC',
			summary: 'A spear, a window, arrows in a field, a cave, a robe’s hem and a wise wife.',
			episodes: [
				{
					title: 'The Spear',
					ko: '창',
					year: '1 Shemuel 18–19',
					hook: 'Sha’ul threw his spear at Dawid twice, and both times apologised.',
					beats: [
						'The lyre, the spear, the wall. Dawid ducks.',
						'Sha’ul offers Mikal for a hundred Pelishti foreskins, hoping Dawid dies getting them. He brings two hundred.',
						'Mikal lets him out of the window and puts a household idol in his bed with goat’s hair for a wig.',
						'Sha’ul strips naked and prophesies all night in Rama. “Is Sha’ul also among the prophets?”'
					],
					next: 'Yehonatan will shoot three arrows…!'
				},
				{
					title: 'Three Arrows',
					ko: '화살 세 개',
					year: '1 Shemuel 20',
					hook: 'If the arrows fell short, Dawid was safe, and Yehonatan shot them long.',
					beats: [
						'The New Moon feast. Dawid’s seat is empty.',
						'Sha’ul: “Thou son of the perverse rebellious woman!” He throws his spear at his own son.',
						'The field, the boy, the arrows: “Is not the arrow beyond thee?”',
						'They kiss and weep, Dawid most. “YHWH be between me and thee for ever.”'
					],
					next: 'The fugitive asks a priest for bread…!'
				},
				{
					title: 'Nob',
					ko: '놉',
					year: '1 Shemuel 21–22',
					hook: 'Dawid lied to a priest to get bread and a sword, and the priest’s whole town paid for it.',
					beats: [
						'The holy bread and Golyat’s sword, wrapped behind the ephod.',
						'At Gat he pretends to be mad, drooling on his beard. Akish: “Have I need of mad men?”',
						'Doeg of Edom saw him at Nob. Sha’ul orders the priests killed; only Doeg will do it. Eighty-five priests.',
						'One priest’s son escapes. Dawid: “I have occasioned the death of all the persons of thy father’s house.”'
					],
					next: 'Four hundred men come to the cave of Adullam…!'
				},
				{
					title: 'The Hem',
					ko: '옷자락',
					year: '1 Shemuel 24',
					hook: 'The king went into a cave to relieve himself, and it was the wrong cave.',
					beats: [
						'En-Gedi. Dawid’s men whisper: this is the day.',
						'He cuts off the hem of Sha’ul’s robe, and his heart smites him.',
						'Outside, he holds up the cloth. “My father, see.”',
						'Sha’ul weeps. “Thou art more righteous than I.” Nothing changes.'
					],
					next: 'A rich fool insults Dawid’s men…!'
				},
				{
					title: 'Abigayil',
					ko: '아비가일',
					year: '1 Shemuel 25',
					hook: 'Nabal’s name meant fool, and his wife wanted to make sure Dawid knew she agreed.',
					beats: [
						'Shemuel dies. Dawid asks Nabal for provisions in return for protection. Nabal refuses.',
						'Dawid straps on his sword with four hundred men.',
						'Abigayil rides out with bread, wine, sheep, raisins and fig cakes, and the speech of her life.',
						'Nabal hears the next morning; his heart dies within him. Dawid proposes.'
					],
					next: 'Dawid goes to work for the Pelishtim…!'
				},
				{
					title: 'Tsiqlag',
					ko: '시글락',
					year: '1 Shemuel 27–30',
					hook: 'For sixteen months Dawid raided the enemies of Yehuda and told the Pelishtim he was raiding Yehuda.',
					beats: [
						'Akish gives him a town. Dawid leaves no survivors to report.',
						'The Pelishtim march on Sha’ul. Their lords don’t trust Dawid and send him home.',
						'Tsiqlag is burned, the families taken. His own men talk of stoning him.',
						'He pursues, recovers everything, and sends spoil to the elders of Yehuda. Gifts for later.'
					],
					next: 'On the same night, Sha’ul visits a witch…!'
				}
			]
		},
		{
			id: 'gilboa',
			title: 'Gilboa',
			ko: '길보아',
			years: 'c. 1010 BC',
			summary: 'A ghost, a mountain and the lament.',
			episodes: [
				{
					title: 'En-Dor',
					ko: '엔돌',
					year: '1 Shemuel 28',
					hook: 'Sha’ul had banned all mediums, and then he went looking for one in disguise.',
					beats: [
						'God won’t answer: no dreams, no Urim, no prophets.',
						'The woman of En-Dor sees an old man rising, wrapped in a mantle.',
						'Shemuel: “To morrow shalt thou and thy sons be with me.”',
						'Sha’ul falls full length. The witch kills her calf and makes him eat.'
					],
					next: 'Tomorrow…!'
				},
				{
					title: 'The Mountain',
					ko: '산',
					year: '1 Shemuel 31',
					hook: 'Yehonatan died first, and his father watched.',
					beats: [
						'The Pelishtim on Mount Gilboa. Yehonatan and two brothers fall.',
						'Sha’ul is hit by archers. His armour-bearer won’t kill him. He falls on his own sword.',
						'Their bodies are nailed to the wall of Bet-Shan.',
						'The men of Yabesh, whom Sha’ul saved in his first battle, walk all night to bring them home.'
					],
					death: 'Sha’ul and Yehonatan',
					next: 'A runner arrives at Tsiqlag with a crown…!'
				},
				{
					title: 'How the Mighty Have Fallen',
					ko: '어찌하여 용사들이 엎드러졌는가',
					year: '2 Shemuel 1',
					hook: 'An Amaleqi brought Dawid Sha’ul’s crown and expected a reward.',
					beats: [
						'He claims he killed Sha’ul. Dawid has him executed.',
						'The lament, the Song of the Bow: “Tell it not in Gat.”',
						'“Thy love to me was wonderful, passing the love of women.”',
						'Nobody in this scene says the word king.'
					],
					next: 'Hebron anoints a king. So does the north…!'
				}
			]
		},
		{
			id: 'king',
			title: 'King',
			ko: '왕',
			years: 'c. 1010–1000 BC',
			summary: 'Civil war, two murders Dawid didn’t order, a city on a hill and a dance.',
			episodes: [
				{
					title: 'Abner',
					ko: '아브넬',
					year: '2 Shemuel 2–3',
					hook: 'Sha’ul’s general came to make peace with Dawid, and Yoab met him at the gate.',
					beats: [
						'Two kings: Dawid in Hebron, Sha’ul’s son Ish-Boshet in the north, propped up by Abner.',
						'Abner kills Yoab’s brother Asahel, fast as a gazelle, with the butt of his spear.',
						'Abner switches sides. Yoab takes him aside “to speak quietly” and stabs him.',
						'Dawid walks behind the bier and fasts. The people believe he didn’t order it.'
					],
					next: 'Two captains bring Dawid a head…!'
				},
				{
					title: 'Yebus',
					ko: '여부스',
					year: '2 Shemuel 5',
					hook: 'The Yebusi said even the blind and lame could hold their city, and Dawid came up through the water shaft.',
					beats: [
						'Ish-Boshet is murdered in his bed. Dawid executes the murderers.',
						'All Yisrael comes to Hebron. Thirty years old.',
						'Yerushalayim, the neutral fortress between north and south. The shaft.',
						'Hirom of Tsor sends cedar. Dawid builds a palace.'
					],
					next: 'The Ark comes to Yerushalayim…!'
				},
				{
					title: 'The Dance',
					ko: '춤',
					year: '2 Shemuel 6',
					hook: 'The king danced before the Ark in a linen apron, and his wife watched from the window.',
					beats: [
						'The first attempt: the oxen stumble, Uzza touches the Ark and dies. Dawid is afraid and angry.',
						'Three months later, the second attempt: every six paces, a sacrifice.',
						'Dawid dances with all his might. Mikal despises him in her heart.',
						'“I will yet be more vile than thus.” She has no child to the day of her death.'
					],
					next: 'The king asks: is anyone left of the house of Sha’ul…?'
				},
				{
					title: 'The King’s Table',
					ko: '왕의 식탁',
					year: '2 Shemuel 7–9',
					hook: 'Dawid asked if anyone was left of Sha’ul’s house, for Yehonatan’s sake, and also so he would know.',
					beats: [
						'Natan’s oracle: you won’t build God a house; God will build you one, for ever.',
						'Wars on every border: Pelishtim, Moab, Aram, Edom.',
						'Mepiboshet, lame in both feet, brought to court. “Dead dog.”',
						'He eats at the king’s table always. Kindness, and an eye on him.'
					],
					next: 'In the spring, when kings go out to battle…!'
				}
			]
		},
		{
			id: 'roof',
			title: 'The Roof',
			ko: '지붕',
			years: 'c. 995 BC',
			summary: 'Bat-Sheba, Uriya, Natan and the child.',
			episodes: [
				{
					title: 'The Evening',
					ko: '저녁',
					year: '2 Shemuel 11',
					hook: 'It was the time of year when kings go out to battle, and Dawid stayed in Yerushalayim.',
					beats: [
						'Yoab besieges Rabba. Dawid gets up from his bed in the evening and walks on the roof.',
						'A woman bathing. “Is not this Bat-Sheba… the wife of Uriya the Hitti?”',
						'He sends for her. She sends back three words: “I am with child.”',
						'Narration should not decide her consent for the reader. The text doesn’t either.'
					],
					next: 'The king sends for her husband…!'
				},
				{
					title: 'Uriya',
					ko: '우리아',
					year: '2 Shemuel 11',
					hook: 'Dawid tried to send Uriya home to his wife, and Uriya slept at the palace door.',
					beats: [
						'Small talk about the war. “Go down to thy house.”',
						'Uriya won’t, while the Ark and the army sleep in tents.',
						'Dawid gets him drunk. He still won’t.',
						'He carries the letter to Yoab himself: set him in the front, then retreat.'
					],
					death: 'Uriya the Hitti',
					next: 'The prophet comes with a story…!'
				},
				{
					title: 'The Lamb',
					ko: '어린 양',
					year: '2 Shemuel 12',
					hook: 'Natan told the king about a rich man, a poor man and a little ewe lamb, and asked for a ruling.',
					beats: [
						'The poor man’s lamb ate of his bread, drank of his cup and lay in his bosom.',
						'Dawid: the man shall surely die, and restore the lamb fourfold.',
						'“Thou art the man.” The sword shall never depart from thy house.',
						'The child sickens. Dawid fasts on the floor for seven days. When it dies, he gets up and eats. “Can I bring him back again?”'
					],
					next: 'Fourfold. The first son is Amnon…!'
				}
			]
		},
		{
			id: 'absalom',
			title: 'Abshalom',
			ko: '압살롬',
			years: 'c. 990–980 BC',
			summary: 'Tamar, Amnon, a burned field, the flight over the Mount of Olives, and the tree.',
			episodes: [
				{
					title: 'Tamar',
					ko: '다말',
					year: '2 Shemuel 13',
					hook: 'Amnon pretended to be sick, and asked his father to send Tamar to make him cakes.',
					beats: [
						'She bakes; he sends everyone out. She argues; he does not listen.',
						'Afterwards he hates her more than he loved her. He bolts the door behind her.',
						'Ashes, the torn robe of a king’s daughter. Abshalom: “Hold now thy peace, my sister.”',
						'Dawid is very angry. That is all Dawid is.'
					],
					next: 'Two years later, at the sheep-shearing…!'
				},
				{
					title: 'The Shearing',
					ko: '양털 깎는 날',
					year: '2 Shemuel 13–14',
					hook: 'Abshalom waited two full years, then invited all the princes to a party.',
					beats: [
						'“When Amnon’s heart is merry with wine… smite Amnon.”',
						'A false report reaches Dawid that all his sons are dead. He tears his clothes and lies on the ground.',
						'Abshalom flees for three years. Yoab sends a wise woman from Teqoa with a parable.',
						'Abshalom comes back but may not see the king. He burns Yoab’s barley to get a meeting. The king kisses him.'
					],
					next: 'Abshalom stands at the city gate every morning…!'
				},
				{
					title: 'The Gate',
					ko: '성문',
					year: '2 Shemuel 15–16',
					hook: 'Abshalom got up early every day and stood by the gate, and when men came to the king for justice, he got there first.',
					beats: [
						'“Oh that I were made judge in the land!” He kisses every man who bows. He steals the hearts of Yisrael.',
						'Hebron: trumpets, “Abshalom reigneth.” Ahitopel joins him.',
						'Dawid flees. Barefoot up the Mount of Olives, head covered, weeping.',
						'Shimi throws stones and curses: “Thou bloody man.” Dawid: “Let him curse.” Abshalom takes his father’s concubines on the same roof.'
					],
					next: 'Two counsellors, one night…!'
				},
				{
					title: 'Counsel',
					ko: '모략',
					year: '2 Shemuel 17',
					hook: 'Ahitopel gave Abshalom the right advice, and Hushai gave him the beautiful one.',
					beats: [
						'Ahitopel: twelve thousand men tonight, kill only the king.',
						'Hushai, Dawid’s spy: wait, gather all Yisrael, lead them yourself in glory.',
						'Abshalom chooses glory.',
						'Ahitopel saddles his donkey, goes home, sets his house in order, and hangs himself.'
					],
					next: 'The forest of Eprayim…!'
				},
				{
					title: 'The Oak',
					ko: '상수리나무',
					year: '2 Shemuel 18',
					hook: 'Dawid asked his captains to deal gently with the young man, for his sake, and everyone heard him say it.',
					beats: [
						'The forest devours more than the sword.',
						'Abshalom’s mule runs under an oak, his head catches, the mule goes on.',
						'A soldier won’t touch him for a thousand shekels. Yoab throws three darts into his heart. Ten armour-bearers finish it.',
						'Two runners race to Mahanayim. “Is the young man Abshalom safe?” Up to the chamber over the gate: “O my son.”'
					],
					death: 'Abshalom',
					next: 'Yoab tells the king to stop crying…!'
				}
			]
		},
		{
			id: 'abishag',
			title: 'The Last Fire',
			ko: '마지막 불',
			years: 'c. 970 BC',
			summary: 'A cold bed, two coronations on the same day, and last instructions.',
			episodes: [
				{
					title: 'Abishag',
					ko: '아비삭',
					year: '1 Melakim 1',
					hook: 'King Dawid was old, and they covered him with clothes, but he could not get warm.',
					beats: [
						'A beautiful girl from Shunem to keep him warm. He knows her not.',
						'Adoniyahu, the eldest son still alive, hires chariots and fifty men to run in front of him. His father sees it and doesn’t ask him why. He never has asked him.',
						'Yoab goes over to Adoniyahu, and so does Ebyatar the priest. Natan, Tsadoq and Benayahu don’t, and nobody invites them to lunch.',
						'Abishag sits by the bed and hears all of it. Nobody in the room lowers his voice for her.'
					],
					next: 'Adoniyahu is giving a lunch…!'
				},
				{
					title: 'The Mule',
					ko: '노새',
					year: '1 Melakim 1',
					hook: 'Adoniyahu decided not to wait for his father to die, and it nearly worked.',
					beats: [
						'Adoniyahu throws himself a coronation lunch by the spring at En-Rogel. He invites all his brothers except Shelomo, which is how Shelomo finds out what will happen to him afterwards.',
						'Natan the prophet goes to Bat-Sheba and tells her what to say to the king, word for word, and that he’ll walk in halfway through and back her up. “Didst not thou, my lord, O king, swear unto thine handmaid?”',
						'It works. Dawid puts Shelomo on the royal mule and sends him down to the Gihon spring, where Tsadoq the priest pours the oil. “God save king Shelomo.” The city cheers so loudly that the ground shakes.',
						'Further down the valley they’re just finishing lunch when they hear the trumpet. The guests all remember somewhere else they have to be, and Adoniyahu runs to the altar and holds on to its horns.'
					],
					next: 'Dawid has one more thing to give his son, and it’s a list of names…!'
				},
				{
					title: 'Grey Hairs',
					ko: '백발',
					year: '1 Melakim 2',
					hook: 'Dawid told Shelomo to be strong and show himself a man, and then gave him a list.',
					beats: [
						'Keep the law of Moshe.',
						'Yoab: “Let not his hoar head go down to the grave in peace.” Shimi too.',
						'Kindness to the sons of Barzillai, who fed him in exile.',
						'He sleeps with his fathers. Forty years. The narrator lets the psalm play.'
					],
					death: 'Dawid',
					next: 'Shelomo has the list, and he starts at the top…!'
				}
			]
		},
		{
			id: 'wisdom',
			title: 'Wisdom',
			ko: '지혜',
			years: 'c. 970–931 BC',
			summary: 'Shelomo: blood, a dream, a baby, the Temple, a queen and a thousand women.',
			episodes: [
				{
					title: 'Settling Accounts',
					ko: '정리',
					year: '1 Melakim 2',
					hook: 'Shelomo began his reign by carrying out his father’s list.',
					beats: [
						'Adoniyahu asks Bat-Sheba to ask for Abishag. Shelomo: “Ask for him the kingdom also.” Benayahu kills him.',
						'Yoab flees to the altar and holds its horns. “Nay; but I will die here.” He does.',
						'Shimi must not cross the Qidron. He does, to fetch two runaway slaves.',
						'“And the kingdom was established in the hand of Shelomo.”'
					],
					next: 'At Gibon, God asks: what shall I give thee…?'
				},
				{
					title: 'You Are the Man',
					ko: '당신이 그 사람이라',
					year: '2 Shemuel 11–12',
					flashback: true,
					hook: 'Shelomo’s mother had been another man’s wife, and his father had had the husband killed.',
					beats: [
						'Dawid on the palace roof in spring. Bat-Sheba bathing. He sends for her.',
						'Uriya the Hitti, loyal, will not go home to his wife while the army sleeps in tents. Dawid sends him back to Yoab with his own death warrant.',
						'The prophet Natan tells a story about a rich man and a poor man’s one ewe lamb. “Thou art the man.”',
						'The first child dies. The second is named Shelomo, and the prophet names him Yedidyah, beloved of YHWH.'
					],
					next: 'At Gibon, God asks: what shall I give thee…?'
				},
				{
					title: 'The Baby',
					ko: '아기',
					year: '1 Melakim 3',
					hook: 'Two prostitutes came to the king with one living baby and one dead one, and both said the living one was hers.',
					beats: [
						'The dream at Gibon: an understanding heart. Riches and honour thrown in.',
						'One woman rolled over her baby in the night and swapped them.',
						'“Bring me a sword.” “Divide the living child in two.”',
						'“Give her the living child, and in no wise slay it.” All Yisrael fears the king.'
					],
					next: 'Seven years to build a house for God…!'
				},
				{
					title: 'The House',
					ko: '성전',
					year: '1 Melakim 5–8',
					hook: 'They built the Temple without a hammer sounding on the site, because all the stone was cut at the quarry.',
					beats: [
						'Cedar from Hirom of Tsor. Forced labour: thirty thousand men in shifts.',
						'Two bronze pillars, Yakin and Boaz. The bronze sea on twelve oxen. Cherubim of olivewood and gold.',
						'The Ark carried in. The cloud fills the house; the priests can’t stand to minister.',
						'Shelomo’s palace takes thirteen years. Nobody comments.'
					],
					next: 'A queen comes from the south with hard questions…!'
				},
				{
					title: 'The Tent',
					ko: '성막',
					year: 'Shemot 25–40',
					flashback: true,
					hook: 'Before the Temple there was a tent that could be packed on a cart.',
					beats: [
						'In the wilderness God gives Moshe a pattern: acacia wood, gold, blue and purple and scarlet, cherubim over a box.',
						'Betsalel the craftsman is filled with the Spirit to cut stone and carve wood.',
						'The people give so much gold that Moshe has to tell them to stop.',
						'The cloud covers the tent, and Moshe cannot go in. Parallel: four hundred years later the same cloud fills Shelomo’s house, and the priests cannot stand.'
					],
					next: 'A queen comes from the south with hard questions…!'
				},
				{
					title: 'Sheba',
					ko: '스바',
					year: '1 Melakim 10',
					hook: 'Malkat-Sheba heard the stories, and came to prove them with hard questions.',
					beats: [
						'A caravan of spices, gold and precious stones.',
						'She asks everything; nothing is hidden.',
						'“The half was not told me.” There is no more spirit in her.',
						'The ivory throne with six steps and twelve lions. Silver as common as stones.'
					],
					next: 'He loved many strange women…!'
				},
				{
					title: 'Seven Hundred',
					ko: '칠백',
					year: '1 Melakim 11',
					hook: 'Shelomo married seven hundred princesses, and when he was old they turned his heart.',
					beats: [
						'Shrines for Kemosh and Molek on the hill facing Yerushalayim.',
						'The prophet Ahiya meets Yarobam on the road and tears his new cloak into twelve. “Take thee ten pieces.”',
						'Shelomo tries to kill Yarobam. He flees to Mitsrayim.',
						'Forty years. Shelomo sleeps with his fathers.'
					],
					death: 'Shelomo',
					next: 'The people ask the new king for one thing…!'
				},
				{
					title: 'Whither Thou Goest',
					ko: '어머니께서 가시는 곳에',
					year: 'Rut 1–4',
					flashback: true,
					hook: 'Shelomo built a shrine to Kemosh, god of Moab, for his wives from Moab. His great-great-grandmother was a Moabiya who had given Kemosh up.',
					beats: [
						'Famine. Noomi’s husband and sons die in Moab. She tells her daughters-in-law to go home.',
						'Orpa goes. Rut will not: “Thy people shall be my people, and thy God my God.”',
						'Bet-Lehem, the barley harvest, the field of Boaz, a night at the threshing floor.',
						'Their son is Obed, father of Yishai, father of Dawid. Parallel: the foreign woman who brought her heart to Yisrael’s God, against the foreign wives who carried Shelomo’s heart away.'
					],
					next: 'The people ask the new king for one thing…!'
				}
			]
		},
		{
			id: 'split',
			title: 'The Split',
			ko: '분열',
			years: '931–874 BC',
			summary: 'One sentence divides the kingdom. Two calves, one altar, a lion, and a king who lasts a week.',
			episodes: [
				{
					title: 'Scorpions',
					ko: '전갈',
					year: '1 Melakim 12',
					hook: 'The old men told Rehabam to be gentle for one day, and his friends told him to be a man.',
					beats: [
						'Shekem: lighten the yoke.',
						'Three days. The elders; the young men he grew up with.',
						'“My little finger.” “Scorpions.”',
						'“To your tents, O Yisrael.” They stone his tax master. Rehabam flees in his chariot.'
					],
					next: 'Yarobam needs his own temple…!'
				},
				{
					title: 'Shekem',
					ko: '세겜',
					year: 'Bereshit 37',
					flashback: true,
					hook: 'Shekem, where the kingdom split, was where Ya’aqob’s sons once sold their brother.',
					beats: [
						'Yosep, the favourite, in a coat of many colours, dreams that his brothers bow to him.',
						'His father sends him to find them feeding the flock at Shekem.',
						'“Behold, this dreamer cometh.” A pit, twenty pieces of silver, a goat’s blood on the coat.',
						'Parallel: the tribes were brothers who could not bear one of them over the rest. At Shekem they walk out again.'
					],
					next: 'Yarobam needs his own temple…!'
				},
				{
					title: 'Two Calves',
					ko: '두 송아지',
					year: '1 Melakim 12–13',
					hook: 'Yarobam worried that if his people went to Yerushalayim to worship, they’d go back to Rehabam, so he gave them gods closer to home.',
					beats: [
						'Golden calves at Bet-El and Dan. “Behold thy gods, O Yisrael.”',
						'A man of God from Yehuda cries against the altar. Yarobam points at him; his hand withers.',
						'The altar splits. The man of God refuses to eat, then is tricked by an old prophet.',
						'A lion kills him on the road and stands by the body next to his donkey. Neither eats.'
					],
					next: 'A sick boy, and a disguise that fools nobody…!'
				},
				{
					title: 'The Calf at Sinai',
					ko: '시내 산의 송아지',
					year: 'Shemot 32',
					flashback: true,
					hook: 'Yarobam’s words over his calves were not new. Aharon had said them first.',
					beats: [
						'Moshe is forty days on the mountain. The people give Aharon their earrings.',
						'A golden calf. “These be thy gods, O Yisrael, which brought thee up out of the land of Mitsrayim.”',
						'Moshe comes down with the tablets, sees the dancing, and breaks them at the foot of the mountain.',
						'He grinds the calf to powder, strews it on the water and makes them drink it.'
					],
					next: 'Bet-El, where the calf now stands, was once the gate of heaven…!'
				},
				{
					title: 'Bet-El',
					ko: '벧엘',
					year: 'Bereshit 28',
					flashback: true,
					hook: 'Ya’aqob ran from his brother and slept on a stone, and saw a ladder to heaven.',
					beats: [
						'Angels go up and down it. God stands above and gives him the land he is lying on.',
						'“Surely YHWH is in this place; and I knew it not.” He names it Bet-El, the house of God.',
						'He sets up his stone pillar and pours oil on it.',
						'Parallel: Yarobam puts a calf in the house of God. The narrator never forgives him; every northern king is measured by it.'
					],
					next: 'A sick boy, and a disguise that fools nobody…!'
				},
				{
					title: 'The Disguise',
					ko: '변장',
					year: '1 Melakim 14',
					hook: 'Yarobam’s son was sick, so the king who had made his own gods sent his wife to ask the old one.',
					beats: [
						'He tells her to dress as somebody else and take ten loaves, some cakes and a jar of honey. He doesn’t want the prophet Ahiya to know whose boy it is.',
						'Ahiya is the man who tore the cloak and handed Yarobam his ten pieces. He has gone blind since then, so she’s wearing a disguise for a man who can’t see.',
						'He hears her feet at the door. “Come in, thou wife of Yarobam; why feignest thou thyself to be another?”',
						'The boy will die when she steps back into her own town, he says, and he’s the only one of the family who’ll get a proper burial, because there was something good in him. She goes home anyway, and he dies as she reaches the door. The book never tells us her name.'
					],
					death: 'Abiya',
					next: 'In Yerushalayim, the other king is about to have visitors from Mitsrayim…!'
				},
				{
					title: 'Bronze Shields',
					ko: '놋 방패',
					year: '1 Melakim 14',
					hook: 'Shelomo had five hundred gold shields hanging in his palace, and five years after he died they were on their way to Mitsrayim.',
					beats: [
						'Paro Shoshenq marches up. He’s the one who hid Yarobam when Shelomo wanted him dead, so he already knows a good deal about the family.',
						'He empties the Temple and the palace. His own list of conquered towns is still on the wall at Karnak and Yerushalayim isn’t on it, which may mean that Rehabam paid him to go away.',
						'Rehabam has new shields made out of bronze. The guards carry them whenever the king walks to the Temple, and then lock them up again as if somebody might steal them.',
						'So the man who promised everyone scorpions spends the rest of his reign hoping that the light’s bad enough for nobody to look closely.'
					],
					next: 'Up north, somebody is about to be king for a week…!'
				},
				{
					title: 'Seven Days',
					ko: '칠 일',
					year: '1 Melakim 15–16',
					hook: 'Zimri commanded half the king’s chariots, and he was king of Yisrael for seven days.',
					beats: [
						'Yarobam’s son is murdered by Basha, who kills the whole family to be safe. Then Basha’s son Ela is murdered by Zimri while he’s drunk at his steward’s house, and Zimri kills that whole family too.',
						'The army is away besieging a Pelishti town when it hears. The soldiers don’t want Zimri, so they make their general, Omri, king in the camp that same day and march home.',
						'Zimri sees that the city’s lost. He walks into the palace, sets it on fire around himself and dies there.',
						'A few years on, Omri buys a bare hill from a man called Shemer for two talents of silver and builds Shomeron on it. The Bible gives his whole reign six verses. Ashur was still calling Yisrael “the house of Omri” more than a hundred years later.'
					],
					death: 'Zimri',
					next: 'Four royal houses in fifty years, and now Omri’s son is going to marry a princess from Tsidon…!'
				}
			]
		},
		{
			id: 'elijah',
			title: 'Fire',
			ko: '불',
			years: 'c. 874–850 BC',
			summary: 'Ahab and Izebel against Eliyahu: drought, Karmel, a still small voice, a vineyard and a chariot of fire.',
			episodes: [
				{
					title: 'The Princess from Tsidon',
					ko: '시돈의 공주',
					year: '1 Melakim 16; 18',
					hook: 'Izebel grew up in a palace by the sea, and then she was sent inland to marry Ahab, who was already the kind of man who does what he’s told.',
					beats: [
						'She’s a king’s daughter and she brings her god with her, as foreign queens do. Shelomo’s wives got shrines on a hill across the valley. Ahab builds hers a temple in the middle of the capital.',
						'She keeps eight hundred and fifty prophets and feeds them at her own table.',
						'When YHWH’s prophets object, she has them hunted down. Ahab’s own steward, Obadyahu, hides a hundred of them in two caves and smuggles in bread and water, and then goes back to work for the king.',
						'In those same years a builder called Hiel puts Yeriho’s walls up again, which nobody has dared to do since Yehoshua cursed the place. He loses his eldest son when he lays the foundation and his youngest when he hangs the gates.'
					],
					next: 'A man in a leather belt walks into the palace without an appointment…!'
				},
				{
					title: 'Yeriho',
					ko: '여리고',
					year: 'Yehoshua 2; 6',
					flashback: true,
					hook: 'The first town Yisrael took fell to seven trumpets, and Yehoshua said that nobody should ever build it again.',
					beats: [
						'For six days they walk once round the walls, seven priests blowing rams’ horns and an army that has been told not to say a word. On the seventh day they go round seven times.',
						'Then they shout, and the wall falls down flat.',
						'Rahab, the prostitute who had hidden their two spies on her roof, is brought out with her whole family. She stays, and Matthaios’s gospel puts her in Dawid’s family tree.',
						'“Cursed be the man before YHWH, that riseth up and buildeth this city Yeriho.” Parallel: Hiel builds it in Ahab’s time, and it costs him his first son and his last.'
					],
					next: 'A man in a leather belt walks into the palace without an appointment…!'
				},
				{
					title: 'Drought',
					ko: '가뭄',
					year: '1 Melakim 17',
					hook: 'Eliyahu walked into the king’s court, said there would be no rain until he said so, and walked out.',
					beats: [
						'Ravens bring him bread and meat by the brook Kerit. The brook dries.',
						'Tsarepat, in Izebel’s own country. A widow gathering two sticks for her last meal.',
						'The barrel of meal shall not waste.',
						'Her son dies. Eliyahu stretches himself on the child three times.'
					],
					next: 'Three years without rain…!'
				},
				{
					title: 'Karmel',
					ko: '갈멜',
					year: '1 Melakim 18',
					hook: 'Four hundred and fifty prophets of Baal danced on their altar all morning, and Eliyahu made fun of them.',
					beats: [
						'“Art thou he that troubleth Yisrael?” “I have not troubled Yisrael; but thou.”',
						'“How long halt ye between two opinions?”',
						'Noon: “Cry aloud: for he is a god… peradventure he sleepeth.” They cut themselves.',
						'Twelve stones, a trench, twelve jars of water. Fire consumes the offering, the wood, the stones, the dust and the water. Then a cloud like a man’s hand, and Eliyahu outruns Ahab’s chariot to Yizre’el.'
					],
					next: 'Izebel sends a message…!'
				},
				{
					title: 'Horeb',
					ko: '호렙',
					year: '1 Melakim 19',
					hook: 'The man who called down fire got one letter from the queen and ran for his life.',
					beats: [
						'Under a juniper tree: “It is enough; now, O YHWH, take away my life.”',
						'An angel brings cake and water. Forty days to the mountain of Moshe.',
						'Wind, earthquake, fire: YHWH was not in them. A still small voice. “What doest thou here, Eliyahu?”',
						'He finds Elisha ploughing and throws his mantle on him.'
					],
					next: 'Thirty-two kings sit down outside Shomeron…!'
				},
				{
					title: 'The Cleft of the Rock',
					ko: '바위 틈',
					year: 'Shemot 33–34',
					flashback: true,
					hook: 'Eliyahu fled to Horeb, the mountain of God, where Moshe had once asked to see God’s face.',
					beats: [
						'“Shew me thy glory.” No man may see my face and live.',
						'God puts Moshe in a cleft of the rock and covers him with his hand as he passes by.',
						'“YHWH, YHWH God, merciful and gracious.” Moshe comes down with his face shining.',
						'Parallel: Eliyahu stands at the mouth of a cave on the same mountain. The wind, the earthquake, the fire, and then a still small voice.'
					],
					next: 'Thirty-two kings sit down outside Shomeron…!'
				},
				{
					title: 'God of the Hills',
					ko: '산의 신',
					year: '1 Melakim 20',
					hook: 'Bar-Hadad of Dammeseq surrounded Shomeron with thirty-two kings and asked Ahab for his silver, his gold, his wives and his children, and Ahab said yes.',
					beats: [
						'Then Bar-Hadad adds that his men will be round tomorrow to go through the houses and take whatever Ahab likes best, and that’s the part Ahab says no to.',
						'“Let not him that girdeth on his harness boast himself as he that putteth it off.” It’s the best line Ahab ever gets, and he wins, because the thirty-two kings are drunk in their tents at noon.',
						'The Arammim decide that Yisrael’s god must be a god of the hills, so they come back the next year to fight on flat ground, and they lose there too.',
						'Bar-Hadad’s men come out in sackcloth with ropes round their heads to beg. Ahab calls Bar-Hadad his brother, takes him up into his chariot and signs a trade agreement. A prophet tells him that the life he has just spared will cost him his own.'
					],
					next: 'Ahab goes home in a bad mood and looks at his neighbour’s vineyard…!'
				},
				{
					title: 'Nabot’s Vineyard',
					ko: '나봇의 포도원',
					year: '1 Melakim 21',
					hook: 'Ahab wanted a vegetable garden, and his neighbour wouldn’t sell.',
					beats: [
						'“YHWH forbid it me, that I should give the inheritance of my fathers.”',
						'Ahab lies on his bed with his face to the wall and won’t eat.',
						'Izebel writes letters in his name: a fast, two false witnesses, stones.',
						'Eliyahu is waiting in the vineyard. “Hast thou killed, and also taken possession?” Dogs will lick your blood here.'
					],
					next: 'Four hundred prophets say go up to battle. One says otherwise…!'
				},
				{
					title: 'A Bow at a Venture',
					ko: '무심코 쏜 화살',
					year: '1 Melakim 22',
					hook: 'Ahab went into battle disguised as a common soldier, and an archer shot an arrow at nobody in particular.',
					beats: [
						'Mikayehu: “I saw all Yisrael scattered upon the hills, as sheep that have not a shepherd.”',
						'Ramot-Gilad. The king of Yehuda in royal robes; Ahab disguised.',
						'The arrow between the joints of the harness. He is propped up in his chariot facing the enemy all day.',
						'They wash the chariot by the pool of Shomeron. The dogs.'
					],
					death: 'Ahab',
					next: 'His son falls out of a window…!'
				},
				{
					title: 'The Lattice',
					ko: '난간',
					year: '2 Melakim 1',
					hook: 'King Ahazyahu fell through the lattice of his upstairs room, and sent to ask a Pelishti god whether he’d get better.',
					beats: [
						'The messengers are back much too soon. A hairy man in a leather belt met them on the road and told them to turn round, because the king won’t be getting out of that bed.',
						'“It is Eliyahu the Tishbi,” says Ahazyahu, who doesn’t need to be told. The man has been the family’s problem since before he was king.',
						'He sends a captain with fifty men to fetch Eliyahu down from his hill, and fire comes down instead. He sends another fifty, and it happens again.',
						'The third captain gets down on his knees and asks him to think of fifty lives. So Eliyahu gets up and goes with him, and says the same thing to the king’s face.'
					],
					death: 'Ahazyahu',
					next: 'Eliyahu walks to the Yarden for the last time…!'
				},
				{
					title: 'The Chariot',
					ko: '불 병거',
					year: '2 Melakim 2',
					hook: 'Every prophet in Yisrael knew Eliyahu was being taken that day, and Eliyahu kept trying to go alone.',
					beats: [
						'“Tarry here.” “I will not leave thee.” Gilgal, Bet-El, Yeriho, the Yarden.',
						'He strikes the water with his rolled mantle; they cross dry.',
						'A chariot of fire and horses of fire. A whirlwind.',
						'Elisha tears his clothes in two and picks up the mantle. “Where is YHWH God of Eliyahu?” The water parts.'
					],
					next: 'Elisha has the cloak now, and three thirsty kings come looking for him…!'
				},
				{
					title: 'Yarden',
					ko: '요단',
					year: 'Debarim 34; Yehoshua 3',
					flashback: true,
					hook: 'Moshe died on a mountain looking at a land he could not enter, and nobody knows where he is buried.',
					beats: [
						'Mount Nebo. He sees the whole land. He is a hundred and twenty; his eye is not dim.',
						'God buries him himself. The people weep thirty days.',
						'Yehoshua, his servant, leads them to the Yarden in flood. The priests’ feet touch the water and it stands up in a heap.',
						'Parallel: Eliyahu and Elisha cross the same river on dry ground, near the same place. Eliyahu goes up; his servant picks up the cloak and strikes the water.'
					],
					next: 'Elisha has the cloak now, and three thirsty kings come looking for him…!'
				}
			]
		},
		{
			id: 'mantle',
			title: 'The Mantle',
			ko: '겉옷',
			years: 'c. 852–842 BC',
			summary: 'Elisha has Eliyahu’s cloak and a different way of using it. He goes to a widow’s kitchen, a dead boy’s bedroom, a sick general and a starving city.',
			episodes: [
				{
					title: 'Three Kings and No Water',
					ko: '물 없는 세 왕',
					year: '2 Melakim 3',
					hook: 'Mesha of Moab kept sheep, and he paid Yisrael the wool of two hundred thousand of them, until Ahab died and he stopped.',
					beats: [
						'King Yehoram of Yisrael, King Yehoshapat of Yehuda and the king of Edom march on him the long way round, through the desert, and after seven days there’s nothing to drink.',
						'One of the servants mentions that Elisha is with them, the one who used to pour water over Eliyahu’s hands. Elisha tells Yehoram to go and ask his mother’s prophets. For Yehoshapat’s sake he’ll try, but he wants somebody to play him some music first.',
						'In the morning the valley is full of water and the sunrise has turned it red. The Moabim think that it’s blood and that the three kings have killed each other, and they come running down to strip the bodies, and find everyone awake.',
						'Mesha is shut up in his last city. He takes his eldest son, the one who should have been king after him, and burns him on the wall where both armies can see. Yisrael goes home. Mesha’s own version is carved on a black stone that’s in the Louvre now, and in that one he wins.'
					],
					next: 'A widow has two sons, one jar of oil and a man at the door…!'
				},
				{
					title: 'The Room on the Roof',
					ko: '지붕 위의 방',
					year: '2 Melakim 4',
					hook: 'A woman in Shunem built Elisha a little room on her roof, with a bed, a table, a stool and a lamp, and wanted nothing for it.',
					beats: [
						'First there’s the widow. A creditor is coming to take her two boys as slaves, and all she has in the house is a jar of oil. She borrows every pot in the street, shuts the door and pours, and the oil only stops when the boys run out of pots.',
						'The woman in Shunem has no children. Elisha tells her that she’ll be holding a son this time next year. “Nay, my lord, thou man of God, do not lie unto thine handmaid.”',
						'Years later the boy says “My head, my head” in the harvest field, and he dies on her lap at noon. She lays him on the prophet’s bed and shuts the door. When her husband asks why she needs the donkey, she says that all’s well, because if she stops to explain she’ll never get there.',
						'She rides to Karmel and takes hold of Elisha’s feet. “Did I desire a son of my lord?” He goes back with her, and lies down over the boy until he’s warm. The boy sneezes seven times and opens his eyes.'
					],
					next: 'The best general in Aram has a disease that nobody at home can cure…!'
				},
				{
					title: 'Sara Laughs',
					ko: '사라가 웃다',
					year: 'Bereshit 18; 21',
					flashback: true,
					hook: 'Three strangers came to Abraham’s tent in the heat of the day, and one of them said that his wife would have a son.',
					beats: [
						'Abraham has been running about since they arrived. There’s water for their feet, there’s bread, there’s a whole calf, and he stands under the tree while they eat.',
						'Sara is about ninety and she’s listening behind the tent door, and she laughs to herself.',
						'“Wherefore did Sara laugh?” She says that she didn’t. “Nay; but thou didst laugh.”',
						'The boy is called Yitshaq, which means “he laughs”. Parallel: Elisha makes the woman in Shunem the same promise in nearly the same words, “according to the time of life”, and she doesn’t laugh. She asks him not to lie to her.'
					],
					next: 'The best general in Aram has a disease that nobody at home can cure…!'
				},
				{
					title: 'Seven Times',
					ko: '일곱 번',
					year: '2 Melakim 5',
					hook: 'Naaman ran the army of Aram, and the only person in his house who knew how to help him was a girl his soldiers had stolen from Yisrael.',
					beats: [
						'She tells her mistress that there’s a prophet in Shomeron. So the king of Aram writes to the king of Yisrael, who reads the letter, tears his clothes and decides that somebody wants a war. “Am I God, to kill and to make alive?”',
						'Naaman pulls up outside Elisha’s house with all his horses and chariots, and Elisha doesn’t come out. He sends a message: go and wash in the Yarden seven times.',
						'Naaman is furious, since there are much better rivers at home. His servants talk him round. If he’d told you to do something hard, they say, you’d have done it. So he goes under seven times and comes up with the skin of a child.',
						'Elisha won’t take a coin for it, and his servant Gehazi can’t bear that. He runs after the chariot, makes up two poor students who need clothes, and goes home with the silver and the disease.'
					],
					next: 'The king of Aram wants to know which of his officers is a spy…!'
				},
				{
					title: 'More With Us',
					ko: '우리와 함께한 자',
					year: '2 Melakim 6',
					hook: 'Every time the king of Aram set an ambush, Yisrael walked round it, so he asked his officers which of them was the spy.',
					beats: [
						'None of us, they tell him. It’s Elisha, who can tell his king what you say in your own bedroom.',
						'So a whole army goes to Dotan by night to arrest one man. His servant gets up early, sees horses and chariots all round the town, and panics. “Fear not: for they that be with us are more than they that be with them.”',
						'Elisha asks God to let the young man see, and he sees that the hills are full of horses and chariots of fire.',
						'The soldiers are struck blind. Elisha walks up to them, says that they’ve got the wrong town, and leads them into the middle of Shomeron. The king asks him twice if he can kill them. Elisha says to give them lunch. They eat and they’re sent home, and the raids stop.'
					],
					next: 'They stop for a while. Then Bar-Hadad brings everybody, and nothing gets into Shomeron…!'
				},
				{
					title: 'Four Men at the Gate',
					ko: '성문 앞의 네 사람',
					year: '2 Melakim 6–7',
					hook: 'The siege of Shomeron got so bad that a donkey’s head cost eighty pieces of silver.',
					beats: [
						'A woman calls up to the king on the wall for justice, and what she tells him about her son and her neighbour’s makes him tear his clothes. Everyone sees that he’s been wearing sackcloth underneath.',
						'He blames Elisha. Elisha says that flour will be cheap at this gate by tomorrow. The officer beside the king says not even if God cut windows in the sky, and Elisha tells him that he’ll see it and won’t eat any.',
						'Outside the gate, four lepers work out that they’ll die if they go in and die if they stay, so they may as well try the enemy. The camp is empty. The Arammim heard an army that wasn’t there and ran, and they left their horses tied up and their food in the tents.',
						'The four of them eat, and hide some gold, and go back for more, and then one says, “We do not well.” So they go and tell the city that has been keeping them outside. Everybody runs for the camp at once, and the officer, who’s been put in charge of the gate, is trampled.'
					],
					next: 'Elisha goes to Dammeseq, meets a man called Hazael, and starts to cry…!'
				},
				{
					title: 'The Wet Cloth',
					ko: '젖은 이불',
					year: '2 Melakim 8',
					hook: 'Bar-Hadad was ill, and he sent his officer Hazael to ask Elisha whether he was going to die.',
					beats: [
						'Hazael brings forty camels’ worth of presents. Elisha looks at him for so long that it gets embarrassing, and then Elisha weeps.',
						'“Why weepeth my lord?” Because he can see what Hazael will do to Yisrael’s towns, and its young men, and its mothers.',
						'Hazael says that he’s nobody, he’s a dog. Elisha says that he’s going to be king.',
						'He goes home and tells Bar-Hadad that he’ll recover. The next day he soaks a cloth, lays it over the king’s face, and he’s king. Ashur’s scribes call him “son of a nobody”.'
					],
					death: 'Bar-Hadad',
					next: 'Elisha still has one errand left over from Eliyahu, and a flask of oil…!'
				}
			]
		},
		{
			id: 'jehu',
			title: 'The Driving',
			ko: '질주',
			years: '841–798 BC',
			summary: 'Yehu wipes out the house of Ahab; Atalya wipes out the house of Dawid, nearly. The baby who got away grows up.',
			episodes: [
				{
					title: 'Furiously',
					ko: '미친 듯이',
					year: '2 Melakim 9',
					hook: 'A young prophet poured oil on Yehu’s head in a back room and ran, and his fellow officers asked what the madman wanted.',
					beats: [
						'They throw their cloaks on the stairs and blow the trumpet. Yehu is king.',
						'The watchman at Yizre’el: “he driveth furiously.”',
						'King Yoram: “Is it peace, Yehu?” “What peace, so long as the whoredoms of thy mother Izebel…?”',
						'An arrow through the heart from behind. The body thrown into Nabot’s field. The king of Yehuda, Ahazyahu, is shot too.'
					],
					death: 'Yoram and Ahazyahu',
					next: 'Izebel hears that Yehu is coming…!'
				},
				{
					title: 'The Window',
					ko: '창',
					year: '2 Melakim 9–10',
					hook: 'When Izebel heard Yehu was coming, she painted her eyes, did her hair, and looked out of the window.',
					beats: [
						'“Had Zimri peace, who slew his master?”',
						'“Who is on my side? who?” Two or three eunuchs look out.',
						'“Throw her down.” Her blood on the wall and the horses. He goes in and eats.',
						'“Go, see now this cursed woman, and bury her: for she is a king’s daughter.” Skull, feet, palms. Seventy heads in baskets at the gate. The temple of Baal becomes a latrine.'
					],
					death: 'Izebel',
					next: 'In Yerushalayim, Izebel’s daughter hears the news…!'
				},
				{
					title: 'Sisera’s Mother',
					ko: '시스라의 어미',
					year: 'Shopetim 4–5',
					flashback: true,
					hook: 'Izebel was not the first woman in Yisrael’s songs to wait at a window for a chariot.',
					beats: [
						'Debora judges under her palm tree and sends Baraq against Sisera’s nine hundred chariots of iron.',
						'The river Qishon sweeps them away. Sisera runs on foot to the tent of Yael.',
						'Milk in a lordly dish, a tent peg and a hammer.',
						'The song: “The mother of Sisera looked out at a window, and cried through the lattice, Why is his chariot so long in coming?” Parallel: the woman at Yizre’el waiting for Yehu’s.'
					],
					death: 'Sisera',
					next: 'In Yerushalayim, a grandmother kills her grandsons…!'
				},
				{
					title: 'The Hidden Prince',
					ko: '숨겨진 왕자',
					year: '2 Melakim 11',
					hook: 'Atalya killed all her grandsons, all but one, who was under a bed in the Temple.',
					beats: [
						'Her son is dead. She destroys the seed royal.',
						'His aunt Yehosheba steals baby Yoash from among the dying and hides him with his nurse.',
						'Six years. The priest Yehoyada arms the guards with King Dawid’s spears from the Temple.',
						'The boy crowned by the pillar. “Treason, treason.” She is killed at the horse gate.'
					],
					death: 'Atalya',
					next: 'The boy from the Temple is king now, and the roof leaks…!'
				},
				{
					title: 'The Basket',
					ko: '갈대 상자',
					year: 'Shemot 1–2',
					flashback: true,
					hook: 'Yoash was not the first boy in the story hidden from a ruler who killed babies.',
					beats: [
						'Paro orders every Hebrew son thrown into the Nile.',
						'A Lewi woman hides hers three months, then puts him in an ark of bulrushes daubed with pitch.',
						'Paro’s daughter finds him crying, and his sister runs to offer a nurse: his own mother.',
						'He is named Moshe, drawn out. Parallel: Yehosheba hides the baby Yoash in the Temple six years, while Atalya rules.'
					],
					next: 'The boy from the Temple is king now, and the roof leaks…!'
				},
				{
					title: 'The Chest',
					ko: '궤',
					year: '2 Melakim 12; 2 Dibre-Hayamim 24',
					hook: 'Yoash had been hidden in the Temple as a baby, so when he was king he wanted it mended.',
					beats: [
						'The priests collect money for the repairs for years, and nothing gets repaired. Yehoyada, who brought him up, bores a hole in the lid of a chest and puts it by the altar, and the builders are paid straight out of that.',
						'Yehoyada dies very old, and they bury him with the kings. Then the nobles come to see Yoash, and they’re so polite to him.',
						'Before long the old gods are back. Yehoyada’s son Zekarya stands up in the Temple courtyard and says so, and Yoash has him stoned there, in the place that once hid him.',
						'“YHWH look upon it, and require it.” Within the year the Arammim have stripped the city, and Yoash is murdered in his bed by his own servants. They bury him in Yerushalayim, but not with the kings.'
					],
					death: 'Zekarya and Yoash',
					next: 'In the north there’s another king called Yoash, and he’s crying over an old man’s bed…!'
				},
				{
					title: 'The Last Arrow',
					ko: '마지막 화살',
					year: '2 Melakim 13',
					hook: 'Elisha was dying of an ordinary illness, and the king of Yisrael wept over him with the words Elisha had once shouted at a chariot of fire.',
					beats: [
						'Elisha puts his old hands over the king’s on the bow, and they shoot out of the east window, towards Aram.',
						'Then he tells the king to hit the ground with the rest of the arrows. The king taps three times and stops. Elisha is angry with him. Five or six and you’d have finished them, he says, and now it’ll be three.',
						'He dies and they bury him. The next year some men at a funeral see raiders coming, and in their hurry they drop the body into the nearest tomb, which is Elisha’s. The dead man touches his bones and stands up.',
						'The king wins three battles, and that’s all. The book says that God still hasn’t thrown Yisrael away, because of Abraham, Yitshaq and Ya’aqob.'
					],
					death: 'Elisha',
					next: 'Forty rich years follow, and a man who keeps sheep doesn’t like the look of them…!'
				}
			]
		},
		{
			id: 'assyria',
			title: 'Ashur',
			ko: '앗수르',
			years: 'c. 760–686 BC',
			summary: 'Shomeron falls. Yerushalayim is besieged and doesn’t.',
			episodes: [
				{
					title: 'The Shepherd from Teqoa',
					ko: '드고아의 목자',
					year: 'Amos 5–7; 2 Melakim 14',
					hook: 'Business had never been better in Yisrael, and Amos, who kept sheep in the other kingdom, walked up to Bet-El to say that it was over.',
					beats: [
						'A second King Yarobam has won back all the old borders. People lie on beds of ivory and make up songs like Dawid, and the poor are sold for a pair of shoes.',
						'Amos stands at the king’s own shrine and says that God hates their feast days and can’t stand the music. “But let judgment run down as waters, and righteousness as a mighty stream.”',
						'Amatsya, the priest there, tells him to go home and prophesy for his living in Yehuda, because this is the king’s chapel.',
						'“I was no prophet, neither was I a prophet’s son; but I was an herdman, and a gatherer of sycomore fruit.” He says the rest of it anyway. In the forty years after him Yisrael has six more kings, and four of them are murdered.'
					],
					next: 'Two kings are marching on Yerushalayim, and the king there is frightened…!'
				},
				{
					title: 'A Sign',
					ko: '징조',
					year: 'Yeshayahu 7; 2 Melakim 16',
					hook: 'God told King Ahaz to ask for any sign he liked, as deep or as high as he wanted, and Ahaz very politely said no, thank you.',
					beats: [
						'Raqyan of Dammeseq and Peqah of Yisrael want to put their own man on Yerushalayim’s throne. “And his heart was moved, and the heart of his people, as the trees of the wood are moved with the wind.”',
						'Yeshayahu takes his little boy She’ar-Yashub along and finds the king out by the upper pool, where the city’s water comes in. He calls the two kings a pair of smoking sticks and tells Ahaz to keep calm.',
						'“Behold, a virgin shall conceive, and bear a son, and shall call his name Immanu-El.” God with us. Before that boy is old enough to know right from wrong, he says, both of those kings will be gone.',
						'Ahaz has a different plan. He writes to Tukulti-apil-Esharra of Ashur, “I am thy servant and thy son”, and pays him with the Temple’s silver. Dammeseq falls. Ahaz goes there to say thank you, sees an altar that he likes, and has one made for home.'
					],
					next: 'Ashur doesn’t stop at Dammeseq…!'
				},
				{
					title: 'Shomeron',
					ko: '사마리아',
					year: '2 Melakim 17',
					hook: 'The northern kingdom had nineteen kings in two hundred years, and not one of them was good.',
					beats: [
						'Hoshea stops paying tribute and writes to Mitsrayim.',
						'Three years of siege. Shomeron falls.',
						'The ten tribes are deported to Ashur and vanish from the story.',
						'The narrator lists their sins, and for once doesn’t wink.'
					],
					next: 'Sin-ahhe-eriba turns south…!'
				},
				{
					title: 'Yona',
					ko: '요나',
					year: 'Yona 1–4; 2 Melakim 14:25',
					flashback: true,
					hook: 'A prophet of the north had once been sent to Ninwe, the capital of Ashur, and was furious when it repented.',
					beats: [
						'Yona son of Amittai runs the other way, to Tarshish. A storm, a lot, the sea, a great fish.',
						'Three days. He is spat up on the shore and walks into Ninwe: “Yet forty days.”',
						'The king of Ninwe puts on sackcloth. God spares the city.',
						'Yona sulks under a gourd. “Should not I spare Ninwe, that great city?” Parallel: the city God spared is the one that takes Shomeron.'
					],
					next: 'Sin-ahhe-eriba’s commander at the walls of Yerushalayim…!'
				},
				{
					title: 'The Rab-shaqe',
					ko: '랍사게',
					year: '2 Melakim 18–19',
					hook: 'The envoy from Ashur stood by the city’s aqueduct and spoke Hebrew so everyone on the wall could hear.',
					beats: [
						'Hizqiyahu has dug a tunnel under the city to bring water inside.',
						'“Speak, I pray thee, to thy servants in the Syrian language.” The envoy shouts louder.',
						'Hizqiyahu spreads the letter from Ashur before YHWH.',
						'In the morning: a hundred and eighty-five thousand dead. Sin-ahhe-eriba goes home and is killed by his sons while praying.'
					],
					next: 'Hizqiyahu is sick unto death…!'
				},
				{
					title: 'The Night of the Lamb',
					ko: '어린양의 밤',
					year: 'Shemot 12',
					flashback: true,
					hook: 'On the night Yisrael left Mitsrayim, death walked through the land and passed over the doors marked with blood.',
					beats: [
						'A lamb for every house, its blood on the doorposts, eaten in haste with loins girded.',
						'At midnight the firstborn of Mitsrayim die, from Paro’s son to the captive’s in the dungeon.',
						'Paro, at night: “Rise up, and get you forth.”',
						'In the cell, Ahushunu has started bringing a second cup.',
						'Parallel: the angel of YHWH goes out by night through the camp of Ashur, and in the morning a hundred and eighty-five thousand are dead.'
					],
					next: 'Hizqiyahu falls sick…!'
				},
				{
					title: 'Envoys',
					ko: '사절',
					year: '2 Melakim 20',
					hook: 'Hizqiyahu got fifteen more years, and spent one afternoon of them showing Babel’s envoys his treasury.',
					beats: [
						'“Set thine house in order.” He turns his face to the wall and weeps.',
						'A lump of figs. The shadow goes back ten steps on the stairway.',
						'Envoys from a small, polite Babel. He shows them everything.',
						'Yeshayahu: all of it, to Babel. “Is it not good, if peace and truth be in my days?”'
					],
					next: 'His son Menashe reigns fifty-five years…!'
				}
			]
		},
		{
			id: 'scroll',
			title: 'The Scroll',
			ko: '두루마리',
			years: '686–609 BC',
			summary: 'The worst king, a prophet who’d rather not, and a boy king who finds the book of the law.',
			episodes: [
				{
					title: 'Fifty-Five Years',
					ko: '오십오 년',
					year: '2 Melakim 21; 2 Dibre-Hayamim 33',
					hook: 'Hizqiyahu was given fifteen extra years, and three years into them he had a son, who turned out to be the worst king Yehuda ever had.',
					beats: [
						'Menashe is twelve when they crown him. He puts back every altar that his father smashed, sets up new ones in the Temple itself, and burns his own son as an offering.',
						'He fills Yerushalayim with innocent blood “from one end to another”. An old Jewish story says that Yeshayahu hid from him inside a tree, and that Menashe had the tree sawn through.',
						'2 Melakim blames him for everything that comes after. Dibre-Hayamim remembers something else as well: Ashur’s officers drag him off to Babel in chains, and there he prays, and God listens and lets him go home.',
						'Yehoyakin takes a long time over this one. He’s a king of Yehuda in prison in Babel too.'
					],
					next: 'His son lasts two years, and then there’s a boy of eight…!'
				},
				{
					title: 'The Almond Branch',
					ko: '살구나무 가지',
					year: 'Yirmeyahu 1',
					hook: 'Yirmeyahu told God that he was too young and no good at speaking, and God said that wasn’t a reason.',
					beats: [
						'He’s a priest’s son from Anatot, a village about an hour’s walk from Yerushalayim, and he’s hardly grown.',
						'“Before I formed thee in the belly I knew thee.” A hand touches his mouth. He’s to root out and pull down, and to build and plant, in that order.',
						'God shows him an almond branch and makes a pun, because in Hebrew an almond is a shaqed and “watching” is shoqed. God is watching to see that it happens. After that there’s a boiling pot, tipping over from the north.',
						'The kings, the princes, the priests and the people are all going to fight him, he’s told, and they won’t win. He’ll spend the next forty years finding out what that feels like.'
					],
					next: 'They’re mending the Temple again, and somebody’s about to find a book…!'
				},
				{
					title: 'Found',
					ko: '발견',
					year: '2 Melakim 22–23',
					hook: 'They were repairing the Temple, and the high priest found a book nobody had read in years.',
					beats: [
						'Menashe’s fifty-five years: altars in the Temple, innocent blood.',
						'Yoshiyahu, king at eight. At twenty-six, the scroll is read to him. He tears his robes.',
						'The prophetess Hulda: the end is coming, but not in your days.',
						'He smashes the high places, burns the bones on Yarobam’s altar at Bet-El, as the man of God foretold. The greatest Passover since the judges.'
					],
					next: 'Paro Nekau marches north…!'
				},
				{
					title: 'The Book of the Law',
					ko: '율법책',
					year: 'Debarim 17; 31',
					flashback: true,
					hook: 'Moshe had said that when Yisrael had a king, the king must write out the law with his own hand and read it every day.',
					beats: [
						'Beyond the Yarden, at the end of his life, Moshe writes the law in a book.',
						'The Lewiyim put it beside the Ark: a witness against you.',
						'The law of the king: not many horses, not many wives, not much silver and gold, and a copy of this book.',
						'Ahushunu has heard so much of this by now that he corrects Yehoyakin when he gets the order wrong.',
						'Parallel: three hundred years of kings ignored it. Yoshiyahu, eight years old when crowned, is the first who hears it read and tears his clothes.'
					],
					next: 'Paro Nekau marches north…!'
				},
				{
					title: 'Megiddo',
					ko: '므깃도',
					year: '609 BC',
					hook: 'Paro told Yoshiyahu he had no quarrel with him, and Yoshiyahu went out to fight him anyway.',
					beats: [
						'Mitsrayim is going to help the last of Ashur against Babel.',
						'Yoshiyahu blocks the pass at Megiddo.',
						'Archers. “Have me away; for I am sore wounded.”',
						'Yirmeyahu writes a lament. The last good king is dead at thirty-nine.'
					],
					death: 'Yoshiyahu',
					next: 'Babel wins at Karkemish…!'
				},
				{
					title: 'By the Waters of Megiddo',
					ko: '므깃도 물가',
					year: 'Shopetim 5',
					flashback: true,
					hook: 'Megiddo, where Yoshiyahu fell, was the battlefield where the stars once fought for Yisrael.',
					beats: [
						'“The kings came and fought, then fought the kings of Kenaan in Ta’nak by the waters of Megiddo.”',
						'“They fought from heaven; the stars in their courses fought against Sisera.”',
						'Debora’s song ends: “So let all thine enemies perish, O YHWH.”',
						'Parallel: no stars fight for Yoshiyahu. The narrator, who loved him, gives him the best verdict of any king, and an arrow.'
					],
					next: 'Yirmeyahu dictates a scroll…!'
				}
			]
		},
		{
			id: 'babylon',
			title: 'Babel',
			ko: '바벨론',
			years: '605–561 BC',
			summary: 'A scroll in the fire, two sieges, a blind king and an empty Temple.',
			episodes: [
				{
					title: 'The Penknife',
					ko: '주머니칼',
					year: 'Yirmeyahu 36',
					hook: 'Every time the scribe read three or four columns of Yirmeyahu’s scroll, the king cut them off and threw them in the fire.',
					beats: [
						'Winter. Yehoyaqim by the brazier in the winter house.',
						'Baruk has written down every word. The officials go pale.',
						'The penknife. Column by column. Nobody tears his clothes.',
						'Yirmeyahu dictates it again, with more.'
					],
					next: 'Nabu-kudurri-usur comes…!'
				},
				{
					title: 'The First Siege',
					ko: '첫 번째 포위',
					year: '597 BC',
					hook: 'Yehoyakin was eighteen and king for three months, and he opened the gates.',
					beats: [
						'Babel takes the king, his mother, the craftsmen, the smiths and the treasure.',
						'Yehezqel is among the exiles.',
						'Nabu-kudurri-usur renames the king’s uncle Tsidqiyahu and puts him on the throne.',
						'Yirmeyahu wears a wooden yoke in the streets.'
					],
					next: 'Another prophet has much better news…!'
				},
				{
					title: 'The Yoke',
					ko: '멍에',
					year: 'Yirmeyahu 27–29',
					hook: 'Hananya told everyone that the exile would be over in two years, and people liked him a lot better than Yirmeyahu.',
					beats: [
						'Yirmeyahu has been walking round Yerushalayim with an ox’s yoke on his neck, to show everyone what to do about Babel, which is to carry it and live.',
						'Hananya stands up in the Temple and promises the whole lot back in two years, the gold cups and King Yehoyakin too. Yirmeyahu says amen. He’d love it to be true.',
						'Hananya takes the yoke off his neck and breaks it. “And the prophet Yirmeyahu went his way.” He doesn’t have an answer yet.',
						'Then he does. “Thou hast broken the yokes of wood; but thou shalt make for them yokes of iron.” Hananya is dead by the autumn. Yirmeyahu writes to the people in Babel: build houses, plant gardens, have children, and pray for the city you’re in.'
					],
					next: 'Tsidqiyahu listens to Mitsrayim…!'
				},
				{
					title: 'The Cistern',
					ko: '웅덩이',
					year: 'Yirmeyahu 37–38',
					hook: 'The princes threw Yirmeyahu into a muddy cistern, and a Kushi eunuch pulled him out with old rags.',
					beats: [
						'The siege. Famine.',
						'Yirmeyahu says: surrender. The princes say: he weakens the soldiers.',
						'Ebed-Melek lets down rags and cords: “Put now these old cast clouts and rotten rags under thine armholes.”',
						'Tsidqiyahu sends for him secretly. “Is there any word from YHWH?” “There is… thou shalt be delivered into the hand of the king of Babel.” He asks him to tell no one.'
					],
					next: 'The wall is breached…!'
				},
				{
					title: 'Ribla',
					ko: '리블라',
					year: '586 BC',
					hook: 'The city wall broke in the night, and the king ran for the river by the garden gate.',
					beats: [
						'The plains of Yeriho. His army scatters.',
						'Ribla. Nabu-kudurri-usur’s judgment.',
						'They kill his sons before his eyes. Then they put out his eyes.',
						'Nabu-zer-iddina burns the Temple, the palace and every great house. The bronze pillars are broken up. The cups and bowls go to Babel.'
					],
					next: 'There is still one king of Yehuda alive in Babel…!'
				},
				{
					title: 'Shimshon’s Eyes',
					ko: '삼손의 눈',
					year: 'Shopetim 16',
					flashback: true,
					hook: 'Tsidqiyahu was not the first strong man of Yisrael to be blinded and bound in bronze.',
					beats: [
						'Delila, eleven hundred pieces of silver from each Pelishti lord, three lies and the truth.',
						'The razor. The Pelishtim put out his eyes and bind him with fetters of brass.',
						'He grinds at the mill in the prison at Azza. His hair begins to grow again.',
						'The temple of Dagon. “Let me die with the Pelishtim.” Parallel: Tsidqiyahu, eyes out, in fetters of brass, led to Babel. The narrator leaves him there with no second chance.'
					],
					death: 'Shimshon',
					next: 'A man is walking to Babel with the news…!'
				},
				{
					title: 'By the Rivers',
					ko: '강변에서',
					year: '585 BC · Yehezqel 33; Tehillim 137',
					hook: 'It takes months to walk from Yerushalayim to Babel, so for months the exiles went on praying towards a Temple that had already burned down.',
					beats: [
						'Yehezqel, who used to be a priest, is at home by the canal when a man who got away finally reaches him. “The city is smitten.”',
						'Ahushunu hears it in the barracks first. He stands outside the cell for a while, and then he goes in and asks Yehoyakin to tell him about the Temple again, all of it, the two pillars and the bronze sea, and he doesn’t say why.',
						'When he does say, Yehoyakin asks about his uncle, and then about his uncle’s boys.',
						'“By the rivers of Babel, there we sat down, yea, we wept, when we remembered Tsiyon.” The people who brought them here ask them to sing one of the old songs.'
					],
					next: 'At home, a decent man is trying to look after what’s left…!'
				},
				{
					title: 'Mitspa',
					ko: '미스바',
					year: '2 Melakim 25; Yirmeyahu 40–43',
					hook: 'Babel left a governor to look after the poor who were still in Yehuda, and he was honest and sensible and wouldn’t hear a bad word about anyone.',
					beats: [
						'Gedalyahu’s grandfather was Shapan, who read the lost book out loud to Yoshiyahu. He tells the last soldiers in the hills to come in, get the harvest in and serve Babel, and they’ll be all right.',
						'Yohanan warns him that a prince called Yishmael is coming to kill him, and offers to deal with it quietly. Gedalyahu says that it’s a lie.',
						'Yishmael comes to dinner with ten men, and murders him at the table.',
						'Everyone who’s left is terrified of what Babel will do. They ask Yirmeyahu what God wants, and swear to do it whatever it is. God says to stay. They go to Mitsrayim and make him come with them, so the people who once walked out of Mitsrayim end up back there.'
					],
					death: 'Gedalyahu',
					next: 'In the cell in Babel, years go by…!'
				},
				{
					title: 'Bread',
					ko: '빵',
					year: '561 BC',
					hook: 'Thirty-seven years after the first siege, a new king of Babel let the old king of Yehuda out of prison.',
					beats: [
						'Amel-Marduk speaks kindly to Yehoyakin and sets his throne above the other captive kings.',
						'He changes his prison clothes.',
						'Ahushunu is an old man too. He’s the one who brings the razor and the clean clothes.',
						'He eats bread at the king’s table every day for the rest of his life.',
						'The narrator, from very far up, notices a boy in Paras. In twenty-two years, the cups will go home.'
					],
					next: 'He remembers a prisoner in Mitsrayim who sat at a king’s table…!'
				},
				{
					title: 'Out of the Pit',
					ko: '구덩이에서',
					year: 'Bereshit 39–41',
					flashback: true,
					hook: 'Yosep went down into a pit and then into a prison, and came out to sit beside a king.',
					beats: [
						'Sold into Mitsrayim. Potipar’s wife. The prison.',
						'The butler and the baker. The butler forgets him two full years.',
						'Paro’s dream of fat and lean cattle. Yosep is shaved, changed, and set over all Mitsrayim with the king’s ring.',
						'Parallel: Amel-Marduk lifts up the head of Yehoyakin out of prison, changes his prison garments, and gives him a seat at his table all the days of his life.'
					],
					next: 'Where it began, in Ur of the Kasdim…!'
				},
				{
					title: 'Get Thee Out',
					ko: '너는 떠나라',
					year: 'Bereshit 12; 15',
					flashback: true,
					hook: 'The story of Yisrael began among the Kasdim, with a man told to leave it.',
					beats: [
						'Abram in Ur of the Kasdim. “Get thee out of thy country, and from thy kindred.”',
						'He goes, not knowing where.',
						'At night God brings him outside: “Look now toward heaven, and tell the stars… So shall thy seed be.” He believes, and it is counted to him for righteousness.',
						'Parallel: the exiles are back where Abraham started. Yehoyakin tells the guard that his people have been taken out of the land once before, and promised it.'
					],
					next: 'One promise is left that no king has broken…!'
				},
				{
					title: 'A House Forever',
					ko: '영원한 집',
					year: '2 Shemuel 7',
					flashback: true,
					hook: 'Dawid wanted to build God a house, and God said he would build Dawid one instead.',
					beats: [
						'Dawid in his cedar palace, the Ark in a tent.',
						'Natan, by night: “He shall build an house for my name, and I will stablish the throne of his kingdom for ever.”',
						'Dawid sits before YHWH: “Who am I, O Lord YHWH?”',
						'The last scene of the series. Every king in the book has failed, the Temple is ash, the last heir eats at a foreign table. The promise has not been withdrawn. The guard asks who the king will be. Yehoyakin does not know. The kingdom of the Lord is still waiting for its king.'
					],
					next: 'THE END. Across the city, one of the boys Babel took has been collecting scrolls. Continue in Prophets of YHWH…!'
				}
			]
		}
	],
	themes: [
		{
			title: 'Their own names',
			body: [
				'Everybody goes by the name they had in their own language, with the English one small beside it, and so do the towns, the countries and the books of the Bible. Shelomo, Izebel, Eliyahu and Yirmeyahu are the Hebrew. People from elsewhere go by their own records, so Babel’s king is Nabu-kudurri-usur, and “Nebukadnetsar” is how Hebrew writers heard him.',
				'You can hear who believes what in them. Yahu, or -yah, is YHWH made short, and it’s in Eliyahu (“my God is Yahu”), Yeshayahu, Hizqiyahu, Yoshiyahu and Yirmeyahu. Babel’s king even gives his puppet a name with it, Tsidqiyahu, “YHWH is my justice”, and makes him swear loyalty by that same God (2 Dibre-Hayamim 36:13).'
			]
		},
		{
			title: 'The two of them in the cell',
			body: [
				'The frame has its own story. Ahushunu wants to know what his brother died for, and Yehoyakin is the only person from the other side he can ask. We come back to them a line at a time: he walks out during Qayin and Hebel, he starts bringing a second cup, he begins to correct the order. Then he has to bring the news.'
			]
		},
		{
			title: 'The memory of everything before',
			body: [
				'Every series in this collection carries flashbacks to the age before it, for parallels. Here they run all the way back: Creation, Eden, Qayin, the Flood, Babel, the patriarchs, the Exodus, the judges, Rut and Dawid. Each one sits beside the episode it echoes: Aharon’s calf beside Yarobam’s, Sisera’s mother at her window beside Izebel at hers, Shimshon in bronze fetters beside Tsidqiyahu in his.',
				'The frame is an exile telling it. Yehoyakin, carried to Babel at eighteen, tells a guard the story from the first light. The series ends where Abraham began, among the Kasdim, with one promise to Dawid still standing.'
			]
		},
		{
			title: 'Prophet against king',
			body: [
				'Every king has a prophet in his face: Natan, Ahiya, Eliyahu, Mikayehu, Elisha, Yeshayahu, Hulda, Yirmeyahu. Power answers to a man with no army who says no. Kings that listen are rare and are remembered.'
			]
		},
		{
			title: 'Two kingdoms, one story',
			body: [
				'The book cuts between north and south like a two-family saga. They fight, marry (Atalya) and die together (Yehu’s double killing). The north falls first; the south, which thinks itself better, follows.'
			]
		},
		{
			title: 'Things that come back',
			body: [
				'The man of God’s prophecy about Bet-El is fulfilled three hundred years later by Yoshiyahu. Hizqiyahu’s treasury tour comes true in 586. Yeriho’s curse from Yehoshua comes true under Ahab. The narrator is patient.'
			]
		},
		{
			title: 'A man after God’s own heart',
			body: [
				'Dawid is not good. He is a liar, an adulterer and a murderer by proxy. But when caught he says “I have sinned” and means it, and Sha’ul always makes an excuse. The book is about that difference.'
			]
		},
		{
			title: 'The sword in the house',
			body: [
				'After Uriya, every crime Dawid committed is repeated by his sons: lust (Amnon), murder (Abshalom), a coup (Adoniyahu). Natan’s fourfold is literal: four sons die.'
			]
		},
		{
			title: 'Love and politics',
			body: [
				'Everyone loves Dawid: Sha’ul, Yehonatan, Mikal, the women, Yisrael. The text never says Dawid loves anyone except Yehonatan and Abshalom. The reader should notice.'
			]
		},
		{
			title: 'Windows and roofs',
			body: [
				'Mikal at the window twice, Bat-Sheba seen from a roof, Abshalom on the same roof with the concubines, Dawid weeping over the gate. Power looks down; ruin looks down too.'
			]
		}
	],
	arcs: [
		{
			who: 'Yehoyakin',
			steps: ['The gates', 'The cell', 'The first night', 'The news', 'The razor', 'The table'],
			mirror: 'Yosep: into a pit, into a prison, and out to sit beside a king. He tells that one last.'
		},
		{
			who: 'Dawid',
			steps: ['Sheep', 'Oil', 'Lyre', 'Sling', 'Robe', 'Spear', 'Cave', 'Lament', 'Crown', 'Dance', 'Roof', 'Lamb', 'Gate', 'Oak', 'Cold bed'],
			mirror: 'Wang Geon in The God King: the charming king who marries everyone, and whose sons fight after him.'
		},
		{
			who: 'Sha’ul',
			steps: ['Hides in the baggage', 'Victory', 'Disobeys', 'Rejected', 'The spear', 'En-Dor', 'Falls on his sword'],
			mirror: 'Gung Ye in The God King: the first king who goes mad watching the next one rise.'
		},
		{
			who: 'Abshalom',
			steps: ['Tamar’s brother', 'Waits two years', 'Kills Amnon', 'Exile', 'Burned field', 'The gate', 'The oak'],
			mirror: 'Kyun Singum in The God King: the son who takes his father’s throne.'
		},
		{
			who: 'Shelomo',
			steps: ['Blood', 'Dream', 'Baby', 'Temple', 'Sheba', 'Seven hundred wives', 'Torn cloak'],
			mirror: 'Qin Shi Huang in Founders: the builder who outspends his kingdom.'
		},
		{
			who: 'Eliyahu',
			steps: ['Drought', 'Ravens', 'Widow’s son', 'Karmel', 'Juniper tree', 'Still small voice', 'Vineyard', 'Chariot'],
			mirror: 'Moshe in Judges of YHWH: the prophet who doesn’t die like other men.'
		},
		{
			who: 'Elisha',
			steps: ['The plough', 'The cloak', 'Water in the desert', 'The room on the roof', 'Naaman', 'Dotan', 'Hazael', 'The last arrow', 'The bones'],
			mirror: 'Eliyahu: the master called down fire on two companies of fifty. The student had a whole army blind in front of him, and fed it.'
		},
		{
			who: 'Yehuda',
			steps: ['Temple', 'Split', 'Atalya', 'Siege lifted', 'Scroll found', 'Megiddo', 'Ribla', 'Bread in Babel'],
			mirror: 'Baekje in the main chronicle: the kingdom that falls with its last king led away.'
		}
	],
	plants: [
		{ plant: 'Yehonatan gives Dawid his robe.', payoff: 'Dawid cuts the hem of Sha’ul’s robe in the cave.' },
		{ plant: 'Golyat’s sword stored at Nob.', payoff: 'Dawid takes it while fleeing, and eighty-five priests die.' },
		{ plant: 'Mikal lets him down from a window.', payoff: 'She watches him dance from a window and despises him.' },
		{ plant: '“The man shall restore the lamb fourfold.”', payoff: 'Four of Dawid’s sons die: the baby, Amnon, Abshalom, Adoniyahu.' },
		{ plant: 'Abshalom’s famous hair, weighed every year.', payoff: 'It catches in the oak.' },
		{ plant: 'Ahitopel is Bat-Sheba’s grandfather.', payoff: 'He joins the revolt.' },
		{ plant: 'Yoab kills Abner and Dawid does nothing.', payoff: 'On his deathbed, Dawid has Shelomo kill Yoab.' },
		{ plant: 'At Horeb, Eliyahu is given three names: Hazael, Yehu and Elisha.', payoff: 'Elisha is called the same day. He’s the one who meets Hazael and has Yehu anointed, years after Eliyahu has gone.' },
		{ plant: 'Yeshayahu meets Ahaz “at the end of the conduit of the upper pool” and tells him not to send for Ashur.', payoff: 'The Rab-shaqe stands on the same spot, a generation later, with Ashur’s army.' },
		{ plant: 'Yarobam’s cloak, torn into twelve.', payoff: 'Elisha tears his own clothes in two and picks up somebody else’s.' },
		{ plant: 'Shelomo’s five hundred gold shields.', payoff: 'Five years after his death they’re in Mitsrayim, and the guards are carrying bronze.' },
		{ plant: 'Hananya promises that King Yehoyakin will be home in two years.', payoff: 'It’s thirty-five more before he’s even let out of prison, and he never goes home.' },
		{ plant: 'Yehoshua’s curse on Yeriho.', payoff: 'Hiel rebuilds it under Ahab and loses his sons (1 Melakim 16:34).' },
		{ plant: 'The man of God prophesies a king named Yoshiyahu will burn bones on Bet-El’s altar.', payoff: 'Yoshiyahu does, three centuries later.' },
		{ plant: '“Divide the living child.”', payoff: 'The kingdom is divided in the next generation.' },
		{ plant: 'Eliyahu’s prophecy of dogs at Yizre’el.', payoff: 'Ahab’s blood at Shomeron, Yoram’s body in Nabot’s field, Izebel at the wall.' },
		{ plant: 'Hizqiyahu shows the envoys everything.', payoff: 'The cups and bowls carried to Babel.' },
		{ plant: 'The Temple vessels taken in 586.', payoff: 'Returned by Kurush (Shahanshah).' }
	],
	timeline: [
		{ year: 'Bereshit', text: 'Creation, Eden, the Flood, Babel; Abraham leaves Ur (flashbacks).', group: 'Before' },
		{ year: 'Shemot', text: 'Passover, Sinai, the calf, the tent; Moshe dies on Nebo (flashbacks).', group: 'Before' },
		{ year: 'c. 1200–1050 BC', text: 'The judges: Debora, Shimshon; Rut (flashbacks).', group: 'Before' },
		{ year: 'c. 1040 BC', text: 'Dawid born in Bet-Lehem.' },
		{ year: 'c. 1025 BC', text: 'Anointed by Shemuel; Golyat.' },
		{ year: 'c. 1020 BC', text: 'Flight from Sha’ul; Adullam; En-Gedi.' },
		{ year: 'c. 1010 BC', text: 'Gilboa: Sha’ul and Yehonatan die. Dawid king in Hebron.' },
		{ year: 'c. 1003 BC', text: 'King of all Yisrael; Yerushalayim taken.' },
		{ year: 'c. 995 BC', text: 'Bat-Sheba and Uriya; Natan.' },
		{ year: 'c. 990 BC', text: 'Tamar and Amnon.' },
		{ year: 'c. 980 BC', text: 'Abshalom’s revolt and death.' },
		{ year: 'c. 970 BC', text: 'Shelomo anointed; Dawid dies.' },
		{ year: 'c. 960 BC', text: 'Temple completed.' },
		{ year: '931 BC', text: 'Kingdom divides: Rehabam (Yehuda), Yarobam (Yisrael).' },
		{ year: 'c. 926 BC', text: 'Paro Shoshenq comes to Yerushalayim, and the gold shields go to Mitsrayim.' },
		{ year: '885 BC', text: 'Zimri’s seven days. Omri king, then Shomeron built.' },
		{ year: 'c. 874 BC', text: 'Ahab king; Eliyahu.' },
		{ year: '853 BC', text: 'Battle of Qarqar (Ahab against Ashur); Ahab dies at Ramot-Gilad.' },
		{ year: 'c. 852–842 BC', text: 'Elisha: Moab, Shunem, Naaman, Dotan, the siege of Shomeron. Hazael takes Dammeseq.' },
		{ year: '841 BC', text: 'Yehu’s coup; Izebel dies; Atalya seizes Yehuda. Yehu pays tribute to Salmanu-ashared III (Black Obelisk).' },
		{ year: 'c. 798 BC', text: 'Elisha dies.' },
		{ year: 'c. 760 BC', text: 'Amos at Bet-El.' },
		{ year: 'c. 734 BC', text: 'Ahaz, the sign, and the letter to Ashur. Dammeseq falls in 732.' },
		{ year: '722 BC', text: 'Shomeron falls to Ashur.' },
		{ year: '701 BC', text: 'Sin-ahhe-eriba besieges Yerushalayim.' },
		{ year: '686–642 BC', text: 'Menashe.' },
		{ year: 'c. 627 BC', text: 'Yirmeyahu is called.' },
		{ year: '622 BC', text: 'The scroll found; Yoshiyahu’s reform.' },
		{ year: '609 BC', text: 'Yoshiyahu dies at Megiddo.' },
		{ year: '597 BC', text: 'First capture of Yerushalayim; Yehoyakin exiled.' },
		{ year: '592 BC', text: 'Babylonian clerks write down an oil ration for “Ya’ukin, king of the land of Yahud” and his five sons.' },
		{ year: '586 BC', text: 'Yerushalayim and the Temple destroyed.' },
		{ year: 'January 585 BC', text: 'A survivor reaches the exiles with the news. Gedalyahu is murdered at Mitspa around the same time, and the last of them go to Mitsrayim.' },
		{ year: '561 BC', text: 'Yehoyakin released.' },
		{ year: '539 BC', text: 'Kurush takes Babel (Shahanshah).' }
	],
	sources: [
		{ title: 'Bereshit to 2 Shemuel', body: ['The flashbacks: Bereshit (creation to Yosep), Shemot, Debarim, Yehoshua, Shopetim, Rut and 2 Shemuel, kept to the text. Quotations are from the King James Version.'] },
		{ title: '1 and 2 Shemuel', body: ['The main text. Some of the finest prose narrative in the ancient world; let its silences stand.'] },
		{ title: '1 Melakim 1–2', body: ['The succession and Dawid’s death.'] },
		{ title: '1 Dibre-Hayamim 10–29', body: ['A later, cleaner retelling that leaves out Bat-Sheba. Useful for temple preparations and lists of the Mighty Men.'] },
		{ title: 'Tehillim', body: ['Tradition attributes many to Dawid. Use as his voice, not as evidence.'] },
		{ title: 'Robert Alter, The Dawid Story (1999)', body: ['Translation and commentary. The model for the book’s tone.'] },
		{ title: '1 and 2 Melakim', body: ['The main narrative, written from Yehuda with a theological verdict on every king.'] },
		{ title: '1 and 2 Dibre-Hayamim', body: ['A later retelling focused on Yehuda; adds Menashe’s repentance and more on Hizqiyahu.'] },
		{ title: 'Yeshayahu, Amos, Yirmeyahu, Eka, Yehezqel', body: ['The prophets’ side of the two sieges and the fall: Yeshayahu 7 and 36–39, Amos 5–7, Yirmeyahu 1, 27–29 and 36–43, Yehezqel 33.'] },
		{ title: 'Names', body: ['Hebrew names, of people, places and books, follow the pointed text of the Leningrad Codex, each checked at the verse beside it in the list of names on this page. They’re spelled the way they were said in the time of the kings, as near as anyone can tell: a w where modern Hebrew has a v, so Dawid, and a hard b, k and p, so Izebel and Yosep. The vowels are the ones medieval scribes wrote down, because nothing older has them all. People from elsewhere follow the inscriptions as scholars transcribe them, without the accent marks. Places keep the Hebrew even when they’re foreign, so Mitsrayim, because that’s what the people telling the story called it. King James quotations keep their wording, and only the names in them are put back, YHWH among them.'] },
		{ title: 'Assyrian and Babylonian records', body: ['The Kurkh monolith (Ahab at Qarqar), the Black Obelisk (Yehu), Sin-ahhe-eriba’s prism and the Lakish reliefs, the Babylonian Chronicle (597 BC), the Yehoyakin ration tablets.'] }
	],
	research: [
		{
			title: 'History and archaeology',
			body: [
				'The Tel Dan stele (9th century BC) mentions the “House of Dawid,” the earliest outside reference. The size of Dawid’s kingdom is debated; Yerushalayim at the time may have been small. Khirbet Qeiyafa, overlooking the Valley of Ela, is a 10th-century fortified town.',
				'The Mesha stele (Moab) and the Tel Dan stele mention Omri’s and Dawid’s houses. Hizqiyahu’s tunnel and its Siloam inscription survive. The Lakish reliefs show Ashur’s army taking Yehuda’s second city. Babylonian ration tablets list “Ya’ukin, king of the land of Yahud.”'
			]
		},
		{
			title: 'Dress and look (production)',
			body: [
				'Iron Age Levant: wool tunics and mantles, sandals, simple bronze and iron weapons, sling stones. Pelishtim in Aegean-style armour and helmets. Keep palaces modest: stone and cedar, not Shelomo’s gold yet.',
				'Shelomo: Phoenician-style architecture, cedar, ivory, gold. Ahab’s Shomeron: fine ashlar masonry, ivory inlays. Assyrians: conical helmets, scale armour, curled beards. Babylonians: blue glazed brick and long robes.'
			]
		}
	],
	places: [
		{ name: 'Bet-Lehem', ko: '베들레헴', now: 'West Bank', note: 'Dawid’s home; the anointing.' },
		{ name: 'Valley of Ela', ko: '엘라 골짜기', now: 'Israel', note: 'Golyat.' },
		{ name: 'Giba', ko: '기브아', now: 'Near Jerusalem', note: 'Sha’ul’s court; the spear.' },
		{ name: 'En-Gedi', ko: '엔게디', now: 'Dead Sea shore', note: 'The cave and the hem.' },
		{ name: 'Mount Gilboa', ko: '길보아 산', now: 'Northern Israel', note: 'Sha’ul and Yehonatan die.' },
		{ name: 'Hebron', ko: '헤브론', now: 'West Bank', note: 'First capital; Abshalom’s revolt begins here.' },
		{ name: 'Forest of Eprayim', ko: '에브라임 수풀', now: 'Transjordan', note: 'The oak.' },
		{ name: 'Yerushalayim', ko: '예루살렘', now: 'Jerusalem', note: 'City of Dawid; the roof; the gate; the Temple, the siege and the fall.' },
		{ name: 'Shekem', ko: '세겜', now: 'Nablus', note: 'Where the kingdom splits.' },
		{ name: 'Shomeron', ko: '사마리아', now: 'Sebastia, West Bank', note: 'Capital of the north.' },
		{ name: 'Yizre’el', ko: '이스르엘', now: 'Tel Jezreel', note: 'Nabot’s vineyard; Izebel’s window.' },
		{ name: 'Mount Karmel', ko: '갈멜 산', now: 'Haifa', note: 'The fire.' },
		{ name: 'Shunem', ko: '수넴', now: 'Sulam', note: 'The room on the roof.' },
		{ name: 'Dotan', ko: '도단', now: 'Tel Dothan', note: 'Hills full of horses and chariots of fire.' },
		{ name: 'Dammeseq', ko: '다메섹', now: 'Damascus', note: 'Naaman, Hazael, and the altar that Ahaz copied.' },
		{ name: 'Horeb', ko: '호렙', now: 'Sinai (traditional)', note: 'The still small voice.' },
		{ name: 'Megiddo', ko: '므깃도', now: 'Tel Megiddo', note: 'Yoshiyahu dies.' },
		{ name: 'Mitspa', ko: '미스바', now: 'Tell en-Nasbeh (likely)', note: 'Gedalyahu’s last dinner.' },
		{ name: 'Ribla', ko: '리블라', now: 'Syria', note: 'Tsidqiyahu blinded.' },
		{ name: 'Babel', ko: '바벨론', now: 'Iraq', note: 'Exile.' }
	],
	contested: [
		'Whether Dawid or Elhanan killed Golyat (2 Shemuel 21:19 credits Elhanan).',
		'Two versions of how Dawid meets Sha’ul (lyre-player, then unknown at Ela).',
		'The nature of Dawid and Yehonatan’s love.',
		'Bat-Sheba’s consent.',
		'The historical size of Dawid’s kingdom.',
		'Every date before about 850 BC, and many after it. The reigns here follow the widely used chronology of Edwin Thiele, and other scholars differ by up to ten years or so.',
		'Whether the Bible’s Shoshenq is Shoshenq I, and whether he took Yerushalayim or was paid to leave it alone.',
		'Who the Bar-Hadad of Ahab’s and Elisha’s stories was. Ashur’s list for 853 BC has a Hadadezer in Dammeseq, fighting on Ahab’s side.',
		'Who killed Yoram and Ahazyahu. 2 Melakim says Yehu. The Tel Dan stone, probably Hazael’s, says that its own king did.',
		'How Mesha’s war ended. 2 Melakim and his own stone both claim it.',
		'The word in Yeshayahu 7:14 that the King James gives as “virgin”. The Hebrew almah means a young woman, the old Greek translation has “virgin”, and Matthaios reads it as Yeshua.',
		'Yeshayahu’s death inside a tree. It’s a later Jewish legend and isn’t in the Bible.',
		'Izebel’s own name. The Hebrew spelling is probably a hostile pun on it.',
		'The scale of Shelomo’s kingdom and buildings.',
		'What happened to Sin-ahhe-eriba’s army in 701: plague, a deal or retreat. Sin-ahhe-eriba claims victory and tribute.',
		'The identity and date of the scroll Yoshiyahu found (often linked to Debarim).',
		'The location and historicity of Sheba.'
	],
	invented: [
		'Ahushunu, his lost brother, and everything that passes between him and Yehoyakin. His name was a common one in Babel.',
		'Everyone in a marriage or a love scene is a grown adult in this story. Scripture hardly ever gives an age.',
		'The frame: Yehoyakin telling the story to a guard in Babel named Ahushunu. Scripture records his exile and his release, not what he said in prison.',
		'The placing of each flashback beside the episode it parallels; the parallels are drawn by the series, though many are drawn by the text itself (Aharon’s and Yarobam’s identical words, the Yarden crossings, the fetters of brass).',
		'Dialogue beyond the text, especially in Yehonatan and Dawid’s private scenes.',
		'The narrator’s commentary, and the glance at Paras near the end.',
		'Inner lives of Izebel and Atalya, which the text is hostile to.',
		'Bat-Sheba’s interior life, which the text withholds.'
	],
	production: [
		{
			title: 'Tone',
			body: [
				'Play it as court drama, not Sunday school: Game of Thrones energy, the Bible’s own restraint. Quote the KJV for the famous lines; write everything else in plain modern speech.',
				'A dynastic saga: a family drama over four centuries, with prophets as the chorus. Big set pieces (Karmel, Yehu’s drive, the siege) between long quiet stretches.'
			]
		},
		{
			title: 'Look',
			body: [
				'Gold for Dawid (his hair, his lyre, his crown), purple for Sha’ul, red for Abshalom. Recurring objects: the oil horn, the lyre, the sling, the spear in the wall, the robe’s hem, the roof, the oak.',
				'Gold and cedar for Shelomo, purple for Izebel, fire orange for Eliyahu, grey for Ashur, blue for Babel. Signature objects: the sword over the baby, the torn cloak, the calves, the jars of water, the mantle, the painted eyes, the scroll in the brazier, the chains.'
			]
		}
	]
};
