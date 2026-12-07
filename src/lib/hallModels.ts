/**
 * Wiki profiles whose card shows the real 3D piece from the relic hall instead of a photo
 * (see `ModelThumb.svelte`). Key: the wiki profile id. Value: the piece's id in
 * `stage/build/crownHall.ts`, or a bust's in `stage/build/bodyHall.ts` (a head of hair). Only where the hall piece *is* the thing, or a faithful
 * example of the kind: a culture entry about the ring sword shows a ring sword.
 */
export const HALL_MODEL: Record<string, string> = {
	// Culture: the kind, shown by one example from the hall
	// (hair: a bust from the hall of bodies)
	sangtu: 'hair-topknot-man',
	braidedhair: 'hair-wound-woman',
	faji: 'hair-ji-man',
	binyeo: 'hair-nape-woman',
	mizura: 'hair-mizura-man',
	hwandudaedo: 'hwandudaedo',
	dao: 'tang-dao',
	chokuto: 'yamato-chokuto',
	sevenstarsblade: 'hokuto',
	maekgung: 'jumong-bow',
	jian: 'dragon-jian',
	qiang: 'dragon-spear',
	ji: 'fangtian-ji',
	gunbian: 'dragon-staff',
	baegui: 'white-clothes',
	jeogoribaji: 'white-clothes',
	ondol: 'gudeul',
	goindol: 'dolmen',
	eggbirth: 'founders-eggs',
	heavenfestivals: 'heaven-drum',
	sodo: 'sodo-tree',
	wingsforthedead: 'duck-vessel',
	beadsovergold: 'bead-necklace',
	tangdress: 'tang-hat',
	yamatodress: 'yamato-hat',
	descentfromheaven: 'five-dragon-chariot',
	silverflowers: 'baekje-silver',
	goldearrings: 'silla-earrings',
	incenseburner: 'incense-burner',
	wheelcup: 'gaya-wheel-cup',
	mudang: 'paljuryeong',

	// Relics: the one object
	'relic-jumong-bow': 'jumong-bow',
	'relic-chiljido': 'chiljido',
	'relic-haemosu-five-dragon-chariot': 'five-dragon-chariot',
	'relic-chunbono': 'chunbono',
	'relic-hyukgose-golden-ruler': 'golden-ruler',
	'relic-kangrim-crimson-warrant': 'crimson-warrant',
	'relic-dokkaebi-gamtu': 'dokkaebi-gamtu',
	'relic-yushin-treasure-sword': 'saingeom',
	'relic-haemosu-dragon-sword': 'dragon-sword',
	'relic-dangun-paljuryeong': 'paljuryeong',
	'relic-haemosu-crow-cap': 'crow-cap',
	'relic-chunji-iron-band': 'chunji-band',
	'relic-muryuk-cone-helm': 'muryuk-helm',

	// Named blades: they live inside their kind's entry as examples, and open on their own
	'sword-chunchu': 'chunchu-sword',
	'sword-gesomun': 'gesomun-swords',
	'sword-haewonmek': 'myeonggwang-sword',
	'sword-bupmin': 'three-ring-sword',
	'sword-bidam': 'horse-sword',
	'sword-gyebek': 'muryeong-sword',
	'sword-fish': 'hwandudaedo',
	'sword-kangrim': 'hwandudaedo',
	'sword-xuerengui': 'fangtian-ji',
	'sword-qibiheli': 'dragon-spear',
	'sword-ashinasheer': 'dragon-sabre',
	'sword-zhangsunwuji': 'dragon-jian',
	'sword-lishiji-staff': 'dragon-staff',
	'sword-pangxiaotai': 'iron-mace',
	'sword-sudingfang': 'paired-swords',
	'sword-lishiji': 'crescent-blade',
	'sword-liurengui': 'serpent-spear',
	byeonhaniron: 'iron-ingots',

	// Crowns, caps and helms
	'clothing-tree-crown': 'silla',
	'clothing-flame-crown': 'goguryeo',
	'clothing-leaf-crown': 'gaya',
	'clothing-futou': 'tang-hat',
	'clothing-jougwan': 'jougwan-plume',
	'clothing-wing-helmet': 'goguryeo-wing-helm',
	'clothing-antler-crown': 'baekje',

	// Instruments: one the hall holds
	'instrument-daegeum': 'chunchu-daegeum'
};
