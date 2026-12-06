/**
 * Slogans: the watchwords of our own age, put into seventh-century dress.
 *
 * Each is a parody. The modern original is in `parody`, and it is real. The seventh-century
 * version is the chronicle's own and nobody is recorded saying it; what makes it land is that
 * the age had the thing itself, and that part is in `nature` under RECORD, with its source.
 * `nature` runs TODAY (the original), RECORD (what the seventh century really had),
 * INVENTION (what the chronicle made up). `arc` is who says it in the chronicle.
 *
 * To add one: copy an entry, keep the three labels, and give the source of every RECORD line.
 * Aliases are the slogan's own wording only, so they never steal a person's or a place's link.
 */

import type { Person } from '$lib/people';

const slogan = (p: Omit<Person, 'entity' | 'conceptKind'> & { parody: NonNullable<Person['parody']> }): Person => ({
	entity: 'concept',
	conceptKind: 'slogan',
	...p
});

export const SLOGANS: Person[] = [
	/* ------------------------------------------------------------ the West (Tang) */
	slogan({
		id: 'slogan-great-rejuvenation',
		name: 'The Great Rejuvenation of the Chinese Dynasty',
		korean: '중화왕조위대부흥',
		hanja: '中華王朝偉大復興',
		kingdom: 'tang',
		title: 'Watchword of the Second Emperor’s court',
		parody: {
			of: 'The Great Rejuvenation of the Chinese Nation',
			native: '中华民族伟大复兴 · 중화민족위대부흥',
			from: 'The People’s Republic of China; the centre of Xi Jinping’s “Chinese Dream”, 2012'
		},
		tagline: 'One word changed. There is no nation yet to rejuvenate, only a house, and the house wants Liaodong back.',
		nature:
			'TODAY: the great rejuvenation of the Chinese nation is the governing promise of the People’s Republic, put at the centre of Xi Jinping’s “Chinese Dream” in 2012. The humiliation is over, and what was lost comes back. RECORD: the seventh century had the argument ready. China was one again in 589 after most of four centuries in pieces. In 607 the minister Pei Ju told the Sui emperor that Goguryeo’s land had been Chinese under the old commanderies and ought to be again (Book of Sui, life of Pei Ju). In 645 the Second Emperor said it himself on the road east: “Liaodong was Chinese land. Sui sent out four armies and could not take it” (遼東本中國之地 隋氏四出師而不能得, Zizhi Tongjian, year 645). INVENTION: the eight characters. Nobody then spoke of a nation (民族), a word of the nineteenth century. The parody puts back what there was: a dynasty (王朝).',
		arc: 'Written on the banners that leave Luoyang in 645 and read out by heralds at every river crossing. It is barely a joke. The Second Emperor means every word, and so does every man on the far bank who calls the same land his by the same reasoning: see Make Goguryeo Great Again.',
		events: [
			{ year: 607, label: 'Pei Ju argues to the Sui court that Goguryeo sits on old Chinese land.' },
			{ year: 645, label: 'The Second Emperor says it on the march: Liaodong was Chinese land.' }
		],
		aliases: ['The Great Rejuvenation of the Chinese Dynasty', 'Great Rejuvenation of the Chinese Dynasty', '중화왕조위대부흥', '中華王朝偉大復興']
	}),
	slogan({
		id: 'slogan-prince-of-qin',
		name: 'Without the Prince of Qin, There Would Be No New China',
		korean: '진왕이 없으면 신중국도 없다',
		hanja: '沒有秦王就沒有新中國',
		kingdom: 'tang',
		title: 'Marching song of the Second Emperor’s army',
		parody: {
			of: 'Without the Communist Party, There Would Be No New China',
			native: '没有共产党就没有新中国',
			from: 'Song by Cao Huoxing, 1943'
		},
		tagline: 'He has been emperor for nineteen years and still likes the old title best. The army knows which song to sing.',
		nature:
			'TODAY: a song written in 1943 by Cao Huoxing, then nineteen, and sung in the schools of the People’s Republic ever since. The word “new” was added in 1950. RECORD: Li Shimin was made Prince of Qin (秦王) in 618, the year his father founded the dynasty, and won the wars that kept it founded. His soldiers made a song of it, The Prince of Qin Breaks the Ranks (秦王破陣樂). As emperor he had it set as a court dance in 633, for a hundred and twenty men in armour with halberds, and it was played at state banquets afterwards as the Dance of the Seven Virtues (Old Book of Tang, treatise on music). So the real court already sang, to drums, that there was no Tang without him. INVENTION: the sentence, whose grammar is modern Chinese.',
		arc: 'Sung by the ranks on the road to Liaodong in 645. The Second Emperor ends his own sentences with the old title, and no general has ever been demoted for humming along.',
		events: [
			{ year: 618, label: 'Li Shimin is made Prince of Qin.' },
			{ year: 633, label: 'The Prince of Qin Breaks the Ranks becomes a court dance.' }
		],
		aliases: [
			'Without the Prince of Qin, There Would Be No New China',
			'Without the Prince of Qin',
			'진왕이 없으면 신중국도 없다',
			'沒有秦王就沒有新中國',
			'The Prince of Qin Breaks the Ranks',
			'秦王破陣樂'
		]
	}),
	slogan({
		id: 'slogan-one-dynasty-two-systems',
		name: 'One Dynasty, Two Systems',
		korean: '일조양제',
		hanja: '一朝兩制',
		kingdom: 'tang',
		title: 'Promise of the Eastern Protectorate',
		parody: {
			of: 'One Country, Two Systems',
			native: '一国两制 · 일국양제',
			from: 'Deng Xiaoping, early 1980s; applied to Hong Kong in 1997 and Macau in 1999'
		},
		tagline: 'Your chiefs keep their seals. The seals are ours now. Nothing will change, for a while.',
		nature:
			'TODAY: Deng Xiaoping’s formula for taking back Hong Kong and Macau: one country, and inside it a place that keeps its own laws and markets, unchanged for fifty years. RECORD: Tang had a name for the arrangement, the loose rein (羈縻). A conquered land is cut into Tang prefectures on paper, and its own chiefs are named the governors. Baekje in 660 became five commanderies under Ungjin, later governed by Prince Yung, a son of its last king. In 663 Silla itself was written down as the Great Commandery of Gyerim, with its king as the governor. In 668 Goguryeo became nine commanderies, forty-two prefectures and a hundred counties under the Andong Protectorate-General (安東都護府) at Pyongyang, “its chiefs of merit made governors and magistrates, to rule the people together with Chinese officials” (Old Book of Tang). The protectorate left Pyongyang for Liaodong in 676, eight years later. INVENTION: the four characters.',
		arc: 'Read out at Pyongyang in 668 to the men who have just lost a kingdom. It is the offer Gum Mojam refuses. Hong Kong was promised fifty years; the Eastern Protectorate names no term at all, which the clerks who draft it consider the generous part.',
		events: [
			{ year: 660, label: 'Baekje is written down as five Tang commanderies.' },
			{ year: 663, label: 'Silla is written down as the Great Commandery of Gyerim.' },
			{ year: 668, label: 'The Andong Protectorate-General is set at Pyongyang.' },
			{ year: 676, label: 'The protectorate leaves Pyongyang for Liaodong.' }
		],
		aliases: ['One Dynasty, Two Systems', '일조양제', '一朝兩制']
	}),
	slogan({
		id: 'slogan-pacified-baekje',
		name: 'Great Tang Has Pacified Baekje',
		korean: '대당평백제',
		hanja: '大唐平百濟',
		kingdom: 'tang',
		title: 'Inscription of the Tang command at Sabi',
		parody: {
			of: 'Mission Accomplished',
			from: 'Banner behind George W. Bush on the USS Abraham Lincoln, 1 May 2003'
		},
		tagline: 'Cut into a Baekje pagoda in 660. The war had three years left.',
		nature:
			'TODAY: the banner hung behind an American president on an aircraft carrier six weeks into the Iraq war, which lasted eight more years. RECORD: this one is real, letter for letter. A month after Sabi fell in 660, the Tang command had its victory cut into the first storey of the stone pagoda at Jeongnim temple, in the middle of the Baekje capital: the Inscription of Great Tang Pacifying the Country of Baekje (大唐平百濟國碑銘), dated the fifteenth day of the eighth month, composed by He Suiliang and written out by Quan Huaisu. It is still there. The Baekje armies of restoration under Gwishil Boksin, the monk Dochim and Prince Pung rose the same year and held the field until 663. INVENTION: nothing but the comparison.',
		arc: 'The masons are still on the scaffold when the first western fortress shuts its gates again. Baekje men learn to read the five characters as a date: the day the second war began.',
		events: [
			{ year: 660, label: 'Sabi falls. A month later the inscription is cut into the pagoda.' },
			{ year: 663, label: 'The Baekje restoration ends at the White River.' }
		],
		aliases: ['Great Tang Has Pacified Baekje', '대당평백제', '大唐平百濟', '대당평백제국비명', '大唐平百濟國碑銘']
	}),

	/* ------------------------------------------------------------ the East (Yamato) */
	slogan({
		id: 'slogan-yamato-spirit-tang-technique',
		name: 'Yamato Spirit, Tang Technique',
		korean: '화혼당재',
		hanja: '和魂唐才',
		kingdom: 'yamato',
		title: 'Watchword of the Eastern Prince’s reformers',
		parody: {
			of: 'Japanese Spirit, Western Technique',
			native: '和魂洋才 · 화혼양재 (Wakon Yōsai)',
			from: 'Meiji Japan, after 1868'
		},
		tagline: 'Keep the heart, copy the law codes. Meiji said it of Europe. The seventh century did it first, with Tang.',
		nature:
			'TODAY: Wakon Yōsai was Meiji Japan’s answer to the black ships: take Europe’s guns, law and railways, and keep the Japanese heart. It was itself a rework of an older phrase, Wakon Kansai (和魂漢才), Japanese spirit with Chinese learning, which tradition credits to the ninth-century scholar Sugawara no Michizane. RECORD: the seventh century is when Yamato first did it. Embassies went to the Sui from 600 and to the Tang from 630, and the students who came home wrote the Taika reforms of 645 and 646: land and people to the throne, a census, taxes in kind, a capital on a grid, all on the Tang pattern. INVENTION: 唐 in place of 洋. The parody only moves the slogan back to the first time it was true.',
		arc: 'What the Eastern Prince’s reformers say to the old clans when another shipload of law codes comes in. The clans notice that the technique arrives every year and the spirit is never itemised.',
		events: [
			{ year: 630, label: 'The first Yamato embassy to the Tang.' },
			{ year: 645, label: 'The Taika reforms begin.' }
		],
		aliases: ['Yamato Spirit, Tang Technique', '화혼당재', '和魂唐才', 'Wakon Tōsai']
	}),
	slogan({
		id: 'slogan-leave-wa-enter-hua',
		name: 'Leave Wa, Enter Hua',
		korean: '탈왜입화',
		hanja: '脫倭入華',
		kingdom: 'yamato',
		title: 'Watchword of the court that changed its name',
		parody: {
			of: 'Leave Asia, Enter Europe',
			native: '脱亜入欧 · 탈아입구 (Datsu-A Nyū-Ō)',
			from: 'Meiji Japan; after the editorial “Leaving Asia”, 1885'
		},
		tagline: 'A country drops the name its neighbours gave it and asks to be seated with the civilised.',
		nature:
			'TODAY: Datsu-A Nyū-Ō is the Meiji slogan for quitting a backward Asia and joining the powers of Europe. It grew from the editorial “Leaving Asia” (脱亜論) of 1885, usually credited to Fukuzawa Yukichi. RECORD: Wa (倭) was the name China had given the islands. About 670 the court stopped answering to it. Samguk Sagi, under 670: “The country of Wa changed its name to Nihon, saying that it lies near where the sun rises” (倭國更號日本 自言近日所出以爲名). The Old Book of Tang adds that some said Wa “disliked its own name as inelegant and changed it” (倭國自惡其名不雅 改爲日本). INVENTION: the four characters. Leaving Wa is the record. Entering Hua (華), the civilised centre, is what the new name, the new codes and the new capital were meant to buy.',
		arc: 'Said at the Eastern Prince’s court by men in new Tang caps. The Tang histories go on filing them under Eastern Barbarians, in the same chapter as before, one entry down.',
		events: [{ year: 670, label: 'Wa changes its name to Nihon, by the Samguk Sagi’s date.' }],
		aliases: ['Leave Wa, Enter Hua', '탈왜입화', '脫倭入華']
	}),
	slogan({
		id: 'slogan-co-prosperity',
		name: 'The Greater Eastern Barbarian Co-Prosperity Sphere',
		korean: '대동이공영권',
		hanja: '大東夷共榮圈',
		kingdom: 'yamato',
		title: 'Banner of the fleet for the White River',
		parody: {
			of: 'The Greater East Asia Co-Prosperity Sphere',
			native: '大東亜共栄圏 · 대동아공영권',
			from: 'Imperial Japan, 1940'
		},
		tagline: 'One character from the original. A rescue fleet, a client king, and prosperity for everyone, in that order.',
		nature:
			'TODAY: announced in 1940 by Japan’s foreign minister Matsuoka Yōsuke: Asia for the Asians, led from Tokyo. RECORD: 東亞 is East Asia. 東夷, the Eastern Barbarians, is the heading under which the Tang histories file Goguryeo, Baekje, Silla and Wa together. And Yamato did cross the sea in a neighbour’s name. Prince Pung of Baekje had lived at the Yamato court for some thirty years when it sent him home in 662 with ships and soldiers to be king of a restored Baekje, and in 663 it sent, by the Nihon Shoki’s count, twenty-seven thousand men more. At the mouth of the White River the Tang fleet “met the Wa troops, fought four times and won, and burned four hundred of their ships; smoke and flame filled the sky and the sea ran red” (Old Book of Tang, life of Liu Rengui). INVENTION: the name. Yamato’s own chronicle calls the expedition the rescue of a tributary. The parody says what that kind of rescue is usually called afterwards.',
		arc: 'Painted on the lead ship’s sail on the way out. Nobody in Baekje asked what the sphere would be called, or who would be at the centre of it.',
		events: [
			{ year: 662, label: 'Yamato sends Prince Pung home with a fleet.' },
			{ year: 663, label: 'Four hundred ships burn at the mouth of the White River.' }
		],
		aliases: ['The Greater Eastern Barbarian Co-Prosperity Sphere', 'Greater Eastern Barbarian Co-Prosperity Sphere', '대동이공영권', '大東夷共榮圈']
	}),

	/* ------------------------------------------------------------ Goguryeo */
	slogan({
		id: 'slogan-damul',
		name: 'Make Goguryeo Great Again',
		korean: '고구려를 다시 위대하게',
		kingdom: 'goguryeo',
		title: 'Watchword of the war party',
		parody: {
			of: 'Make America Great Again',
			from: 'Ronald Reagan’s campaign, 1980; Donald Trump’s, 2016'
		},
		tagline: 'Four words on a red cap. Goguryeo needed one, and had it from its first reign.',
		nature:
			'TODAY: “Let’s make America great again” was Ronald Reagan’s line in 1980. Donald Trump cut it to four words and put it on a cap in 2016. RECORD: Goguryeo had the word from the start. When Song Yang yielded his country to Jumong, the land was renamed Damul, “for in the Goguryeo tongue, winning back old land is called damul” (麗語謂復舊土爲多勿, Samguk Sagi, Dongmyung year 2). INVENTION: that the war party of the 640s makes the founder’s word its whole programme. The cap is a feather cap.',
		arc: 'Yeon Gesomun quotes only Goguryeo’s own kings, and this is the oldest word they left him. He named his horse for it. His men shout it across the Liao at an army whose banners say the same thing in more characters. Both sides are recovering the same ground.',
		events: [{ year: -36, label: 'Song Yang yields. His land is renamed Damul.' }],
		// not 'Damul' or 다물: that name is his horse's (`animals.ts`), and 다물 is also inside a common verb
		aliases: ['Make Goguryeo Great Again', '고구려를 다시 위대하게']
	}),
	slogan({
		id: 'slogan-build-the-wall',
		name: 'Build the Wall',
		korean: '장성을 쌓아라',
		hanja: '築長城',
		kingdom: 'goguryeo',
		title: 'Order of the day on the western march',
		parody: {
			of: 'Build the Wall',
			from: 'Donald Trump’s campaign rallies, 2016'
		},
		tagline: 'A thousand li, sixteen years, and Goguryeo paid for it.',
		nature:
			'TODAY: the chant of the 2016 rallies: a wall the length of the southern border, and the neighbour would pay for it. RECORD: Goguryeo built one. In 631 Tang envoys pulled down the mound of Sui war dead that Goguryeo kept as a monument. King Youngryu took the hint and began a wall “from Buyeo fortress in the north-east to the sea in the south-west, more than a thousand li”, sixteen years in the building (Samguk Sagi, Youngryu year 14). Yeon Gesomun was sent to oversee the work in 642. The Samguk Yusa remembers who paid: “the men at the labour, the women at the plough” (男役女耕). In 645 the Tang army crossed the Liao all the same. INVENTION: the chant.',
		arc: 'Shouted down the line of the Western Wall by overseers with plumb lines. The conscripts add the second half under their breath: and who pays.',
		events: [
			{ year: 631, label: 'Tang levels the mound of Sui bones. The wall is begun.' },
			{ year: 642, label: 'Yeon Gesomun is sent to oversee it.' },
			{ year: 647, label: 'The wall is finished.' }
		],
		// the English is an ordinary phrase in a story with a wall in it, so only the Korean links
		aliases: ['장성을 쌓아라', '築長城']
	}),

	/* ------------------------------------------------------------ Silla */
	slogan({
		id: 'slogan-yumla-silla',
		name: 'Yumla Silla',
		korean: '염라신라',
		hanja: '閻羅新羅',
		kingdom: 'silla',
		title: 'What the Daeya garrison calls home',
		parody: {
			of: 'Hell Joseon',
			native: '헬조선',
			from: 'South Korean internet slang, about 2015'
		},
		tagline: 'Hell has a king who judges the dead. Silla does the judging before you are born.',
		nature:
			'TODAY: 헬조선 is what young South Koreans began calling their country about 2015: a place where birth decides the school, the job and the flat, named for the last royal dynasty to say that nothing has changed since. RECORD: Silla wrote it down as law. The Bone Rank System fixed by birth the office a man could reach, the width of his house and the colour of his coat. “Silla counts bones before it uses a man. If he is not of the kin, no talent and no deed will carry him over” (新羅用人論骨品 苟非其族 雖有鴻才傑功 不能踰越): Sul Gedu, in the Samguk Sagi. And Daeya fell in 642 because its True Bone governor, Kim Pumsuk, took the wife of his own officer Gumil, who fired the storehouses when Baekje came (Samguk Sagi, life of Jukjuk). INVENTION: the word. Yumla is the king who judges the dead. It rhymes in Korean, which is most of why it spread.',
		arc: 'Coined on the wall at Daeya by men of the fourth head rank, posted there because purple does not post itself to die. It is how they explain the Bone Rank System to a new man: you are already sentenced, and this is only where you serve it.',
		events: [{ year: 642, label: 'Daeya falls, betrayed from inside over a True Bone’s appetite.' }],
		aliases: ['Yumla Silla', '염라신라', '閻羅新羅', 'Hell Silla']
	}),
	slogan({
		id: 'slogan-leave-silla',
		name: 'Leave Silla',
		korean: '탈신라',
		hanja: '脫新羅',
		kingdom: 'silla',
		title: 'Advice of the sixth head rank',
		parody: {
			of: 'Escape Joseon',
			native: '탈조선',
			from: 'South Korean internet slang, about 2015'
		},
		tagline: 'If the bones cannot be changed, change the country. One man on record did.',
		nature:
			'TODAY: 탈조선 is the companion of 헬조선: if the country cannot be fixed, emigrate. RECORD: Sul Gedu did it in 621. The Samguk Sagi has him at a drinking table with four friends, each naming his ambition. His was to go west, “do a deed the age has not seen”, and walk in and out at the emperor’s side. He hid aboard a merchant ship for Tang, served there for twenty-four years, and died in 645 at Stallion Mountain, fighting Goguryeo for the Second Emperor, who wept, laid his own robe over the body and made him a general after death. INVENTION: the two syllables put in front of the kingdom’s name.',
		arc: 'Said in Surabol’s wine shops by men who will not go, about the one who did. Yumla Silla names the place; this names the way out.',
		events: [
			{ year: 621, label: 'Sul Gedu stows away on a ship for Tang.' },
			{ year: 645, label: 'He dies at Stallion Mountain and is made a general.' }
		],
		// “leave Silla alone” is already in the story, so only the Korean links
		aliases: ['탈신라', '脫新羅']
	}),
	slogan({
		id: 'slogan-bone-spoon',
		name: 'The Bone Spoon',
		korean: '골수저',
		kingdom: 'silla',
		title: 'Surabol’s word for luck',
		parody: {
			of: 'Gold Spoon, Dirt Spoon',
			native: '금수저 · 흙수저 (수저계급론)',
			from: 'South Korean slang, about 2015'
		},
		tagline: 'Sacred-bone spoon, true-bone spoon, head-rank spoon. Silla ranked the spoons by statute.',
		nature:
			'TODAY: the spoon theory of class sorts people as gold, silver, bronze or dirt by what their parents own, after the English “born with a silver spoon”. RECORD: in Silla the sorting was law. Sacred Bone (聖骨) could reign. True Bone (眞骨) could hold the five highest offices. Under them stood head ranks six, five and four, each with its ceiling. The Sacred Bone ran out in 654: “from the founder Hyukgose to Jinduk, twenty-eight kings, are called Sacred Bone; from Muyeol to the last king, True Bone” (Samguk Sagi). A decree of 834 survives that lists by rank what a person’s clothes, cart, house and tableware may be made of, and gold and silver vessels are forbidden below the royal house. INVENTION: the word. The spoon itself was regulated.',
		arc: 'Nobody in Surabol asks what a man’s father owns. They ask which spoon he was born with, and look at his sleeve for the answer.',
		events: [
			{ year: 654, label: 'Queen Jinduk dies, the last of the Sacred Bone.' },
			{ year: 834, label: 'A royal decree fixes dress, carts, houses and vessels by rank.' }
		],
		aliases: ['The Bone Spoon', 'bone spoon', '골수저', '성골수저', '진골수저']
	}),
	slogan({
		id: 'slogan-sixth-heads-unite',
		name: 'Sixth Heads of Surabol, Unite!',
		korean: '서라벌의 육두품이여, 단결하라',
		kingdom: 'silla',
		title: 'Manifesto nobody signed',
		parody: {
			of: 'Workers of the World, Unite!',
			native: 'Proletarier aller Länder, vereinigt euch! · 만국의 노동자여, 단결하라',
			from: 'Marx and Engels, The Communist Manifesto, 1848'
		},
		tagline: 'You have nothing to lose but the ceiling over the sixth office.',
		nature:
			'TODAY: the last line of the Communist Manifesto. The workers have nothing to lose but their chains. RECORD: the sixth head rank (六頭品) was the top of everything below the bones. A sixth-head man could rise to Achan, the sixth of Silla’s seventeen office ranks, and no further; the five above it were for True Bone alone (Samguk Sagi, treatise on offices). The rank did much of Silla’s reading and writing. Wonhyo is counted among them by the usual reading of his family, and Sul Gedu, who left, says so of himself. INVENTION: the call, and the thought that they would ever answer it. The record shows sixth-head men doing what clever people under a ceiling usually do: serving it, praying, or sailing away.',
		arc: 'Written on a wall near the Surabol market one night and scrubbed off by morning, by sixth-head clerks. The joke the fourth head rank tells about it is that the sixth would first need a meeting to settle the seating.',
		aliases: ['Sixth Heads of Surabol, Unite!', 'Sixth Heads of Surabol, Unite', '서라벌의 육두품이여, 단결하라', '육두품이여, 단결하라']
	}),
	slogan({
		id: 'slogan-our-wish-is-one-rule',
		name: 'Our Wish Is One Rule',
		korean: '우리의 소원은 일통',
		kingdom: 'silla',
		title: 'Song of the Silla ranks',
		parody: {
			of: 'Our Wish Is Unification',
			native: '우리의 소원은 통일',
			from: 'Song of 1947; words by An Seok-ju, music by An Byeong-won'
		},
		tagline: 'The modern word read backwards. It unified the south, and left the north for another song.',
		nature:
			'TODAY: the song both Koreas know, written in 1947 and sung wherever the two halves of the peninsula are in one room. RECORD: the seventh century’s word was iltong (一統), one rule. King Sinmun, answering a Tang complaint in 692 about his grandfather’s temple name, wrote that Muyeol with Kim Yushin “made Samhan one rule” (一統三韓, Samguk Sagi, Sinmun year 12). Yushin on his deathbed in 673: “Now Samhan is one house” (三韓爲一家). The one rule stopped at the river under Pyongyang. The north became Balhae in 698, and Korean historians call what followed the age of the Northern and Southern States. INVENTION: the song. 일통 is only 통일 with its syllables changed round, which is the joke and also the difference.',
		arc: 'Sung by Silla’s levies on the road to Sabi and again on the road to Pyongyang, to a tune that makes hard men look at their boots. The last verse is never quite finished.',
		events: [
			{ year: 673, label: 'Kim Yushin, dying: Samhan is one house.' },
			{ year: 692, label: 'King Sinmun writes “one rule over Samhan” to the Tang.' },
			{ year: 698, label: 'Balhae rises in the north.' }
		],
		// 삼한일통 itself is said in earnest in the story and is not this entry's to link
		aliases: ['Our Wish Is One Rule', '우리의 소원은 일통']
	}),

	/* ------------------------------------------------------------ all three kingdoms */
	slogan({
		id: 'slogan-great-river-stupid',
		name: 'It’s the Great River, Stupid',
		korean: '문제는 한가람이야, 바보야',
		kingdom: 'other',
		title: 'The whole of Samhan strategy, on one line',
		parody: {
			of: 'It’s the Economy, Stupid',
			native: '문제는 경제야, 바보야',
			from: 'James Carville, for Bill Clinton’s campaign, 1992'
		},
		tagline: 'Three kingdoms, one river. Whoever holds it is winning, and everything else is commentary.',
		nature:
			'TODAY: a note pinned up in a campaign office in 1992 so that nobody would forget what the election was about. RECORD: the Great River is the one later mouths call the Han. Baekje was founded on it and lost it to Goguryeo in 475, along with King Gaero’s head. Baekje and Silla took it back together in 551. Silla took Baekje’s half in 553, and killed King Sung when he came to answer for it, at Gwansan in 554. With the river went the best rice land on the peninsula and, at Danghang, the one Silla harbour that faces Tang. Every alliance and betrayal of the next hundred years is a move for that valley. INVENTION: the sentence.',
		arc: 'What an old soldier in any of the three armies says when a young one starts explaining the war by honour, ancestors or the will of heaven.',
		events: [
			{ year: 475, label: 'Goguryeo takes the river and King Gaero’s head.' },
			{ year: 553, label: 'Silla takes the river from its own ally.' },
			{ year: 554, label: 'King Sung of Baekje dies at Gwansan.' }
		],
		aliases: ['It’s the Great River, Stupid', "It's the Great River, Stupid", '문제는 한가람이야, 바보야', '문제는 한강이야, 바보야']
	}),
	slogan({
		id: 'slogan-is-this-a-country',
		name: 'Is This a Country?',
		korean: '이게 나라냐',
		kingdom: 'other',
		title: 'Question of every crowd, in three kingdoms',
		parody: {
			of: 'Is This a Country?',
			native: '이게 나라냐',
			from: 'South Korea, the candlelight protests of 2016 and 2017'
		},
		tagline: 'The one slogan that crosses thirteen centuries without changing a letter.',
		nature:
			'TODAY: the placard of the candlelight winter of 2016 and 2017, when crowds filled central Seoul every Saturday until a president was removed. Five syllables and a question. RECORD: each kingdom gave its people the occasion. Silla, 647: the High Councillor Bidam raised an army on the cry that “a woman ruler cannot govern well” (女主不能善理, Samguk Sagi). Baekje, 656: the minister Sunchung warned King Euija off his drinking and died in prison for it (Samguk Sagi). Goguryeo, 666: Yeon Gesomun’s sons fought over his seat, and the eldest, Yeon Namseng, came home with the Tang army behind him. INVENTION: that anyone shouted it. No slogan of a seventh-century crowd survives. The records keep what ministers wrote.',
		arc: 'It needs no translating into the seventh century, and that is the joke. The chronicle keeps it for people with no seat in the hall: once in each kingdom, each time on the night the hall has failed them.',
		events: [
			{ year: 647, label: 'Silla: Bidam’s rebellion against Queen Sunduk.' },
			{ year: 656, label: 'Baekje: Sunchung dies in prison.' },
			{ year: 666, label: 'Goguryeo: Yeon Gesomun’s sons turn on each other.' }
		],
		aliases: ['Is This a Country?', 'Is this a country?', '이게 나라냐']
	})
];
