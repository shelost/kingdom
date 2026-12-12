/**
 * The Three Han (Mahan, Jinhan, Byeonhan): the south before the kingdoms, as wiki ideas.
 *
 * Almost everything known of them is one chapter of a Chinese history, the account of the Han in
 * Records of the Three Kingdoms 30 (三國志 魏書 東夷傳 韓, written about 280), and what the graves
 * give back. Each entry says which lines are that record, which are finds, and which are the
 * chronicle's own reading. The ways of living among them (the sodo, the bird pole, the bound head,
 * the beads, the wings) sit on the wiki's Culture shelf. The models of the things named here stand in the relic hall, in the row
 * called Sodo.
 *
 * In the chronicle "Samhan" means Goguryeo, Baekje and Silla together, which is how the seventh
 * century itself used the word. These entries are about the older three.
 */

import type { Person } from '$lib/people';

const idea = (p: Omit<Person, 'entity' | 'conceptKind' | 'ideaBook' | 'kingdom'> & { kingdom?: Person['kingdom'] }): Person => ({
	entity: 'concept',
	conceptKind: 'idea',
	ideaBook: 'kfa',
	kingdom: 'other',
	...p
});

/** A way of living rather than an idea: it sits on the wiki's Culture shelf (see `culture.ts`). */
const custom = (
	kind: NonNullable<Person['cultureKind']>,
	p: Omit<Person, 'entity' | 'kingdom'> & { kingdom?: Person['kingdom'] }
): Person => ({ kingdom: 'other', ...p, entity: 'culture', cultureKind: kind });

export const SAMHAN_CULTURE: Person[] = [
	idea({
		id: 'threehan',
		name: 'The Three Han',
		korean: '마한·진한·변한',
		hanja: '馬韓·辰韓·弁韓',
		title: 'The south before the kingdoms',
		tagline: 'Seventy-eight small countries south of the commanderies, with chiefs, priests and no king worth the name.',
		nature:
			'RECORD: Records of the Three Kingdoms 30 says the Han live south of Daifang, between the two seas, and are of three kinds. Mahan in the west has fifty-four countries, the great ones of ten thousand households and the small of a few thousand. Jinhan and Byeonhan in the east have twelve each. They farm rice, raise silkworms, and live in earth houses shaped like grave mounds, with the door in the roof. They do not kneel or bow. FINDS: bronze bells and mirrors, duck-shaped pots, beads by the thousand, bundles of iron plates. THE NAME: by the seventh century both Tang and the kingdoms used Samhan (三韓) for Goguryeo, Baekje and Silla together, and the chronicle uses it that way. These three are the older owners of the word.',
		arc: 'Baekje grows out of one of the fifty-four countries of Mahan and swallows the rest. Silla grows out of Saro, one of the twelve of Jinhan. Gaya is what the twelve of Byeonhan become, and never becomes one kingdom at all. What the three leave to the age of the wars is older than any throne in it: ground that a chief may not enter, a priest who is not a chief, the bird on the pole, iron as money, and a habit of sending the dead off with wings.',
		events: [
			{ year: -108, label: 'Old Joseon falls to Han. Its people come south, and the commanderies sit north of the Han countries.' },
			{ year: 246, label: 'The Han chiefs attack the commandery at Giri. The governor of Daifang is killed; the Han are broken.' },
			{ year: 280, label: 'About now the account of the Han is written down in the Records of the Three Kingdoms.' }
		],
		aliases: ['Three Han', 'The Three Han', 'Mahan', 'Jinhan', 'Byeonhan', 'Byeonjin', '마한', '진한', '변한', '변진', '원삼국', 'Samhan confederacy', 'Proto–Three Kingdoms']
	}),
	custom('site', {
		id: 'sodo',
		origin: 'korea', region: 'south',
		name: 'Sodo',
		korean: '소도',
		hanja: '蘇塗',
		ideaFaith: 'musok',
		title: 'The ground a chief may not enter',
		tagline: 'A town set apart, a great tree, bells and a drum. Whoever runs into it is not given back.',
		nature:
			'RECORD: “Each country has a separate town, called a sodo. They set up a great tree, hang bells and a drum on it, and serve the spirits. All who flee into it are not returned, and so they are fond of thieving.” (諸國各有別邑 名之爲蘇塗 立大木 縣鈴鼓 事鬼神 諸亡逃至其中 皆不還之.) The Chinese writer adds that it is something like a Buddhist temple, though what is done there is different. That is the whole record. READING: a few sites are read as sodo: the rings of ditches round a pit where a great tree stood at Iksan Yeongdeung-dong (2nd–3rd century), and the ditched ring with a post at its middle at Hongseong Seoktaek-ri (Lee Jong-cheol 2023). Also READING: the forked pole with two birds on a bronze of the same age from Daejeon, and the sotdae of later villages, are usually taken as the same tree. INVENTION: the stones at the foot, the straw rope, and what is said inside.',
		arc: 'The first sanctuary on the peninsula, and the first limit on a chief: there is a line on the ground, and his men stop at it. The record’s complaint is the point. A thief who reaches the tree belongs to the spirits and not to the man he robbed. Every later refuge in the chronicle is a sodo with another roof on it: the mudang’s hut where the knife hangs, the temple yard, the shrine a king will not burn. In the chronicle it is Dangun’s bell that opens one, and the bells on the tree are its children.',
		aliases: ['Sodo', '소도', '蘇塗', 'the sacred town', 'the great tree']
	}),
	idea({
		id: 'cheongun',
		name: 'The Heaven Lord',
		korean: '천군',
		hanja: '天君',
		ideaFaith: 'musok',
		title: 'Cheongun, priest of the Han countries',
		tagline: 'One person in each country who leads the offering to the god of Heaven, and who is not the chief.',
		nature:
			'RECORD: “They believe in spirits. In each capital one person is set up to preside over the offerings to the god of Heaven, and is called the Heaven Lord.” (信鬼神 國邑各立一人主祭天神 名之天君.) The record does not say whether the Cheongun is a man or a woman, how one is chosen, or what the god of Heaven is called. FINDS: the eight-branched bells, the pole-top bells and the fine-lined mirrors of the centuries before are the gear of such a person, worn and shaken. READING: that the Cheongun kept the sodo. The record sets the two sentences side by side and does not join them.',
		arc: 'Old Joseon’s Dangun was priest and king in one body. Among the Han the two have come apart: a chief for taxes, walls and war, and a Cheongun for Heaven. It is the oldest separation of powers the peninsula has, and nobody planned it. The chief cannot make the offering, and the Cheongun cannot raise a levy. The mudang of the chronicle come down from the Cheongun, and the Gukmu of Goguryeo is one who was taken back into a court. What neither half can do alone is the thing the old bell remembers: stand before Heaven and rule the land in the same breath. The Han countries live four hundred years without anyone who can.',
		aliases: ['Cheongun', 'Heaven Lord', 'The Heaven Lord', '천군', '天君', 'Chungun']
	}),
	idea({
		id: 'sinji',
		name: 'Sinji and Eupcha',
		korean: '신지·읍차',
		hanja: '臣智·邑借',
		title: 'The chiefs of the Han countries',
		tagline: 'Great chiefs and small ones, who live among their people and cannot make them obey.',
		nature:
			'RECORD: “Each has its chief. The great ones call themselves Sinji, the next Eupcha.” Jinhan and Byeonhan keep five grades between them: Sinji, Heomcheuk, Beonye, Salhae, Eupcha. “Their custom has little order. The capitals have their leaders, but the villages live mixed together and cannot well be governed.” Over Mahan there is a Jin King (辰王) at Mokji, and the twelve countries of Jinhan are said to be subject to him: “the Jin King is always a man of Mahan, and the line is handed down; the Jin King may not set himself up as king.” Nobody has explained that last sentence.',
		arc: 'A king whom twelve countries are subject to, and who is not allowed to make himself king. The record leaves it there, and it reads like the shape of the south for the next four hundred years: Gaya never has one king, Silla’s kings rule for centuries with a council that can say no, and the hwabek sits by unanimous vote. The south is used to a chair at the top that no one man is trusted to fill.',
		aliases: ['Sinji', 'Eupcha', '신지', '읍차', '臣智', '邑借', 'Jin King', '진왕', '辰王', 'Mokji', '목지국']
	}),
	idea({
		id: 'hanrites',
		name: 'The Sowing and Harvest Rites',
		korean: '오월제·시월제',
		hanja: '五月祭·十月祭',
		ideaFaith: 'musok',
		title: 'The fifth month and the tenth',
		tagline: 'When the seed is in and when the crop is home, everyone sings, dances and drinks for days without stopping.',
		nature:
			'RECORD: “In the fifth month, when the sowing is done, they make offerings to the spirits. They gather in crowds, sing and dance, and drink day and night without rest. In the dance dozens rise together and follow one another, stamping the ground, bending low and rising, hands and feet in time; the rhythm is like the bell dance. In the tenth month, when the farm work is finished, they do the same again.” The north has its own: Goguryeo’s Dongmaeng in the tenth month, Buyeo’s Yeonggo in the twelfth, the Ye’s Mucheon. READING: the fifth-month rite is the ancestor of Dano, the tenth-month rite of the harvest moon and of the village gut.',
		arc: 'The line dance of the record is still danced: a ring of people stamping the ground in step is ganggangsullae and the farmers’ band both. In the chronicle it is why a mudang’s rite is never quiet, and why the armies of the south stop for the tenth month whether their generals like it or not.',
		aliases: ['Fifth-month rite', 'Tenth-month rite', '오월제', '시월제', '수릿날', '상달', 'Dongmaeng', 'Yeonggo', 'Mucheon', '동맹', '영고', '무천']
	}),
	custom('site', {
		id: 'sotdae',
		origin: 'korea', region: 'south',
		name: 'Sotdae',
		korean: '솟대',
		ideaFaith: 'musok',
		title: 'The bird on the pole',
		tagline: 'A tall pole at the edge of the village with a wooden bird on top, looking out.',
		nature:
			'FINDS: a bronze of about the third century BCE found at Daejeon shows a man ploughing on one face and, on the other, two birds sitting on a forked tree. Wooden birds cut for pole tops have come out of wet ground of the same age. RECORD: the great tree of the sodo, with its bells and drum. LATER: villages across the south raised a pole with one to three wooden ducks at the entrance, beside the jangseung, into the twentieth century, and called it sotdae, jimdae or byeoksu. READING: that these are one custom two thousand years long. The name sotdae itself is not written down before Joseon.',
		arc: 'The bird goes between: it is at home in water, on the ground and in the sky, so it carries what people cannot. It takes the dead up, which is why the Byeonhan bury feathers, and it brings rain down, which is why the bird on the pole is a duck. The feathers on a jougwan, the crow in Goguryeo’s sun and the wings on the gold caps of Silla are the same bird, promoted.',
		aliases: ['Sotdae', '솟대', '짐대', 'bird pole', 'Jimdae']
	}),
	idea({
		id: 'byeonhaniron',
		name: 'The Iron of Byeonhan',
		korean: '변한의 철',
		hanja: '弁韓鐵',
		title: 'Iron as money',
		tagline: 'The south digs iron, and the Han, the Ye, the Wa and two Chinese commanderies all come to buy it.',
		nature:
			'RECORD: “The country produces iron. The Han, the Ye and the Wa all come to take it. In every market they buy with iron, as in China they use coin, and it is supplied to the two commanderies.” FINDS: thin forged plates, waisted in the middle, laid in the graves of Gimhae and Busan in bundles of ten. They are called deongisoe (덩이쇠, 鐵鋌). A smith can draw an axe, a spearhead or a set of armour plates out of one.',
		arc: 'This is where Gaya comes from. The twelve countries of Byeonhan sit on the ore of the Nakdong and on the harbour at Gimhae, and they sell to everyone at once. It makes them rich, it puts every Gaya horseman in iron from his helmet to his horse’s knees, and it is why no neighbour can leave them alone. When Gumgwan Gaya gives itself to Silla in 532, the iron and the smiths go with it, and the house of Kim Yushin comes over with them.',
		examples: [
			{ name: 'Iron ingots', ko: '덩이쇠', note: 'Excavated.', model: 'iron-ingots' },
			{ name: 'Iron farm tools', ko: '쇠 농기구', note: 'Excavated kinds.', model: 'farm-tools' }
		],
		aliases: ['Byeonhan iron', 'Gaya iron', 'deongisoe', '덩이쇠', '鐵鋌', 'iron ingots', '철정']
	}),
	custom('rite', {
		id: 'wingsforthedead',
		origin: 'korea', region: 'south',
		name: 'Wings for the Dead',
		korean: '큰 새의 깃',
		ideaFaith: 'musok',
		title: 'How Byeonhan buries',
		tagline: 'They send off the dead with the feathers of great birds, so that the dead will fly.',
		nature:
			'RECORD: “They send off the dead with the feathers of great birds. The meaning is that they wish the dead to fly up.” (以大鳥羽送死 其意欲使死者飛揚.) FINDS: duck-shaped vessels of soft grey ware in the third-century graves of Jinhan and Byeonhan, filled through the back and poured from the tail at the burial; later, in Gaya and Silla, pots shaped as horses, boats, wheels and riders, all of them ways of going.',
		arc: 'The south does not send its dead down. It sends them up and across, on something that can carry them. The chronicle’s road of the dead keeps that: Bari leads, Kangrim fetches, and the soul goes as a passenger. The wheels on the Gaya cup and the horse under the clay rider are the same gift as the feather.',
		aliases: ['feathers for the dead', 'duck vessel', '오리모양 토기', '압형토기', 'bird burial']
	}),
	custom('dress', {
		id: 'beadsovergold',
		origin: 'korea', region: 'south',
		name: 'Beads over Gold',
		korean: '구슬',
		hanja: '瓔珠',
		title: 'What the Han count as treasure',
		tagline: 'They sew beads to their clothes and hang them at neck and ear, and think nothing of gold, silver or silk.',
		nature:
			'RECORD: “They treasure beads, sewing them onto their clothes as ornament or hanging them from the neck and ears. They do not hold gold, silver or patterned silk to be precious.” (以瓔珠爲財寶 … 不以金銀錦繡爲珍.) FINDS: the graves agree. Glass, carnelian, crystal and jade beads by the thousand, and hardly a grain of gold, in the same ground where three centuries later Silla buries its kings under gold crowns.',
		arc: 'Gold is a fashion the south learns late, from the north and the steppe, and then takes further than anyone. The curved jade stays. The gogok that hangs at the breast of a Han necklace is the same stone that hangs by the dozen on a Silla crown: when the gold came, the old treasure was wired onto it.',
		aliases: ['beads', '구슬', '瓔珠', 'gogok', '곡옥']
	}),
	custom('hair', {
		id: 'pyeondu',
		origin: 'korea', region: 'south',
		name: 'The Bound Head',
		korean: '편두',
		hanja: '褊頭',
		title: 'A Jinhan custom',
		tagline: 'When a child is born they press its head with a stone, to make it narrow.',
		nature:
			'RECORD: “When a child is born they press its head with a stone, wishing it to be narrow. Today the people of Jinhan all have narrow heads.” The same passage says the men and women near the Wa tattoo their bodies. FINDS: a few shaped skulls from the Yean-ri graves at Gimhae, all women, of the fourth century. It was never everyone, whatever the record says.',
		arc: 'A mark you are given before you can refuse it, which shows whose child you are for the rest of your life. The chronicle does not put a bound head on any of its cast. It keeps the idea: the south marks its own early, with a bone rank instead of a stone.',
		aliases: ['pyeondu', '편두', '褊頭', 'head-binding', 'head binding', 'tattoo', '문신']
	}),
	idea({
		id: 'ropeyouths',
		name: 'The Rope Youths',
		korean: '등가죽 꿴 젊은이들',
		title: 'The young men of Mahan',
		tagline: 'The strong young men put a rope through the skin of their backs, hang a pole on it, and work all day shouting.',
		nature:
			'RECORD: “When there is work for the country, or the officials have them build a wall, the brave and strong among the young all pierce the skin of their backs, pass a great rope through and fasten a pole of some ten feet to it, and shout and labour all day. They do not count it as pain. It urges the work on, and it is held to be manly.” READING: a rite of coming of age, and a band of young men of one age who are tried together. Some scholars see in it the root of the hwarang; nothing written joins the two.',
		arc: 'Five centuries before Silla dresses its boys in feathers and sends them to the mountains, the south already has a company of young men who prove themselves in front of each other and are proud of what it costs. The hwarang are that company with a code, a patron and a war.',
		aliases: ['rope youths', 'Mahan youths', 'coming of age', '성년식']
	})
];
