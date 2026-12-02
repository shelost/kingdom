import * as THREE from 'three';
import { at, box } from './kit';
import { startSite, assemble } from './common';
import type { BuildOptions, Gallery, GalleryItem, GallerySort, LabelStatus, SiteBuild, View } from './types';
import { baekjeCrown, crownMaterials, gayaCrown, goguryeoCrown, sillaCrown } from './crownModels';
import {
	JUMONG_BOW,
	baekjeNobleCap,
	chunjiHelmet,
	dragonSword,
	gayaConeHelmet,
	gayaNobleCrown,
	goguryeoNobleHat,
	jumongBow,
	octagonalBell,
	relicMaterials,
	ringPommelSword,
	sevenBranchedSword,
	sillaNobleCap,
	tangFutou,
	tigerSword,
	yamatoCap,
	type RelicMats
} from './relicModels';
import { baekjeSilverCap, crowCap, fangtianJi, geunchogoWingCap, goguryeoGiltFeatherCap, jougwanFan, jougwanPlume, sillaButterflyCap } from './relicModelsExtra';
import { WIND, metalMaterial, paintCanvas, silkMaterial, surfaceKit, tableclothGeo, windify } from './relicSurface';

/**
 * Open-air museum gallery of Samhan and East Asian crowns, caps and relics, every piece at true
 * size on a stand draped in its nation's silk. The stands re-sort by category or by nation, and a
 * picked piece lifts off its mount and turns under a spot.
 */

type Nation = 'silla' | 'baekje' | 'goguryeo' | 'gaya' | 'buyeo' | 'samhan' | 'tang' | 'yamato' | 'joseon' | 'tamla';
type Category = 'crown' | 'gilt' | 'feather' | 'armour' | 'arms';
type MountKind = 'crown' | 'cap' | 'helm' | 'sword' | 'bow' | 'bell' | 'pole';

/** Silk per nation (aligned with KINGDOMS in src/lib/people.ts). Buyeo keeps its white; what all of Samhan shares stands on black. */
const NATIONS: Record<Nation, { en: string; ko: string; silk: string; sheen: string }> = {
	silla: { en: 'Silla', ko: '신라', silk: '#1f4c9e', sheen: '#7fb0ff' },
	baekje: { en: 'Baekje', ko: '백제', silk: '#b8741a', sheen: '#ffd57e' },
	goguryeo: { en: 'Goguryeo', ko: '고구려', silk: '#8d1217', sheen: '#f0646a' },
	gaya: { en: 'Gaya', ko: '가야', silk: '#572da2', sheen: '#b99cff' },
	buyeo: { en: 'Buyeo', ko: '부여', silk: '#e4decd', sheen: '#ffffff' },
	samhan: { en: 'All Samhan', ko: '삼한 공통', silk: '#121216', sheen: '#7c7c92' },
	tang: { en: 'Tang', ko: '당', silk: '#96391a', sheen: '#f39a62' },
	yamato: { en: 'Yamato', ko: '왜', silk: '#952759', sheen: '#f58cbc' },
	joseon: { en: 'Old Joseon', ko: '고조선', silk: '#15465f', sheen: '#66b2dc' },
	tamla: { en: 'Tamla', ko: '탐라', silk: '#b34a16', sheen: '#fc9f5a' }
};
const NATION_ORDER = Object.keys(NATIONS) as Nation[];

const CATEGORIES: Record<Category, { en: string; ko: string }> = {
	crown: { en: 'Royal Crowns', ko: '왕관' },
	gilt: { en: 'Gold & Gilt Caps', ko: '금·금동 관모' },
	feather: { en: 'Feather & Silk Caps', ko: '조우관·비단 관모' },
	armour: { en: 'Helmets & Ritual Bronze', ko: '투구·의기' },
	arms: { en: 'Swords, Bow & Halberd', ko: '도검·활·극' }
};
const CATEGORY_ORDER = Object.keys(CATEGORIES) as Category[];

/** The five rows when sorted by nation: the three kingdoms each take one, the rest share. */
const NATION_ROWS: Nation[][] = [['silla'], ['baekje'], ['goguryeo'], ['gaya', 'buyeo'], ['samhan', 'tang', 'yamato', 'joseon', 'tamla']];

type ExhibitSpec = {
	id: string;
	nation: Nation;
	category: Category;
	mount: MountKind;
	en: string;
	ko: string;
	status: LabelStatus;
	date: string;
	size: string;
	where: string;
	note: string;
	/** Correction from the model's units to true metres (every piece is shown at 1 : 1). */
	scale?: number;
	/** Height of the model's origin above its mount, metres. */
	seat?: number;
	/** Camera yaw when the piece is brought forward, radians from straight on. */
	yaw?: number;
	board?: string;
	make: (mats: RelicMats) => THREE.Group;
};

const EXHIBITS: ExhibitSpec[] = [
	/* -------------------------------------------------- royal crowns */
	{
		id: 'silla',
		nation: 'silla',
		category: 'crown',
		mount: 'crown',
		en: 'Silla gold crown',
		ko: '신라 천마총 금관',
		status: 'excavated',
		date: '5th–6th century',
		size: '32.5 cm tall, 20 cm across',
		where: 'Gyeongju National Museum · National Treasure 188',
		note: 'An open band with punched borders carries three tree-shaped 出 uprights and two antlers at the back. Fifty-eight jade gogok are wired to the gold and several hundred spangles hang free, so the whole crown trembles when its wearer moves. Two long pendants fall beside the temples.',
		seat: 0.023,
		board: '/ref_crown_silla.jpg',
		make: (m) => sillaCrown(m)
	},
	{
		id: 'baekje',
		nation: 'baekje',
		category: 'crown',
		mount: 'cap',
		en: 'Baekje flame crown',
		ko: '백제 무령왕 금제 관식',
		status: 'excavated',
		date: 'c. 525, tomb of King Muryeong',
		size: 'Ornaments 30.7 and 29.2 cm; cap 22 cm',
		where: 'Gongju National Museum · National Treasure 154',
		note: 'The king wore a tall black silk cap with gold flowers. The pair found by Muryeong’s head are thin openwork sheets of honeysuckle vine rising like flame, each hung with 127 spangles. They sit flat against the left and right sides of the cap, so the flames frame it from the front.',
		yaw: 0.5,
		board: '/crown_baekje.jpeg',
		make: (m) => baekjeCrown(m)
	},
	{
		id: 'goguryeo',
		nation: 'goguryeo',
		category: 'crown',
		mount: 'crown',
		en: 'Goguryeo flame crown',
		ko: '고구려 불꽃무늬 금관',
		status: 'recorded',
		date: '4th–5th century',
		size: 'About 27 cm tall',
		where: 'Chronicle board, after gilt-bronze flame ornaments from Pyongyang',
		note: 'A wide band with punched borders raises seven openwork flame uprights, each a central spear with three pairs of curling prongs, hung all over with round spangles.',
		seat: 0.022,
		board: '/ref_crown_goguryeo.png',
		make: (m) => goguryeoCrown(m)
	},
	{
		id: 'gaya',
		nation: 'gaya',
		category: 'crown',
		mount: 'crown',
		en: 'Daegaya gold crown',
		ko: '대가야 금관',
		status: 'excavated',
		date: '5th–6th century',
		size: '11.5 cm tall, 20.7 cm across',
		where: 'Leeum Museum of Art · National Treasure 138',
		note: 'Low and wide where Silla’s is tall. Four grass-flower uprights stand on a dotted band, with jade gogok wired on and spangles hung between.',
		seat: 0.02,
		board: '/ref_crown_gaya.png',
		make: (m) => gayaCrown(m)
	},

	/* -------------------------------------------------- gold and gilt caps */
	{
		id: 'silla-hat',
		nation: 'silla',
		category: 'gilt',
		mount: 'cap',
		en: 'Silla gold cap and wing ornament',
		ko: '신라 금제 관모·새날개 모양 관식',
		status: 'excavated',
		date: '5th–6th century',
		size: 'Cap 16 cm; wings 45 cm',
		where: 'Gyeongju National Museum · National Treasure 189 and Treasure 617 (Cheonmachong)',
		note: 'A peaked cap of pierced gold sheets, worn under the crown or alone. The wing ornament slides into its front on a long tang and spreads like a bird taking off, covered in spangles.',
		board: '/research/silla-cheonmachong-gold-cap.jpg',
		make: sillaNobleCap
	},
	{
		id: 'silla-butterfly',
		nation: 'silla',
		category: 'gilt',
		mount: 'cap',
		en: 'Silla butterfly cap ornament',
		ko: '신라 나비 모양 금제 관식',
		status: 'excavated',
		date: '5th–6th century',
		size: '23 cm tall and wide',
		where: 'Gyeongju National Museum · Treasure 618 (Cheonmachong)',
		note: 'The smaller of the two Cheonmachong cap ornaments: a butterfly with a rounded head between raised wings, pierced with heart shapes. Its plain tongue slides into a black silk cap. In the chronicle this is Chunchu’s formal cap.',
		board: '/research/silla-cheonmachong-butterfly-ornament.jpg',
		make: sillaButterflyCap
	},
	{
		id: 'baekje-hat',
		nation: 'baekje',
		category: 'gilt',
		mount: 'cap',
		en: 'Baekje gilt-bronze cap',
		ko: '백제 금동 관모',
		status: 'excavated',
		date: '4th–5th century, Hanseong period',
		size: 'About 19 cm tall (Suchon-ri)',
		where: 'Gongju Suchon-ri, Seosan Bujang-ri, Iksan Ipjeom-ri',
		note: 'A narrow pointed hood of two openwork dragon plates joined along a keel, with a tube and cup at the back. The king sent these to the chiefs who held the provinces for him. In the chronicle the great clans, the Satek first, wear them.',
		board: '/crown_baekje_noble.jpeg',
		make: baekjeNobleCap
	},
	{
		id: 'geunchogo',
		nation: 'baekje',
		category: 'gilt',
		mount: 'cap',
		en: 'Winged crown of Geunchogo',
		ko: '근초고왕 날개 관',
		status: 'placed',
		date: 'r. 346–375',
		size: 'Hood 14 cm; wings 17 cm',
		where: 'Chronicle board, after the bird-wing ornaments of Hanseong gilt-bronze caps',
		note: 'The Hanseong caps stand bird wings at the front and sides. The chronicle gives the conqueror king the grandest of them, worn on the topknot: a narrow black silk hood pinned through the hair, a dot-pierced gold plate at the front, a pale fan behind, and a pair of gold feathered wings rising taller than the hood itself.',
		board: '/ch_gunchogo.png',
		make: geunchogoWingCap
	},
	{
		id: 'gilt-feather',
		nation: 'goguryeo',
		category: 'gilt',
		mount: 'cap',
		en: 'Goguryeo gilt-bronze feather cap',
		ko: '고구려 금동 조우형 관식',
		status: 'placed',
		date: '5th–6th century',
		size: 'Uprights 25–30 cm',
		where: 'After gilt-bronze feather ornaments from Jian',
		note: 'The feather cap made in metal for the grave. Three feather-shaped uprights stand on a gilt cap, their edges snipped into a fringe of fine strips and hung with spangles.',
		board: '/research/goguryeo-gilt-bronze-crown.jpg',
		make: goguryeoGiltFeatherCap
	},
	{
		id: 'gaya-hat',
		nation: 'gaya',
		category: 'gilt',
		mount: 'crown',
		en: 'Gaya gilt-bronze crown',
		ko: '가야 금동관',
		status: 'excavated',
		date: '5th–6th century',
		size: 'About 20 cm tall',
		where: 'National Museum of Korea, Gaya gallery',
		note: 'A dotted band with a pointed lotus plate at the front and leaf uprights that hook outward, hung with leaf spangles.',
		seat: 0.017,
		board: '/research/gaya-gilt-bronze-crown.jpg',
		make: gayaNobleCrown
	},

	/* -------------------------------------------------- feather and silk caps */
	{
		id: 'goguryeo-hat',
		nation: 'goguryeo',
		category: 'feather',
		mount: 'cap',
		en: 'Twin-feather jougwan',
		ko: '조우관 (쌍영총형)',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Cap 14 cm; feathers 45 cm',
		where: 'Ssangyeongchong mural; Afrasiyab envoys mural',
		note: 'The feather cap men of Samhan wore by default: a small black lacquered cap tied under the chin, with two cock-pheasant tail feathers standing from the temples.',
		board: '/hat_jougwan_types.png',
		make: goguryeoNobleHat
	},
	{
		id: 'jougwan-fan',
		nation: 'goguryeo',
		category: 'feather',
		mount: 'cap',
		en: 'Fan-feather jougwan',
		ko: '조우관 (돈황 벽화형)',
		status: 'recorded',
		date: '7th century',
		size: 'Cap 8 cm; feathers 27–34 cm',
		where: 'Dunhuang cave murals of envoys from the peninsula',
		note: 'A square-crowned cap with a spray of five barred feathers standing from the back, as Tang painters drew the envoys.',
		board: '/hat_jougwan_types.png',
		make: jougwanFan
	},
	{
		id: 'jougwan-plume',
		nation: 'goguryeo',
		category: 'feather',
		mount: 'cap',
		en: 'Plume jougwan',
		ko: '조우관 (무용총형)',
		status: 'recorded',
		date: '5th century',
		size: 'Cap 14 cm; plumes 30 cm',
		where: 'Muyongchong hunting mural, Jian',
		note: 'The hunters of the Muyongchong mural ride with loose red plumes that arch up from the crown and trail behind.',
		board: '/hat_jougwan_red.png',
		make: jougwanPlume
	},
	{
		id: 'crow-cap',
		nation: 'buyeo',
		category: 'feather',
		mount: 'cap',
		en: 'Crow-feather cap of Haemosu',
		ko: '해모수의 오우관',
		status: 'fictional',
		date: 'The founding myth',
		size: 'Cap 9 cm; feathers 27 cm',
		where: 'Chronicle board, from the Lay of King Dongmyeong',
		note: 'The poem gives the sun’s son a crown of crow feathers on his head and a dragon-light sword at his waist. A black silk skullcap under a gold vine band, with two crow flight feathers rising from ginkgo-leaf plaques.',
		board: '/obj_crow_cap.png',
		make: crowCap
	},
	{
		id: 'baekje-silver',
		nation: 'baekje',
		category: 'feather',
		mount: 'cap',
		en: 'Baekje silver-flower cap',
		ko: '백제 은제 관식 (은화관식)',
		status: 'excavated',
		date: '6th–7th century, Sabi period',
		size: 'Ornament 20.3 cm tall',
		where: 'Buyeo National Museum (Neungsan-ri tomb 36)',
		note: 'Officials of the sixth rank and above wore a silver flower in a black silk cap; the king’s were gold. A thin sheet is creased down the middle and cut as a stem with a flame bud and honeysuckle branches. More branches meant higher rank: this one has five buds, the most.',
		make: baekjeSilverCap
	},
	{
		id: 'tang-hat',
		nation: 'tang',
		category: 'feather',
		mount: 'cap',
		en: 'Tang court futou',
		ko: '당 복두',
		status: 'recorded',
		date: '7th century',
		size: 'About 18 cm tall',
		where: 'Tang tomb murals; Silla Hwangseong-dong figurine',
		note: 'A stiffened black gauze cap with a two-lobed crown and two tails tied behind. Silla’s court took it up with Tang dress under Chunchu.',
		board: '/research/silla-hwangseong-dong-bokdu.jpg',
		make: tangFutou
	},
	{
		id: 'yamato-hat',
		nation: 'yamato',
		category: 'feather',
		mount: 'cap',
		en: 'Yamato twelve-rank cap',
		ko: '아스카 관위 십이계 관',
		status: 'recorded',
		date: 'From 603',
		size: 'About 16 cm tall',
		where: 'Portrait of Prince Shotoku',
		note: 'A pleated silk cap whose colour told the wearer’s rank in the twelve-step system, with a gilt flower at the brow.',
		board: '/research/abroad-shotoku-princes.jpg',
		make: yamatoCap
	},

	/* -------------------------------------------------- helmets and ritual bronze */
	{
		id: 'muryuk-helm',
		nation: 'gaya',
		category: 'armour',
		mount: 'helm',
		en: 'Gaya cone helmet',
		ko: '가야 종장판 투구',
		status: 'excavated',
		date: '5th–6th century',
		size: 'Bowl 22 cm; 55 cm with ribbons',
		where: 'Chronicle board, after Gaya vertical-plate helmets',
		note: 'Two dozen narrow steel plates, each lapped over the next and riveted into a cone, with a bronze brow, cheek plates and a flared neck guard. Purple silk ribbons are knotted under the finial.',
		seat: 0.11,
		board: '/obj_muryuk_helmet.png',
		make: gayaConeHelmet
	},
	{
		id: 'chunji-helm',
		nation: 'tamla',
		category: 'armour',
		mount: 'helm',
		en: 'Iron helmet of Chunjiwang',
		ko: '천지쇠테',
		status: 'fictional',
		date: 'The Tamla tales',
		size: 'Bowl 18 cm; wings 28 cm',
		where: 'Chronicle board',
		note: 'A heavy fluted iron helm with a ridge crest, a studded brow band and two copper wing feathers at the temples.',
		seat: 0.09,
		board: '/obj_chunji_helmet.png',
		make: chunjiHelmet
	},
	{
		id: 'paljuryeong',
		nation: 'joseon',
		category: 'armour',
		mount: 'bell',
		en: 'Eight-branched bronze bell',
		ko: '팔주령',
		status: 'excavated',
		date: '3rd–2nd century BC',
		size: '12–14 cm across',
		where: 'National Museum of Korea · National Treasures 143 and 146',
		note: 'A shaman’s rattle that fits in the hand: an eight-pointed bronze plate with a sun cut in its face and a slotted bell at every point.',
		scale: 0.56,
		seat: 0.11,
		board: '/obj_octogonal_bell.png',
		make: octagonalBell
	},

	/* -------------------------------------------------- arms */
	{
		id: 'chiljido',
		nation: 'baekje',
		category: 'arms',
		mount: 'sword',
		en: 'Seven-Branched Sword',
		ko: '백제 칠지도',
		status: 'excavated',
		date: 'Dated 369 by its inscription',
		size: '74.9 cm; blade 65.5 cm',
		where: 'Isonokami Shrine, Nara · National Treasure of Japan',
		note: 'Forged iron, rusted dark, with no hilt and nothing to hold one: it was made to be shown. Six horn-shaped branches leave the blade in turn, left then right. Gold wire is hammered into both faces, 34 characters on the front and 27 on the back, saying Baekje’s crown prince had it made for the king of Wa.',
		yaw: 0.08,
		board: '/obj_chiljido.png',
		make: sevenBranchedSword
	},
	{
		id: 'dragon-sword',
		nation: 'buyeo',
		category: 'arms',
		mount: 'sword',
		en: 'Dragon Sword of Haemosu',
		ko: '용광검',
		status: 'fictional',
		date: 'The founding myth',
		size: 'About 86 cm',
		where: 'Chronicle board, from the Lay of King Dongmyeong',
		note: 'A straight blued blade with bright edges, a gold dragon-mouth guard, a grip coiled with a gold dragon and a dragon-head pommel.',
		yaw: 0.08,
		board: '/obj_dragon_sword.png',
		make: dragonSword
	},
	{
		id: 'hwandudaedo',
		nation: 'samhan',
		category: 'arms',
		mount: 'sword',
		en: 'Ring-pommel sword',
		ko: '삼한 환두대도',
		status: 'excavated',
		date: '3rd–7th century',
		size: 'About 86 cm; grip to blade 1 : 3',
		where: 'Found in the tombs of Silla, Baekje, Gaya and Goguryeo alike',
		note: 'The one sword of every Samhan kingdom, so it stands on black. A hollow ring at the butt, a short wrapped grip, a thin collar with no guard, and a straight single-edged blade. Only the figure inside the ring changes with its owner.',
		yaw: 0.08,
		board: '/sw_bidam.png',
		make: ringPommelSword
	},
	{
		id: 'saingeom',
		nation: 'silla',
		category: 'arms',
		mount: 'sword',
		en: 'Tiger Sword of Yushin',
		ko: '사인검',
		status: 'recorded',
		date: '7th century',
		size: 'About 86 cm',
		where: 'Chronicle board',
		note: 'A straight dark blade set with seven gold star discs, a gold lotus guard, a relief grip and a beast-ring pommel on a Silla-blue cord.',
		yaw: 0.08,
		board: '/obj_treasure_sword.png',
		make: tigerSword
	},
	{
		id: 'jumong-bow',
		nation: 'goguryeo',
		category: 'arms',
		mount: 'bow',
		en: 'Mulberry bow of Jumong',
		ko: '주몽의 각궁',
		status: 'fictional',
		date: 'The founding myth',
		size: '1.14 m strung',
		where: 'Chronicle board',
		note: 'A horn-and-sinew reflex bow on a mulberry core, shown strung and level. The ears are black horn, the grip crimson leather, and two silk ribbons hang from one nock. Its birch-bark quiver lies in front.',
		yaw: 0.06,
		board: '/obj_jumong_bow.png',
		make: jumongBow
	},
	{
		id: 'fangtian-ji',
		nation: 'tang',
		category: 'arms',
		mount: 'pole',
		en: 'Fangtian huaji of Xue Rengui',
		ko: '방천화극',
		status: 'recorded',
		date: '7th century',
		size: '2.34 m',
		where: 'Chronicle canon, after Tang halberds',
		note: 'The Tang general carries no ring sword at all. A leaf spearhead with a crescent blade braced on each side, on a red-lacquered shaft banded in gilt, with a horsehair tassel under the head. It stands taller than anything else in the hall.',
		yaw: 0.2,
		make: fangtianJi
	}
];

/* ------------------------------------------------------------------ stands */

/** Table top width, depth and height by what stands on it. */
const STAND: Record<MountKind, { w: number; d: number; h: number }> = {
	crown: { w: 0.56, d: 0.56, h: 0.9 },
	cap: { w: 0.56, d: 0.56, h: 0.9 },
	helm: { w: 0.56, d: 0.56, h: 0.9 },
	bell: { w: 0.5, d: 0.5, h: 0.9 },
	sword: { w: 1.04, d: 0.5, h: 0.9 },
	bow: { w: 1.36, d: 0.56, h: 0.9 },
	pole: { w: 0.6, d: 0.6, h: 0.26 }
};

const SLAB = 0.05;
/** Swords lie on two cradles, point raised 20° to the right. */
const SWORD_TILT = Math.PI * 0.11;
const SWORD_REST = 0.2;

type StandMats = {
	silk: THREE.Material;
	trim: THREE.Material;
	brass: THREE.Material;
	stone: THREE.Material;
	core: THREE.Material;
};

/** Text that shrinks until it fits. */
function fitText(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number, font: (px: number) => string): void {
	let px = size;
	g.font = font(px);
	while (px > 12 && g.measureText(text).width > max) {
		px -= 2;
		g.font = font(px);
	}
	g.fillText(text, x, y);
}

/** The caption plate on a stand: a nation bar, the Korean and English names, and the nation and date. */
function plaqueTexture(ex: ExhibitSpec): THREE.CanvasTexture {
	const [c, g] = paintCanvas(768, 232);
	const nation = NATIONS[ex.nation];
	const grad = g.createLinearGradient(0, 0, 0, 232);
	grad.addColorStop(0, '#1d1c1f');
	grad.addColorStop(1, '#0d0d0f');
	g.fillStyle = grad;
	g.fillRect(0, 0, 768, 232);
	g.strokeStyle = '#b89a5c';
	g.lineWidth = 3;
	g.strokeRect(9, 9, 750, 214);
	g.fillStyle = ex.nation === 'samhan' ? '#8a8a96' : nation.silk;
	g.fillRect(30, 32, 12, 168);
	g.textBaseline = 'alphabetic';
	g.fillStyle = '#ecd08a';
	fitText(g, ex.ko, 62, 92, 676, 62, (px) => `600 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif`);
	g.fillStyle = '#e8e2d4';
	fitText(g, ex.en, 62, 142, 676, 32, (px) => `500 ${px}px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`);
	g.fillStyle = '#a39c8e';
	fitText(g, `${nation.en} · ${ex.date}`, 62, 188, 676, 24, (px) => `400 ${px}px -apple-system, "Helvetica Neue", Helvetica, Arial, sans-serif`);
	const tex = new THREE.CanvasTexture(c);
	tex.colorSpace = THREE.SRGBColorSpace;
	tex.anisotropy = 8;
	tex.userData.owned = true;
	return tex;
}

/**
 * One stand: a stone slab, a table under a draped silk cloth with a gold-thread border, the mount
 * its piece needs, and a caption plate on the front of the top. Returns where the piece's origin sits.
 */
function buildStand(ex: ExhibitSpec, m: StandMats, seed: number, swordLength: number): { group: THREE.Group; mountY: number } {
	const grp = new THREE.Group();
	const { w, d, h } = STAND[ex.mount];
	const brass = (geo: THREE.BufferGeometry, x: number, y: number, z: number): THREE.Mesh => {
		const mesh = new THREE.Mesh(geo, m.brass);
		mesh.position.set(x, y, z);
		mesh.castShadow = true;
		grp.add(mesh);
		return mesh;
	};

	const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, SLAB, d + 0.12), m.stone);
	slab.position.y = SLAB / 2;
	slab.castShadow = true;
	slab.receiveShadow = true;
	grp.add(slab);
	const core = new THREE.Mesh(new THREE.BoxGeometry(w - 0.02, h - SLAB - 0.01, d - 0.02), m.core);
	core.position.y = SLAB + (h - SLAB - 0.01) / 2;
	grp.add(core);

	const { cloth, trim } = tableclothGeo(w / 2, d / 2, h - SLAB - 0.016, seed);
	const silk = new THREE.Mesh(cloth, m.silk);
	silk.position.y = h;
	silk.castShadow = true;
	silk.receiveShadow = true;
	grp.add(silk);
	const border = new THREE.Mesh(trim, m.trim);
	border.position.y = h;
	grp.add(border);

	const deck = h + 0.001;
	let mountY = deck;
	if (ex.mount === 'crown') {
		// a silk-covered head form: the band rests on its shoulder and the pendants hang clear
		const colH = 0.3;
		const col = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.102, colH, 48), m.silk);
		col.position.y = deck + colH / 2;
		col.castShadow = true;
		col.receiveShadow = true;
		grp.add(col);
		const dome = new THREE.Mesh(new THREE.SphereGeometry(0.082, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.silk);
		dome.scale.y = 0.42;
		dome.position.y = deck + colH;
		grp.add(dome);
		brass(new THREE.CylinderGeometry(0.108, 0.112, 0.01, 48), 0, deck + 0.005, 0);
		mountY = deck + colH;
	} else if (ex.mount === 'cap') {
		const riserH = 0.14;
		const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, riserH, 40), m.silk);
		riser.position.y = deck + riserH / 2;
		riser.castShadow = true;
		grp.add(riser);
		const dome = new THREE.Mesh(new THREE.SphereGeometry(0.068, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), m.silk);
		dome.scale.y = 0.7;
		dome.position.y = deck + riserH;
		grp.add(dome);
		brass(new THREE.CylinderGeometry(0.094, 0.098, 0.01, 40), 0, deck + 0.005, 0);
		mountY = deck + riserH;
	} else if (ex.mount === 'helm') {
		const postH = 0.3;
		brass(new THREE.CylinderGeometry(0.07, 0.08, 0.012, 28), 0, deck + 0.006, 0);
		brass(new THREE.CylinderGeometry(0.01, 0.013, postH, 16), 0, deck + postH / 2, 0);
		const pad = new THREE.Mesh(new THREE.SphereGeometry(0.074, 24, 14), m.silk);
		pad.scale.set(1, 0.72, 1);
		pad.position.y = deck + postH;
		grp.add(pad);
		mountY = deck + postH - 0.03;
	} else if (ex.mount === 'sword') {
		// two forked posts under the blade, set a quarter of its length either side of the middle
		const off = swordLength * 0.24;
		for (const s of [-1, 1]) {
			const cx = s * off * Math.cos(SWORD_TILT);
			const cy = deck + SWORD_REST + s * off * Math.sin(SWORD_TILT) - 0.016;
			brass(new THREE.CylinderGeometry(0.03, 0.036, 0.01, 18), cx, deck + 0.005, 0);
			brass(new THREE.CylinderGeometry(0.006, 0.008, cy - deck - 0.016, 12), cx, deck + (cy - deck - 0.016) / 2, 0);
			const fork = brass(new THREE.TorusGeometry(0.017, 0.0038, 8, 18, Math.PI), cx, cy, 0);
			fork.rotation.z = Math.PI + SWORD_TILT;
		}
		mountY = deck + SWORD_REST;
	} else if (ex.mount === 'bow') {
		// two forked posts under the limbs; the string hangs level below them
		const top = deck + JUMONG_BOW.seat + JUMONG_BOW.restY - 0.026;
		for (const s of [-1, 1]) {
			const cx = s * JUMONG_BOW.restX;
			brass(new THREE.CylinderGeometry(0.03, 0.036, 0.01, 18), cx, deck + 0.005, -0.03);
			brass(new THREE.CylinderGeometry(0.006, 0.008, top - deck, 12), cx, deck + (top - deck) / 2, -0.03);
			const arm = brass(new THREE.CylinderGeometry(0.0055, 0.0055, 0.036, 10), cx, top, -0.014);
			arm.rotation.x = Math.PI / 2;
			const fork = brass(new THREE.TorusGeometry(0.016, 0.0036, 8, 18, Math.PI), cx, top + 0.014, 0);
			fork.rotation.z = Math.PI;
			fork.rotation.y = Math.PI / 2;
		}
		mountY = deck + JUMONG_BOW.seat;
	} else if (ex.mount === 'bell') {
		brass(new THREE.CylinderGeometry(0.05, 0.058, 0.01, 24), 0, deck + 0.005, -0.014);
		brass(new THREE.CylinderGeometry(0.0055, 0.007, 0.11, 12), 0, deck + 0.055, -0.014);
		mountY = deck;
	} else {
		// a floor cup for the butt and a back post with two ring clamps for the shaft
		brass(new THREE.CylinderGeometry(0.034, 0.042, 0.03, 24), 0, deck + 0.015, 0);
		brass(new THREE.CylinderGeometry(0.011, 0.014, 1.2, 14), 0, deck + 0.6, -0.075);
		brass(new THREE.CylinderGeometry(0.05, 0.06, 0.012, 20), 0, deck + 0.006, -0.075);
		for (const y of [0.55, 1.16]) {
			const clamp = brass(new THREE.TorusGeometry(0.0205, 0.0042, 8, 20), 0, deck + y, 0);
			clamp.rotation.x = Math.PI / 2;
			const arm = brass(new THREE.CylinderGeometry(0.005, 0.005, 0.06, 10), 0, deck + y, -0.045);
			arm.rotation.x = Math.PI / 2;
		}
		mountY = deck + 0.012;
	}

	// the caption plate leans back on a brass wedge at the front of the top
	const plateW = Math.min(0.26, w * 0.44);
	const plateH = (plateW * 232) / 768;
	const plate = new THREE.Group();
	plate.position.set(ex.mount === 'bow' ? -w * 0.28 : 0, deck + plateH * 0.3 + 0.004, d / 2 - 0.036);
	plate.rotation.x = -1.02;
	const back = new THREE.Mesh(new THREE.BoxGeometry(plateW + 0.012, plateH + 0.012, 0.006), m.brass);
	back.castShadow = true;
	plate.add(back);
	const faceMat = new THREE.MeshStandardMaterial({ map: plaqueTexture(ex), roughness: 0.42, metalness: 0.25 });
	faceMat.userData.owned = true;
	const face = new THREE.Mesh(new THREE.PlaneGeometry(plateW, plateH), faceMat);
	face.position.z = 0.0036;
	plate.add(face);
	grp.add(plate);

	return { group: grp, mountY };
}

/* ------------------------------------------------------------------ gallery */

const ROW_Z = [0, -1.7, -3.4, -5.1, -6.8] as const;
const ROW_Y = [0.06, 0.24, 0.42, 0.6, 0.78] as const;
const GAP = 0.3;
const GROUP_GAP = 0.56;
/** Seconds a stand takes to glide to a new place. */
const GLIDE = 1.25;
/** How far a picked piece rises off its mount, metres. */
const LIFT = 0.085;
/** Where a picked stand comes to: the open floor in front of the first row. */
const FRONT = new THREE.Vector3(0, ROW_Y[0], 2.2);

type Unit = {
	ex: ExhibitSpec;
	group: THREE.Group;
	pivot: THREE.Group;
	/** The pivot's resting place inside the unit, and the piece's size. */
	home: THREE.Vector3;
	size: THREE.Vector3;
	width: number;
	/** Its place in the rows under the current sort. */
	slot: THREE.Vector3;
	from: THREE.Vector3;
	to: THREE.Vector3;
	t: number;
	delay: number;
	lift: number;
	spin: number;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function buildCrowns(_opts: BuildOptions): SiteBuild {
	const g = {
		height: () => 0,
		color: () => '#dcd6cc',
		cover: () => 0
	};

	const s = startSite('crowns', g, {
		near: { minX: -20, maxX: 20, minZ: -18, maxZ: 14 },
		cell: 2,
		far: 56,
		farCell: 8,
		center: [0, -3.4],
		seed: 3
	});

	const kit = surfaceKit();
	const mats = relicMaterials(crownMaterials(kit), kit);

	const silkByNation = {} as Record<Nation, THREE.MeshPhysicalMaterial>;
	for (const key of NATION_ORDER) {
		const spec = NATIONS[key];
		// white and black silk carry less dye: a little glossier, and the black keeps a cool sheen
		silkByNation[key] = silkMaterial(kit, spec.silk, spec.sheen, { roughness: key === 'samhan' ? 0.52 : 0.6 });
	}
	const stand: Omit<StandMats, 'silk'> = {
		trim: windify(metalMaterial(kit, { color: '#f0c670', roughness: 0.5, bump: 0.5 })),
		brass: metalMaterial(kit, { color: '#d9b572', roughness: 0.34, bump: 0.08 }),
		stone: new THREE.MeshStandardMaterial({ color: '#ece6da', roughness: 0.5, metalness: 0, roughnessMap: kit.wornR }),
		core: new THREE.MeshStandardMaterial({ color: '#101012', roughness: 0.95, metalness: 0 })
	};
	stand.stone.userData.owned = true;
	stand.core.userData.owned = true;

	// Open terraces, one row to a step, so every row is seen over the one in front
	box(s.b, 'stone', at(0, 0.03, -3.2), 0, 0, 0, 14, 0.06, 13.2, { bevel: 0.03 });
	const BACK = -8.3;
	for (let i = 1; i < ROW_Z.length; i++) {
		const front = ROW_Z[i] + 0.82;
		box(s.b, 'stone', at(0, (ROW_Y[i - 1] + ROW_Y[i]) / 2, (front + BACK) / 2), 0, 0, 0, 11.6, ROW_Y[i] - ROW_Y[i - 1], front - BACK, { bevel: 0.02 });
	}

	const group = new THREE.Group();
	group.name = 'crowns';

	// A soft gallery key and a cool rim over the studio reflections; the picked piece gets its own spot
	const fill = new THREE.DirectionalLight('#fff3e2', 0.55);
	fill.position.set(6, 10, 11);
	group.add(fill);
	const rim = new THREE.DirectionalLight('#dfe9f8', 0.4);
	rim.position.set(-8, 7, -10);
	group.add(rim);
	const spot = new THREE.SpotLight('#fff0d8', 0, 7, 0.34, 0.7, 1.6);
	spot.position.set(0, 4, 4);
	group.add(spot, spot.target);

	/* ------------------------------------------------------------ units */

	const units: Unit[] = [];
	const proxies: THREE.Mesh[] = [];
	const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
	proxyMat.userData.owned = true;
	const bounds = new THREE.Box3();

	EXHIBITS.forEach((ex, i) => {
		const piece = ex.make(mats);
		piece.scale.setScalar(ex.scale ?? 1);

		// a sword lies along its cradles, centred on its own length
		let swordLength = 0;
		if (ex.mount === 'sword') {
			const local = bounds.setFromObject(piece);
			swordLength = local.max.y - local.min.y;
			const mid = (local.max.y + local.min.y) / 2;
			piece.rotation.z = SWORD_TILT - Math.PI / 2;
			piece.position.set(-mid * Math.cos(SWORD_TILT), -mid * Math.sin(SWORD_TILT), 0);
		}

		const unit = new THREE.Group();
		unit.name = `exhibit-${ex.id}`;
		const { group: standGroup, mountY } = buildStand(ex, { ...stand, silk: silkByNation[ex.nation] }, 11 + i * 7.3, swordLength);
		unit.add(standGroup);

		// the piece hangs from a pivot at its own centre, so it can lift and turn in place
		const holder = new THREE.Group();
		holder.position.y = mountY + (ex.seat ?? 0);
		holder.add(piece);
		holder.updateMatrixWorld(true);
		const pBox = new THREE.Box3().setFromObject(holder);
		const home = pBox.getCenter(new THREE.Vector3());
		const size = pBox.getSize(new THREE.Vector3());
		const pivot = new THREE.Group();
		pivot.position.copy(home);
		holder.position.sub(home);
		pivot.add(holder);
		unit.add(pivot);

		const { w, d } = STAND[ex.mount];
		const top = pBox.max.y + 0.04;
		const proxy = new THREE.Mesh(new THREE.BoxGeometry(Math.max(w, size.x) + 0.06, top, Math.max(d, size.z) + 0.06), proxyMat);
		proxy.position.y = top / 2;
		proxy.userData.exhibit = ex.id;
		unit.add(proxy);
		proxies.push(proxy);

		group.add(unit);
		units.push({ ex, group: unit, pivot, home, size, width: w, slot: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), t: 1, delay: 0, lift: 0, spin: 0 });
	});

	/* ------------------------------------------------------------ rows */

	const nationRank = (n: Nation) => NATION_ORDER.indexOf(n);
	const categoryRank = (c: Category) => CATEGORY_ORDER.indexOf(c);

	function rowsFor(sort: GallerySort): { en: string; ko: string; units: Unit[] }[] {
		if (sort === 'category') {
			return CATEGORY_ORDER.map((c) => ({
				...CATEGORIES[c],
				units: units.filter((u) => u.ex.category === c).sort((a, b) => nationRank(a.ex.nation) - nationRank(b.ex.nation))
			}));
		}
		return NATION_ROWS.map((row) => ({
			en: row.map((n) => NATIONS[n].en).join(' · '),
			ko: row.map((n) => NATIONS[n].ko).join(' · '),
			units: units
				.filter((u) => row.includes(u.ex.nation))
				.sort((a, b) => nationRank(a.ex.nation) - nationRank(b.ex.nation) || categoryRank(a.ex.category) - categoryRank(b.ex.category))
		}));
	}

	// Row titles inlaid in the floor in front of each row; they fade out, change and fade back on a re-sort
	const titleMat: THREE.MeshStandardMaterial[] = [];
	const titleCanvas: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; tex: THREE.CanvasTexture }[] = [];
	ROW_Z.forEach((z, r) => {
		const [c, cg] = paintCanvas(2048, 128);
		const tex = new THREE.CanvasTexture(c);
		tex.colorSpace = THREE.SRGBColorSpace;
		tex.anisotropy = 8;
		tex.userData.owned = true;
		const mat = new THREE.MeshStandardMaterial({ map: tex, color: '#ffffff', roughness: 0.45, metalness: 0.5, transparent: true, depthWrite: false, opacity: 1 });
		mat.userData.owned = true;
		const plane = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2 / 16), mat);
		plane.rotation.x = -Math.PI / 2;
		plane.position.set(0, ROW_Y[r] + 0.004, z + 0.64);
		plane.receiveShadow = true;
		plane.renderOrder = 2;
		group.add(plane);
		titleMat.push(mat);
		titleCanvas.push({ c, g: cg, tex });
	});

	function paintTitles(rows: { en: string; ko: string }[]): void {
		rows.forEach((row, r) => {
			const { g: cg, tex } = titleCanvas[r];
			cg.clearRect(0, 0, 2048, 128);
			cg.textBaseline = 'middle';
			cg.textAlign = 'center';
			cg.fillStyle = '#5b4a2c';
			const text = `${row.ko}   ·   ${row.en.toUpperCase()}`;
			cg.font = '600 62px "Apple SD Gothic Neo", "Noto Sans KR", -apple-system, "Helvetica Neue", sans-serif';
			if ('letterSpacing' in cg) (cg as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '6px';
			let px = 62;
			while (px > 28 && cg.measureText(text).width > 1960) {
				px -= 2;
				cg.font = `600 ${px}px "Apple SD Gothic Neo", "Noto Sans KR", -apple-system, "Helvetica Neue", sans-serif`;
			}
			cg.fillText(text, 1024, 66);
			// a hairline either side of the words
			const half = cg.measureText(text).width / 2 + 40;
			cg.fillRect(1024 - half - 240, 64, 240, 3);
			cg.fillRect(1024 + half, 64, 240, 3);
			tex.needsUpdate = true;
		});
	}

	/* ------------------------------------------------------------ cameras */

	const views: View[] = [
		{ id: 'board', en: 'Gallery', ko: '전시실 전체', pos: [0, 3.9, 6.9], target: [0, 1.15, -3.1], fov: 42 },
		...ROW_Z.map((z, r): View => ({ id: `row-${r}`, en: '', ko: '', pos: [0, 3, z + 5], target: [0, ROW_Y[r] + 1.1, z], fov: 38 }))
	];

	function frameRows(rows: { en: string; ko: string; units: Unit[] }[], widths: number[]): void {
		rows.forEach((row, r) => {
			const v = views[r + 1];
			v.en = row.en;
			v.ko = row.ko;
			const tall = row.units.some((u) => u.ex.mount === 'pole');
			// stand a little above the pieces and look along the row, not down on the cloths
			const dist = THREE.MathUtils.clamp((widths[r] / 2 + 0.45) / 0.5, tall ? 5.2 : 3.2, 9.5);
			const aimY = ROW_Y[r] + (tall ? 1.55 : 1.16);
			v.pos = [0, aimY + dist * 0.17, ROW_Z[r] + dist * 0.985];
			v.target = [0, aimY, ROW_Z[r]];
		});
	}

	/* ------------------------------------------------------------ arrange, pick, select */

	let sort: GallerySort = 'category';
	let selected: Unit | null = null;
	let moving = false;
	/** 0..2: titles fade out over the first half, swap at 1, fade in over the second. 2 is settled. */
	let titlePhase = 2;
	let nextTitles: { en: string; ko: string }[] | null = null;

	function glide(u: Unit, to: THREE.Vector3, delay: number): void {
		u.from.copy(u.group.position);
		u.to.copy(to);
		u.t = u.from.distanceToSquared(to) < 1e-6 ? 1 : 0;
		u.delay = delay;
		if (u.t < 1) moving = true;
	}

	function arrange(next: GallerySort, jump = false): void {
		sort = next;
		const rows = rowsFor(next);
		const widths: number[] = [];
		let order = 0;
		rows.forEach((row, r) => {
			const gaps = row.units.map((u, i) => (i === 0 ? 0 : next === 'nation' && row.units[i - 1].ex.nation !== u.ex.nation ? GROUP_GAP : GAP));
			const total = row.units.reduce((sum, u, i) => sum + u.width + gaps[i], 0);
			widths.push(total);
			let x = -total / 2;
			row.units.forEach((u, i) => {
				x += gaps[i];
				u.slot.set(x + u.width / 2, ROW_Y[r], ROW_Z[r]);
				x += u.width;
				// the piece brought forward keeps the front of the hall; only its empty place moves
				if (u === selected) return;
				if (jump) {
					u.group.position.copy(u.slot);
					u.from.copy(u.slot);
					u.to.copy(u.slot);
					u.t = 1;
				} else glide(u, u.slot, order * 0.028);
				order++;
			});
		});
		frameRows(rows, widths);
		if (jump) {
			paintTitles(rows);
			titlePhase = 2;
			for (const m of titleMat) m.opacity = 1;
		} else {
			nextTitles = rows;
			// mid fade-in, turn round at the same opacity; mid fade-out, carry on
			if (titlePhase >= 1) titlePhase = 2 - titlePhase;
		}
	}
	arrange('category', true);

	const walk = (mode: GallerySort): string[] => rowsFor(mode).flatMap((row) => row.units.map((u) => u.ex.id));
	const walks: Record<GallerySort, string[]> = { category: walk('category'), nation: walk('nation') };

	const gallery: Gallery = {
		items: EXHIBITS.map(
			(ex): GalleryItem => ({
				rank: { category: walks.category.indexOf(ex.id), nation: walks.nation.indexOf(ex.id) },
				id: ex.id,
				en: ex.en,
				ko: ex.ko,
				nation: { id: ex.nation, en: NATIONS[ex.nation].en, ko: NATIONS[ex.nation].ko, color: NATIONS[ex.nation].silk },
				category: { id: ex.category, en: CATEGORIES[ex.category].en, ko: CATEGORIES[ex.category].ko },
				status: ex.status,
				date: ex.date,
				size: ex.size,
				where: ex.where,
				note: ex.note,
				board: ex.board
			})
		),
		get sort() {
			return sort;
		},
		arrange,
		select(id) {
			const next = id ? (units.find((u) => u.ex.id === id) ?? null) : null;
			if (next === selected) return;
			if (selected) glide(selected, selected.slot, 0);
			selected = next;
			if (next) glide(next, FRONT, 0);
		},
		pick(ray) {
			const hit = ray.intersectObjects(proxies, false)[0];
			return hit ? (hit.object.userData.exhibit as string) : null;
		},
		focus(id) {
			const u = units.find((x) => x.ex.id === id);
			if (!u) return null;
			// framed where it will stand once brought forward; it turns, so its width is its widest side
			return {
				center: [FRONT.x + u.home.x, FRONT.y + u.home.y + LIFT, FRONT.z + u.home.z],
				size: [Math.max(u.size.x, u.size.z), u.size.y],
				yaw: u.ex.yaw ?? 0.28
			};
		}
	};

	s.root.add(group);

	const site = assemble({
		...s,
		views,
		center: [0, -3.4],
		radius: 14,
		haze: '#e4ded4',
		realm: {
			// A bright, even gallery sky; metals mirror a lit studio room rather than this gradient
			top: '#efeae0',
			bottom: '#c3bbad',
			fog: '#e2dcd1',
			fogNear: 30,
			fogFar: 90,
			sun: '#fff4e2',
			sunI: 1.9,
			hemi: '#f6f2ea',
			ground: '#a39a8b',
			hemiI: 0.28,
			env: 1,
			exposure: 0.86,
			bloom: 0.1,
			light: 'day',
			studio: true
		}
	});

	/* ------------------------------------------------------------ per frame */

	let windOn = true;
	const baseTick = site.tick;
	const baseLayers = site.setLayers;
	const baseDispose = site.dispose;
	const TAU = Math.PI * 2;

	site.setLayers = (on) => {
		baseLayers(on);
		windOn = on.wind;
	};

	site.tick = (t, dt) => {
		baseTick(t, dt);
		const d = Math.max(0, Math.min(0.1, dt));
		WIND.t.value = t;
		WIND.k.value += ((windOn ? 1 : 0) - WIND.k.value) * Math.min(1, d * 1.6);

		if (moving) {
			let busy = false;
			for (const u of units) {
				if (u.t >= 1) continue;
				busy = true;
				if (u.delay > 0) {
					u.delay -= d;
					continue;
				}
				u.t = Math.min(1, u.t + d / GLIDE);
				const k = ease(u.t);
				// stands rise over one another instead of sliding through
				const arc = Math.sin(k * Math.PI) * Math.min(0.75, 0.16 + u.from.distanceTo(u.to) * 0.085);
				u.group.position.lerpVectors(u.from, u.to, k);
				u.group.position.y += arc;
			}
			moving = busy;
		}
		if (titlePhase < 2) {
			const before = titlePhase;
			titlePhase = Math.min(2, titlePhase + d / 0.45);
			if (before < 1 && titlePhase >= 1 && nextTitles) {
				paintTitles(nextTitles);
				nextTitles = null;
			}
			const o = titlePhase < 1 ? 1 - titlePhase : titlePhase - 1;
			for (const m of titleMat) m.opacity = o;
		}

		// the picked piece floats off its mount and turns once every fourteen seconds; the rest settle back
		for (const u of units) {
			const want = u === selected ? 1 : 0;
			if (u.lift !== want) {
				u.lift += (want - u.lift) * Math.min(1, d * 5);
				if (Math.abs(want - u.lift) < 0.0015) u.lift = want;
			}
			if (u === selected) u.spin += d * (TAU / 14) * u.lift;
			else if (u.spin !== 0) {
				const rest = Math.round(u.spin / TAU) * TAU;
				u.spin += (rest - u.spin) * Math.min(1, d * 4.5);
				if (Math.abs(rest - u.spin) < 0.002) u.spin = 0;
			}
			u.pivot.position.y = u.home.y + u.lift * (LIFT + Math.sin(t * 1.1) * 0.004);
			u.pivot.rotation.y = u.spin;
		}

		const want = selected ? 9 : 0;
		spot.intensity += (want - spot.intensity) * Math.min(1, d * 4);
		if (selected) {
			const p = selected.group.position;
			spot.target.position.set(p.x + selected.home.x, p.y + selected.home.y, p.z + selected.home.z);
			spot.position.set(p.x + 0.5, p.y + selected.home.y + 1.5, p.z + 1.1);
		}
	};

	Object.defineProperty(site, 'live', {
		get: () => moving || units.some((u) => u.lift > 0 || u.spin !== 0)
	});
	site.gallery = gallery;

	site.dispose = () => {
		kit.dispose();
		baseDispose();
	};

	return site;
}
