/**
 * Wiki profiles for the Economic layer's signs (Heewon, 2026-12-09: a click on any element opens its
 * profile). Each resource source, crafting hub, farmland and port without a chronicle place of its own
 * gets one, written from its own note, so the record / reading / invention marks travel with it.
 * Ids: `hub-<id>`, `craft-<id>`, `farm-<id>`, `port-<id>`.
 */
import { CRAFTS, FARMLANDS, HUBS, PORTS, RESOURCE, type ResourceKind } from '$lib/economy';
import { DISTRICTS } from '$lib/districts';
import type { Person } from '$lib/people';

type K = Person['kingdom'];
const KINGDOM: Record<string, K> = { silla: 'silla', baekje: 'baekje', goguryeo: 'goguryeo', gaya: 'gaya', buyeo: 'buyeo', tamna: 'tamla', tang: 'tang', yamato: 'yamato', dongye: 'other', south: 'other' };
const kingdom = (side: string): K => KINGDOM[side] ?? 'other';
const SURE: Record<string, string> = { record: 'Record', approx: 'A reading', story: 'The chronicle’s invention', invention: 'The chronicle’s invention' };

export const hubWiki = (id: string) => `hub-${id}`;
export const craftWiki = (id: string) => `craft-${id}`;
export const farmWiki = (id: string) => `farm-${id}`;
export const portWiki = (id: string) => `port-${id}`;
/** The page of a kind of resource (iron, gold, timber...): what it was, where it came from, how sure we are. */
export const resourceWiki = (kind: ResourceKind) => `resource-${kind}`;

/**
 * What each resource was and why it mattered (Heewon, 2026-12-10: a profile for every resource as well as
 * every site). `real` is what the sources and the digs say; `ours` is what the chronicle adds, marked as
 * such. The sites that make each one are listed from `HUBS`, so the page never drifts from the map.
 */
const RESOURCE_TEXT: Record<ResourceKind, { real: string; ours: string }> = {
	iron: {
		real: 'The peninsula’s great export. The Records of the Three Kingdoms (Wei book, Dongyi) say the Han and Ye and Wa all came to take iron from the southern coast, and used it as money. Gaya’s graves at Daeseong-dong and Bokcheon-dong hold iron ingots (cheoljeong) by the hundred, plate armour and horse mail; Baekje’s Seven-Branched Sword is iron. Silla worked the Dalcheon mine at Ulsan, and took over Gaya’s smiths when it took Gaya.',
		ours: 'The map shows each source as an outcrop of dark ore with bars standing out of it; the bars are our drawing, not a find.'
	},
	gold: {
		real: 'Silla’s signature. The great crowns and belts of the Gyeongju tombs (Hwangnam Daechong, Geumgwanchong, Cheonmachong) are beaten and cut gold, and ninth-century Arab geographers named Silla as a land rich in gold. The metal came largely from alluvial sands in the rivers round Gyeongju, from Bonghwa and from Ulsan.',
		ours: 'The outcrops and ingots on the map are ours; the places are the leading readings of where Silla’s gold was washed.'
	},
	bronze: {
		real: 'Baekje’s craft above all: the gilt-bronze incense burner from Neungsan-ri (7th century) and the gilt-bronze Maitreyas are bronze cast, then gilded with mercury amalgam. Copper and lead ores lie in the northern mountains and round Mungyeong and Danyang; tin and mercury (cinnabar) were scarce and were largely brought in, from Tang.',
		ours: 'Danyang–Mungyeong is marked as a reading from the geology, not from a source that names a mine. The green on the map is verdigris, the patina of copper.'
	},
	timber: {
		real: 'Every hall, ship and charcoal furnace ran on wood. Baekje’s carpenter Abiji raised Hwangnyongsa’s nine-storey pagoda for Silla in 645 (Samguk Yusa); the east coast’s pines and the Taebaek ranges supplied the beams. Charcoal fed the iron smelters.',
		ours: 'The camps and groves on the map are signs set where the forests and the sources agree, not surveyed points.'
	},
	horse: {
		real: 'Goguryeo and Buyeo bred the horse the armoured cavalry (gaema musa) rode, and the small “under-the-fruit-tree” horse that the Wei records mention for Ye and Goguryeo. Tamna’s horse pastures on Halla’s slopes are known from later centuries, under Mongol rule.',
		ours: 'Tamna’s pastures here stand a little off Halla’s summit, so the holy peak stays in view.'
	},
	hemp: {
		real: 'Hemp cloth (sambe) clothed the common people of the Samhan, undyed and white, while rulers wore dyed silk. The Samguk Sagi (32 CE) tells of the weaving contest of Silla’s women that is the old root of Chuseok.',
		ours: 'The fields on the map stand at the great weaving districts the chronicle names.'
	},
	clay: {
		real: 'Gaya and Silla fired grey stoneware in climbing kilns (deungyo) built up a slope; their jars and cups fill the tombs. Roof tiles for the capitals’ halls came from kilns of the same kind.',
		ours: 'The kilns on the map are signs for the districts known for their ware, not surveyed kiln sites.'
	},
	fur: {
		real: 'The Records of the Three Kingdoms say the great men of Buyeo wore fox, lynx and sable. Sable from the northern forests and the Malgal lands was a tribute good that Goguryeo traded south.',
		ours: 'The drying racks are our drawing.'
	},
	stone: {
		real: 'Granite for stone pagodas (Mireuksa at Iksan, 7th century), for Seokguram’s hall and its images, for fortress walls, tombs and bridges. The Gaya and Silla stoneworkers cut it with iron wedges.',
		ours: 'The quarries on the map are signs where the great monuments’ stone is thought to have come from.'
	},
	citrus: {
		real: 'Jeju’s mandarins are attested as tribute to the Goryeo court (11th century), after the age this chronicle tells.',
		ours: 'Earlier Tamna tribute of oranges is the chronicle’s inference; the orchard is a sign, not a record.'
	}
};

const KIND_ORDER: ResourceKind[] = ['iron', 'gold', 'bronze', 'timber', 'horse', 'hemp', 'clay', 'fur', 'stone', 'citrus'];

export const ECONOMY_PROFILES: Person[] = [
	...KIND_ORDER.map(
		(k): Person => ({
			id: resourceWiki(k),
			name: RESOURCE[k].en,
			korean: RESOURCE[k].ko,
			title: 'Resource',
			entity: 'culture',
			kingdom: 'other',
			tagline: `${RESOURCE[k].goods.en}. Sources: ${HUBS.filter((h) => h.kind === k)
				.map((h) => h.en)
				.join(', ')}.`,
			arc: `${RESOURCE_TEXT[k].real}\n\nWhat is ours: ${RESOURCE_TEXT[k].ours}`,
			aliases: [RESOURCE[k].en, RESOURCE[k].ko, `${RESOURCE[k].en} resource`]
		})
	),
	{
		id: 'jirisan',
		name: 'Mt. Jiri',
		korean: '지리산',
		title: 'Holy mountain · the Southern Peak',
		entity: 'place',
		kingdom: 'silla',
		tagline: 'The great mountain of the south: Silla’s Southern Peak in the state rites.',
		arc: 'Record: the Samguk Sagi lists Jirisan with Toham (east), Gyeryong (west), Taebaek (north) and Palgong (centre) among the great peaks where the state made its sacrifices. Cheonwangbong, its summit, is 1,915 m, the highest ground on the southern mainland. Legend and later belief put a Holy Mother (Seongmo) on the summit; her shrine is recorded from the Goryeo period on, and is older only in this story.',
		aliases: ['Jirisan', 'Mt. Jiri', '지리산', '智異山']
	},
	{
		id: 'cheonwangbong',
		name: 'Heavenly King Peak',
		korean: '천왕봉',
		title: 'Summit of Mt. Jiri',
		entity: 'place',
		kingdom: 'silla',
		tagline: 'Jirisan’s summit at 1,915 m, where the Holy Mother’s shrine stands.',
		arc: 'Still standing: a cairn-crowned summit above the clouds of the south. The Holy Mother’s shrine on it is recorded from the Goryeo period on; this chronicle places it earlier. It is the chronicle’s own placing.',
		aliases: ['Cheonwangbong', '천왕봉']
	},
	{
		id: 'gukdong_cave',
		name: 'Gukdong Great Cave',
		korean: '국동대혈',
		title: 'Holy cave · Goguryeo’s Suhyeol shrine',
		entity: 'place',
		kingdom: 'goguryeo',
		tagline: 'The great cave east of the capital where the Suhyeol god was brought out each tenth month.',
		arc: 'Record: the Book of Wei and the Samguk Sagi say that Goguryeo held a great feast, the Dongmaeng, in the tenth month, and that the people brought the god of the Suhyeol (隧穴) out of a great cave east of the country, set him on the river, and sacrificed to him. Wooden sticks stood in for the god and his wife. The cave’s place is not known; later scholars look for it east of Gungnae (Ji’an), and the map’s point is a reading. What is ours: the chronicle makes the cave a holy site among the gods of the north.',
		aliases: ['Gukdong Daehyeol', '국동대혈', '國東大穴', 'Suhyeol', '수혈']
	},
	/* the great houses' seats, which the map's floating plaques open (Heewon, 2026-12-10: clickable) */
	...DISTRICTS.filter((d) => d.clan).map(
		(d): Person => ({
			id: `seat-${d.id}`,
			name: `House ${d.en}`,
			korean: d.ko,
			title: 'Great house · seat',
			entity: 'place',
			kingdom: d.polity,
			tagline: `${d.hanja}: ${d.sure === 'record' ? 'a seat the record names' : d.sure === 'approx' ? 'a seat placed by reading the record' : 'a seat the chronicle invented'}.`,
			arc: d.note,
			aliases: [d.en, d.ko, d.hanja]
		})
	),
	...HUBS.map(
		(h): Person => ({
			id: hubWiki(h.id),
			name: h.en,
			korean: h.ko,
			title: `${RESOURCE[h.kind].en} · resource source`,
			entity: 'place',
			kingdom: kingdom(h.side),
			tagline: `${RESOURCE[h.kind].en}: ${RESOURCE[h.kind].goods.en}. ${SURE[h.sure] ?? ''}.`,
			arc: h.note,
			aliases: [h.en, h.ko]
		})
	),
	...CRAFTS.map(
		(c): Person => ({
			id: craftWiki(c.id),
			name: c.en,
			korean: c.ko,
			title: 'Crafting hub · royal workshop',
			entity: 'place',
			kingdom: kingdom(c.side),
			tagline: `Made here: ${c.makes.en}.`,
			arc: c.note,
			aliases: [c.en, c.ko]
		})
	),
	...FARMLANDS.map(
		(f): Person => ({
			id: farmWiki(f.id),
			name: f.en,
			korean: f.ko,
			title: f.great ? 'Great plain · farmland' : 'Farmland',
			entity: 'place',
			kingdom: kingdom(f.side),
			tagline: f.note,
			arc: f.note,
			aliases: [f.en, f.ko]
		})
	),
	...PORTS.filter((p) => !p.placeId).map(
		(p): Person => ({
			id: portWiki(p.id),
			name: p.en,
			korean: p.ko,
			title: p.rank === 1 ? 'Great harbour' : p.rank === 2 ? 'Harbour' : 'Landing',
			entity: 'place',
			kingdom: kingdom(p.side),
			tagline: p.note,
			arc: p.note,
			aliases: [p.en, p.ko]
		})
	)
];
