import type { Outline } from './types';

/** A short outline only: no episodes yet. The title is Heewon’s (2027-01-01); everything else is a first draft. */
export const apostles: Outline = {
	slug: 'apostles',
	title: 'Apostles of YHWH',
	ko: '야훼의 사도들',
	shelf: 'YHWH',
	sketch: true,
	originalNames: { Yohanan: 'John', 'Ya’aqob': 'James', Hananya: 'Ananias' },
	koreanNames: { Yohanan: '요한', 'Ya’aqob': '야고보', Hananya: '아나니아' },
	tagline: 'Petros and Paulos, and the road from Yerushalayim to Roma',
	era: 'The empire of Roma',
	years: 'AD 30–c. 95',
	accent: '#8f3f3a',
	logline:
		'Eleven frightened people in a locked room have been told to go to the ends of the earth, and most of them have never left the country. Within thirty years there’s a table in nearly every big city of the empire where a slave and a senator’s wife eat the same bread. A fisherman who ran away starts it. A man who hunted them down carries it furthest. They can’t stand each other for a while, and Roma kills them both.',
	opening: '“He said to wait in the city, so we waited. Nobody told us what it would sound like.”',
	altTitles: [],
	images: [
		{
			src: '/concept/alex-ross/fire-in-the-upper-room-01.jpg',
			alt: 'A dark room full of people, each with a small flame standing over their head',
			caption: 'The upper room. Nobody gets burned.',
			kind: 'poster',
			year: 'AD 30'
		},
		{
			src: '/concept/alex-ross/paulos-on-the-road-01.jpg',
			alt: 'Paulos on his back in the dust of the road, one hand up against the light',
			caption: 'The hunter falls down.',
			year: 'c. AD 33'
		},
		{
			src: '/concept/alex-ross/yohanan-on-patmos-01.jpg',
			alt: 'Yohanan, very old, sitting at the mouth of a cave at night, his face lifted to a light over the sea',
			caption: 'Patmos. He’s the last of them.',
			year: 'c. AD 95'
		}
	],
	synopsis: [
		'The last thing they ask Yeshua is whether he’ll bring the kingdom back now. He says that’s not for them to know, and leaves. Ten days later there’s a noise like wind, and people from every country in the city hear fishermen talking in their own languages. It’s the tower of Babel backwards. Petros, who wouldn’t admit to a servant girl that he knew him, stands up in front of thousands. They share their money. Then Stephanos says too much in front of the council and is stoned, while a young man named Paulos looks after everybody’s coats.',
		'Paulos goes to Dammeseq with a list of names and arrives blind. A man on the list, Hananya, is sent to put a hand on him and call him brother. Meanwhile Petros is invited to dinner by Cornelius, a Roman officer, and it’s the wrong house and the wrong food, and he goes in. So now there’s an argument: do you have to become a Jew first? Ya’aqob, Yeshua’s own brother, has to settle it, and Petros and Paulos have a row about it in Antiocheia in front of everyone.',
		'The rest is roads. Paulos opens a church in Lydia’s house in Philippoi and gets another out of a jailer after an earthquake. They laugh at him in Athenai. In Ephesos the silversmiths riot because nobody’s buying their goddess. He goes back to Yerushalayim knowing he’ll be arrested, is shipwrecked on Melite, and reaches Roma in chains, where the book of Praxeis simply stops with him still talking. Then comes the fire, and Nero needs somebody to blame. The last one left is Yohanan, very old, on the island of Patmos, looking at a city that needs no sun, which is where the story in the cell began: “Let there be light.”'
	],
	quotes: [
		{ text: 'Lord, wilt thou at this time restore again the kingdom to Yisrael?', who: 'The eleven, on the last day', source: 'Praxeis 1:6 (KJV)' },
		{ text: 'These that have turned the world upside down are come hither also.', who: 'A mob in Thessalonike', source: 'Praxeis 17:6 (KJV)' }
	],
	cast: [],
	bonds: [],
	parts: [
		{
			id: 'city',
			title: 'The Upper Room',
			ko: '다락방',
			years: 'AD 30–33',
			summary: 'Wind, fire and languages. One purse for everybody. Petros and Yohanan are arrested and can’t be shut up. Stephanos is the first to die.',
			episodes: []
		},
		{
			id: 'damascus',
			title: 'The Road to Dammeseq',
			ko: '다메섹으로 가는 길',
			years: 'c. AD 33–37',
			summary: 'The hunter falls down on the road. Hananya goes to the man who came to arrest him. Paulos leaves the city over the wall, in a basket.',
			episodes: []
		},
		{
			id: 'table',
			title: 'The Table',
			ko: '식탁',
			years: 'c. AD 40–49',
			summary: 'Petros eats at Cornelius’s house. In Antiocheia they’re first called Christians. Ya’aqob and the council decide who can sit down, and Petros and Paulos fall out over it.',
			episodes: []
		},
		{
			id: 'roads',
			title: 'The Roads',
			ko: '길',
			years: 'c. AD 49–57',
			summary: 'Lydia in Philippoi, the philosophers in Athenai, Priskilla and Akylas the tentmakers in Korinthos, and a riot in Ephesos. Letters to all of them, mostly written in a temper.',
			episodes: []
		},
		{
			id: 'rome',
			title: 'Roma',
			ko: '로마',
			years: 'AD 57–c. 95',
			summary: 'Arrest, a storm, the shipwreck on Melite, and two years in a rented room. The fire of AD 64. Petros and Paulos die in the same city. Yohanan, alone on Patmos, sees the end of the book.',
			episodes: []
		}
	],
	themes: [],
	arcs: [],
	plants: [],
	timeline: [],
	sources: [
		{ title: 'Praxeis', body: ['The second half of Loukas’s book, and the spine of this one. Quotations are from the King James Version, with only the names put back.'] },
		{ title: 'The letters of Paulos, and Apokalypsis', body: ['Galatians 2 for the row in Antiocheia, told by one side. Apokalypsis for the island and the city.'] }
	],
	research: [],
	places: [],
	contested: [
		'How Petros and Paulos died. The Bible doesn’t say. Writers from the next few generations put both deaths in Roma under Nero, and the story of Petros on an upside-down cross is later still.',
		'Whether the Yohanan of Patmos is the fisherman. He only gives his first name.'
	],
	invented: ['Nothing yet. Who tells this one is still to be decided.'],
	production: []
};
