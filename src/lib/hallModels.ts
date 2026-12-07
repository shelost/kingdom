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
	faji: 'hair-flip-woman',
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

	// Swords
	'sword-chunchu': 'chunchu-sword',
	'sword-gesomun': 'gesomun-swords',
	'sword-haewonmek': 'myeonggwang-sword',

	// Crowns, caps and helms
	'clothing-tree-crown': 'silla',
	'clothing-flame-crown': 'goguryeo',
	'clothing-leaf-crown': 'gaya',
	'clothing-futou': 'tang-hat',
	'clothing-jougwan': 'jougwan-plume',
	'clothing-wing-helmet': 'goguryeo-wing-helm'
};
