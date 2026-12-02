import * as THREE from 'three';
import type { BuildOptions, SiteBuild } from './types';
import { jumongBowStave, jumongQuiver, type RelicMats } from './relicModels';
import { crowBlade, crowBladeLength, heavenlyHorseSword, lotusSword, seaDragonSword, CROW_BLADE_ORDER } from './relicSwords';
import { stripGeo } from './relicSurface';
import { cloth } from './attireCloth';
import { lump } from './attireShape';
import { dressFigure, Y, type Figure, type Outfit } from './attire';
import { relic } from './crownHall';
import { buildHall, type ExhibitSpec, type HallSpec } from './hall';

/**
 * The hall of armour and dress: what each kingdom wore, by rank and by trade, and what the chronicle's
 * own people and gods wear, each on a mannequin at true size. The figures are cut in `attire.ts`; the
 * hall (stands, rows, sorting, picking) is `hall.ts`; this file is who stands in it and on what evidence.
 *
 * Nothing worn on a head or carried in a hand is modelled here. Every crown, cap, helmet, sword, bow
 * and halberd is taken by id from the relic hall (`relic()` in `crownHall.ts`), so the two halls show
 * one model, and a change to a relic changes it on everyone who wears it.
 */

const WHITE = '#ece7da';
const HEMP = '#e2dac6';
const BLACK = '#17151a';
const CHARCOAL = '#2b2a30';
const SILLA_BLUE = '#1f4c9e';
const CRIMSON = '#a81b22';
const GOGURYEO_RED = '#8d1217';
const PURPLE = '#5a2a82';

/* ------------------------------------------------------------------ things carried */

/** Something from the relic hall that a figure carries: which relic, and where on the figure it goes. */
type Carry = {
	relic: string;
	/** One sword out of a rack of several; otherwise the relic's own model. */
	make?: (m: RelicMats) => THREE.Group;
	/** Worn at the hip, so the arms are held a little clear of it. */
	hip?: boolean;
	place: (piece: THREE.Group, fig: Figure) => THREE.Object3D;
};

/** A sword worn at the left hip: ring up and forward, point down and behind. */
const atHip = (relicId: string, y = 1.12, make?: Carry['make']): Carry => ({
	relic: relicId,
	make,
	hip: true,
	place: (sword, fig) => {
		const turn = new THREE.Group();
		sword.rotation.y = Math.PI / 2;
		turn.add(sword);
		turn.rotation.x = Math.PI + 0.42;
		turn.position.set(fig.hip.x + 0.03, y, 0.13);
		return turn;
	}
});

/** Five swords across the back, hilts fanned above the shoulders and points meeting at the belt: the rack's own five. */
const fanOnBack = (): Carry[] =>
	CROW_BLADE_ORDER.map((id, i) => ({
		relic: 'gesomun-swords',
		make: (m: RelicMats) => crowBlade(m, id),
		place: (sword: THREE.Group) => {
			const x = (i - 2) * 0.15;
			const centre = i === 2;
			const length = crowBladeLength(id);
			const turn = new THREE.Group();
			turn.add(sword);
			turn.rotation.z = Math.PI - Math.asin((x * 0.86) / length);
			turn.position.set(x, 1.69 + (centre ? 0.05 : 0) - Math.abs(i - 2) * 0.02, -0.235 - (i % 2) * 0.012);
			return turn;
		}
	}));

/** A sword held upright in the right hand, point up. */
const inRightHand = (relicId: string): Carry => ({
	relic: relicId,
	place: (sword, fig) => {
		const turn = new THREE.Group();
		turn.add(sword);
		turn.rotation.set(0.06, 0, 0.05);
		turn.position.set(fig.hands.right.x - 0.012, fig.hands.right.y - 0.2, fig.hands.right.z + 0.085);
		return turn;
	}
});

/** A pole arm stood on the floor at the wearer's left. */
const stoodBeside = (relicId: string): Carry => ({
	relic: relicId,
	place: (pole) => {
		pole.position.set(0.44, 0, 0.1);
		return pole;
	}
});

/** Jumong's strung bow held upright in the left hand, the string toward the body: the relic's stave without its case. */
const bowInHand = (): Carry => ({
	relic: 'jumong-bow',
	make: jumongBowStave,
	place: (stave, fig) => {
		// the model lies level with its grip 15.6 cm above the string; stood on end, the grip comes to the fist
		const turn = new THREE.Group();
		turn.add(stave);
		turn.rotation.set(0, Math.PI / 2, Math.PI / 2);
		turn.position.set(fig.hands.left.x + 0.03, fig.hands.left.y - 0.075, fig.hands.left.z - 0.15);
		return turn;
	}
});

/** His quiver slung behind the right hip, mouth up and tipped back. */
const quiverAtHip = (): Carry => ({
	relic: 'jumong-bow',
	make: (m) => jumongQuiver(m),
	place: (quiver) => {
		quiver.rotation.set(-0.3, 0, 0.3);
		quiver.position.set(-0.15, 0.86, -0.2);
		return quiver;
	}
});

/** A hoop held level in both hands before the belt. */
const inBothHands = (relicId: string): Carry => ({
	relic: relicId,
	place: (piece, fig) => {
		const turn = new THREE.Group();
		turn.add(piece);
		turn.rotation.x = 0.5;
		turn.position.set(0, fig.hands.left.y - 0.02, fig.hands.left.z + 0.13);
		return turn;
	}
});

/** A tablet of office (笏): held upright in both hands before the breast, or tucked in the belt when the arms are down. */
function tablet(m: RelicMats, fig: Figure): THREE.Mesh {
	const ivory = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.33, 0.006), m.jade);
	if (fig.pose === 'court') {
		ivory.position.set(0, fig.hands.left.y + 0.14, fig.hands.left.z + 0.012);
		ivory.rotation.set(-0.3, 0, 0);
	} else {
		const s = fig.surface(1.2);
		ivory.position.set(-0.075, 1.2, (s.cz ?? 0) + s.rz + 0.016);
		ivory.rotation.set(-0.1, 0, 0.2);
	}
	ivory.castShadow = true;
	return ivory;
}

/** A ribbon tied in a bow on the breast, its ends left long. */
function bow(m: RelicMats, fig: Figure, color: string, y: number): THREE.Object3D[] {
	const silk = cloth(m, color);
	const at = fig.surface(y);
	const z = (at.cz ?? 0) + at.rz + 0.012;
	const out: THREE.Object3D[] = [];
	for (const s of [1, -1]) {
		const loop = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.009, 8, 20), silk);
		loop.scale.set(1.5, 0.8, 0.5);
		loop.position.set(s * 0.04, y, z);
		loop.rotation.z = s * 0.3;
		out.push(loop);
		const tail = new THREE.Mesh(
			stripGeo({
				spine: [new THREE.Vector3(s * 0.006, y, z + 0.004), new THREE.Vector3(s * 0.03, y - 0.16, z + 0.03), new THREE.Vector3(s * 0.04, y - 0.36, z + 0.04), new THREE.Vector3(s * 0.045, y - 0.56, z + 0.04)],
				width: 0.034,
				face: new THREE.Vector3(0, 0, 1),
				twist: s * 0.4,
				sway: 0.032,
				swayPow: 1.4,
				segU: 3,
				segV: 24,
				uv: 'metres'
			}),
			silk
		);
		out.push(tail);
	}
	out.push(lump(silk, 0.014, 0.014, 0.014, 0, y, z + 0.006));
	return out;
}

/** Girdle pendants of jade (珮) at each hip and the broad ribbon (綬) down the back, for the dress of high ceremony. */
function pendants(m: RelicMats, fig: Figure): THREE.Object3D[] {
	const out: THREE.Object3D[] = [];
	const at = fig.surface(1.06);
	for (const s of [1, -1]) {
		const x = s * (at.rx * 0.78 + 0.012);
		const z = (at.cz ?? 0) + at.rz * 0.62 + 0.03;
		const cord = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, 1.07, z), new THREE.Vector3(x * 1.06, 0.86, z + 0.03), new THREE.Vector3(x * 1.1, 0.62, z + 0.04)], width: 0.006, face: new THREE.Vector3(s * 0.5, 0, 1), sway: 0.014, segU: 1, segV: 14, uv: 'metres' }), cloth(m, '#b5402a'));
		out.push(cord);
		// a bar, a disc, two side pieces and a drop, top to bottom
		const parts: [number, number, number, number][] = [
			[0.98, 0.03, 0.008, 0.012],
			[0.88, 0.022, 0.022, 0.03],
			[0.78, 0.03, 0.01, 0.036],
			[0.68, 0.014, 0.024, 0.04]
		];
		for (const [y, w, h, dz] of parts) out.push(lump(m.jade, w, h, 0.004, x * (1 + (1.07 - y) * 0.22), y, z + dz, [0, s * 0.5, 0]));
	}
	const back = fig.surface(1.0);
	const bz = (back.cz ?? 0) - back.rz - 0.02;
	const ribbon = new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(0, 1.07, bz + 0.01), new THREE.Vector3(0, 0.85, bz - 0.03), new THREE.Vector3(0, 0.62, bz - 0.06), new THREE.Vector3(0, 0.42, bz - 0.07)], width: 0.16, face: new THREE.Vector3(0, 0, -1), sway: 0.02, swayPow: 1.5, segU: 4, segV: 20, uv: 'metres' }), cloth(m, '#8d1217', { damask: true }));
	out.push(ribbon);
	return out;
}

/** A long string of wooden beads round the neck, hanging to the belt. */
function beads(m: RelicMats, fig: Figure): THREE.Object3D[] {
	const out: THREE.Object3D[] = [];
	const wood = cloth(m, '#6a4a2e', { rough: 0.9 });
	const N = 46;
	for (let i = 0; i < N; i++) {
		const a = (i / N) * Math.PI * 2;
		// a loop that lies on the shoulders and hangs down the breast
		const drop = Math.pow((1 + Math.cos(a)) / 2, 1.6);
		const y = 1.455 - drop * 0.36;
		const s = fig.surface(Math.max(1.09, y));
		const x = Math.sin(a) * (0.085 - drop * 0.045);
		const z = Math.cos(a) > 0 ? (s.cz ?? 0) + s.rz * Math.sqrt(Math.max(0, 1 - Math.pow(x / s.rx, 2))) + 0.014 : -0.02 + Math.cos(a) * 0.07;
		out.push(lump(wood, 0.0085, 0.0085, 0.0085, x, y, z));
	}
	return out;
}

/** Long tassels hung from the sash at one side, in two colours. */
function tassels(m: RelicMats, fig: Figure, colors: string[]): THREE.Object3D[] {
	const at = fig.surface(1.08);
	const z = (at.cz ?? 0) + at.rz + 0.03;
	return colors.map((color, i) => {
		const x = 0.07 + i * 0.045;
		return new THREE.Mesh(stripGeo({ spine: [new THREE.Vector3(x, 1.08, z), new THREE.Vector3(x + 0.01, 0.9, z + 0.04), new THREE.Vector3(x + 0.015, 0.7, z + 0.06), new THREE.Vector3(x + 0.02, 0.48, z + 0.06)], width: (t) => 0.014 + t * 0.03, face: new THREE.Vector3(0, 0, 1), sway: 0.03, swayPow: 1.4, segU: 3, segV: 20, uv: 'metres' }), cloth(m, color));
	});
}

/** Gold flower pins set in a woman's dressed hair. */
function pins(m: RelicMats): THREE.Object3D[] {
	const out: THREE.Object3D[] = [];
	const at: [number, number, number, number][] = [
		[0, Y.top + 0.012, 0.062, 0.016],
		[0.05, Y.top - 0.006, 0.05, 0.011],
		[-0.05, Y.top - 0.006, 0.05, 0.011]
	];
	for (const [x, y, z, r] of at) {
		for (let i = 0; i < 6; i++) {
			const a = (i / 6) * Math.PI * 2;
			out.push(lump(m.gold, r * 0.5, r * 0.5, r * 0.22, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, z, [-0.5, 0, 0]));
		}
		out.push(lump(m.garnet, r * 0.32, r * 0.32, r * 0.3, x, y, z + 0.003));
	}
	return out;
}

/** What a figure wears: an outfit, with its head piece and whatever it carries named by their ids in the relic hall. */
type Kit = Omit<Outfit, 'head'> & {
	head?: { relic: string; lift?: number };
	carry?: Carry[];
};

/** A figure for the hall: its maker, whose dress it is, and which relics it shares with the relic hall. */
function fig(o: Kit): Pick<ExhibitSpec, 'make' | 'wears' | 'gender'> {
	const { head, carry = [], extras, ...rest } = o;
	const wears = [...new Set([...(head ? [head.relic] : []), ...carry.map((c) => c.relic)])];
	// fail when the hall is described, not when it is built, if a relic id is wrong
	const worn = head ? relic(head.relic) : null;
	for (const c of carry) relic(c.relic);
	return {
		wears,
		gender: o.woman ? 'f' : 'm',
		make: (m) =>
			dressFigure(m, {
				...rest,
				// a cap or a crown sits on dressed hair; a helmet covers it
				hair: rest.hair ?? (worn && worn.mount !== 'helm' ? 'bare' : undefined),
				armsOut: rest.armsOut ?? (carry.some((c) => c.hip) ? 0.1 : undefined),
				head: worn ? { make: worn.make, seat: worn.mount === 'crown' ? 'crown' : worn.mount === 'helm' ? 'helm' : 'cap', lift: head?.lift, scale: worn.scale } : undefined,
				extras: (mm, f) => [...carry.map((c) => c.place((c.make ?? relic(c.relic).make)(mm), f)), ...(extras ? extras(mm, f) : [])]
			})
	};
}

/* ------------------------------------------------------------------ the figures */

const EXHIBITS: ExhibitSpec[] = [
	/* -------------------------------------------------- Silla */
	{
		id: 'sunduk',
		unique: true,
		nation: 'silla',
		category: 'royal',
		mount: 'mannequin',
		en: 'Queen Sunduk',
		ko: '선덕여왕',
		status: 'fictional',
		date: 'r. 632–647',
		size: 'Figure 1.62 m; crown 32.5 cm',
		where: 'The chronicle’s board, over the Cheonmachong crown and the Geumgwanchong gold belt (Gyeongju National Museum)',
		note: 'No picture of a Silla queen survives, so the robe is the chronicle’s: crimson silk woven with gold phoenixes, a blue collar-cape edged in gold over the shoulders, and a red ribbon tied on the breast. What she wears with it is excavated. The gold crown with its three 出 trees and two antlers is the kind found in the fifth- and sixth-century royal mounds of Gyeongju, and the gold belt with its hanging chains of plaques, a fish, a knife and curved jades comes from the same tombs. Sleeves this wide belong to the throne: the law of 520 graded dress by rank.',
		look: ['Roundels of gold in the crimson: the phoenix brocade', 'The belt’s pendants hang to different lengths and end in charms of gold and jade', 'The blue yoke over the shoulders is Silla’s own colour'],
		story: 'Dukman, daughter of King Jinpyeong, takes the throne in 632 as the first queen to rule in Samhan. She raises the nine-storey pagoda of Hwangnyongsa and Cheomseongdae, and dies in 647 while Bidam’s revolt is still being put down.',
		board: '/ch_sunduk.png',
		...fig({
			woman: true,
			height: 1.62,
			hair: 'bare',
			head: { relic: 'silla' },
			inner: '#e3bd4a',
			skirt: { color: '#f0eadc', hem: 0.03, flare: 0.3 },
			robe: { color: CRIMSON, figure: { kind: 'brocade', color: '#e3b23c' }, hem: 0.12, flare: 0.16, collar: 'right', trim: '#d9aa3a', trimW: 0.04, sleeve: 0.3, yoke: SILLA_BLUE },
			belt: { kind: 'gold', color: '#d9aa3a' },
			shoes: { color: CRIMSON, toe: true },
			extras: (m, f) => bow(m, f, '#c21f26', 1.3)
		})
	},
	{
		id: 'silla-noble',
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Silla true-bone noble in purple',
		ko: '신라 진골 자의',
		status: 'recorded',
		date: 'Law of 520 to 649',
		size: 'Figure 1.70 m',
		where: 'Samguk Sagi, Treatise on Dress (色服志); gold cap from Cheonmachong (Gyeongju National Museum, National Treasure 189)',
		note: 'In 520 King Beopheung fixed the colour of court dress by rank. Purple was for the five highest ranks, Taedaegakgan down to Daeachan, which only the true-bone could hold; crimson for the sixth to the ninth, Achan to Geupchan; blue for Daenama and Nama; yellow for the six ranks below. The two upper classes carried an ivory tablet. The cut is the old Samhan one: a long coat closed left over right with a band at collar, cuff and hem, over wide trousers. The pointed openwork cap is the gold one from Cheonmachong, worn over the topknot.',
		look: ['Purple damask: only ranks one to five', 'A black leather belt set with gilt plaques', 'The cap is far smaller than a head: it sits on the topknot'],
		board: '/ref_hanbok_silla.png',
		...fig({
			head: { relic: 'silla-hat' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: PURPLE, damask: true, hem: 0.3, flare: 0.06, collar: 'right', trim: '#2c1640', sleeve: 0.17 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'silla-official-649',
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Silla official in Tang dress',
		ko: '신라 관인 단령 (649년 이후)',
		status: 'excavated',
		date: 'After 649',
		size: 'Figure 1.70 m; the clay figures are 12–21 cm',
		where: 'Clay figures from the Yonggang-dong and Hwangseong-dong tombs, Gyeongju (Gyeongju National Museum); Samguk Sagi, Jindeok 3',
		note: 'Kim Chunchu came back from Chang’an in 648 with leave to adopt Tang court dress, and in the first month of 649 Silla’s officials put it on. The coat is the round-collared danryeong, closed at the right shoulder, with a soft black futou tied over the topknot, a plaque belt and black boots. Crimson is the colour of the sixth to ninth ranks. The clay officials buried in the Yonggang-dong tomb wear exactly this, and hold a tablet in both hands.',
		look: ['The round collar closes at the wearer’s right with a narrow band', 'The futou’s two tails hang behind and move in the wind', 'Same rank colours as before; only the cut is new'],
		board: '/research/silla-yonggang-dong-attendant.jpg',
		...fig({
			head: { relic: 'tang-hat' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: '#b3262e', hem: 0.2, flare: 0.07, collar: 'round', trim: '#b3262e', sleeve: 0.12 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.32 },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'chunchu',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Kim Chunchu',
		ko: '김춘추',
		status: 'fictional',
		date: '604–661; King Muyeol from 654',
		size: 'Figure 1.72 m; cap ornament 23 cm',
		where: 'The chronicle’s board; butterfly cap ornament from Cheonmachong (Gyeongju National Museum, Treasure 618)',
		note: 'The chronicle dresses Chunchu in magenta-crimson silk with a charcoal sash, the brightest robe at a council of blue and white. On his cap stands the gold butterfly from Cheonmachong, wings spread. He is the man who changes what Silla wears: his embassy of 648 brings back the round-collared Tang coat, and as envoy he goes in white with crimson bands.',
		look: ['A gold butterfly, wings pierced and hung with spangles, stands at the front of the cap', 'Wide sleeves lined in white', 'The sash is charcoal, not a rank colour'],
		story: 'Grandson of a deposed king. He goes to Pyongyang in 642 and is held there, to Yamato in 647, to Chang’an in 648. With Kim Yushin he takes the throne in 654 and Baekje in 660.',
		board: '/ch_chunchu.png',
		...fig({
			height: 1.72,
			head: { relic: 'silla-butterfly' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.11 },
			robe: { color: '#b0224f', damask: true, hem: 0.16, flare: 0.1, collar: 'right', trim: '#b0224f', sleeve: 0.24 },
			belt: { kind: 'sash', color: CHARCOAL },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'bidam',
		unique: true,
		nation: 'silla',
		category: 'court',
		mount: 'mannequin',
		en: 'Bidam',
		ko: '비담',
		status: 'fictional',
		date: 'd. 647',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi, Seondeok 16',
		note: 'A white outer robe figured with black galloping horses, navy bands at the lapel and over the shoulders, and a plum under-robe showing at the collar and inside the sleeves. The horses are his sign: his sword carries the heavenly horse in its ring. White is the colour Silla’s people wore, so the head of the nobles’ council dresses as one of them and marks it with a herd.',
		look: ['Each horse is a hand long, at full stretch', 'Plum silk shows inside the cuffs', 'Navy over the shoulders, where the queen wears Silla blue'],
		story: 'Made Sangdaedeung in 645. In the first month of 647 he rises at Myeonghwal fortress, saying a woman cannot rule well. A star falls on Wolseong; Yushin flies a burning kite to send it back up. Bidam is put to death ten days later.',
		board: '/ch_bidam.png',
		...fig({
			height: 1.74,
			hair: 'topknot',
			inner: '#5b2452',
			trousers: { color: '#5b2452', wide: 0.11 },
			robe: { color: '#f1ece0', figure: { kind: 'horses', color: '#15141a' }, hem: 0.14, flare: 0.1, collar: 'right', trim: '#1b2a52', trimW: 0.055, sleeve: 0.26, yoke: '#1b2a52' },
			belt: { kind: 'sash', color: '#1b2a52' },
			shoes: { color: BLACK },
			pose: 'rest',
			carry: [atHip('pommel-rack', 1.12, heavenlyHorseSword)]
		})
	},
	{
		id: 'silla-lady-664',
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Silla lady in Tang dress',
		ko: '신라 귀부인 (664년 이후)',
		status: 'excavated',
		date: 'After 664',
		size: 'Figure 1.60 m; the clay figures are 12–17 cm',
		where: 'Clay figures from the Yonggang-dong and Hwangseong-dong tombs, Gyeongju; Samguk Sagi, Munmu 4',
		note: 'Fifteen years after the men, in 664, King Munmu ordered the women of Silla into Tang dress too. The skirt is tied high above the breast and falls straight to the floor; a short, narrow-sleeved jacket goes under it, and a long shawl is laid over the shoulders with both ends left down the front. The clay women from Yonggang-dong stand like this with their hands folded inside the shawl.',
		look: ['The skirt band sits above the breast, not at the waist', 'The shawl is gauze: you can see the jacket through it', 'Hair in a high knot at the crown'],
		board: '/research/silla-yonggang-dong-woman.jpg',
		...fig({
			woman: true,
			height: 1.6,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#b8473c', top: 1.33, hem: 0.03, flare: 0.25, pleats: 22, band: '#d9c27a' },
			robe: { color: '#e9dcb8', hem: 1.22, collar: 'right', trim: '#e9dcb8', trimW: 0.03, sleeve: 0.055 },
			cape: { kind: 'shawl', color: '#e3c66a', hem: 0.55 },
			shoes: { color: '#b8473c', toe: true }
		})
	},
	{
		id: 'silla-commoner',
		nation: 'silla',
		category: 'daily',
		mount: 'mannequin',
		en: 'Silla commoner in white',
		ko: '신라 평민 백의',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Figure 1.68 m',
		where: 'Book of Sui 81: 服色尚素 (in dress they esteem plain white); Samguk Sagi, Treatise on Dress',
		note: 'A hip-length jacket and wide trousers of undyed hemp, closed left over right with a dark band at the collar and cuffs, tied with a cloth belt, the trousers bound at the ankle for work. The Sui envoys noted that Silla esteemed plain white. The sumptuary rules later written into the Samguk Sagi allow the common people only cloth of coarse count, no silk gauze, no gold or silver, and leather or straw on the feet.',
		look: ['Unbleached hemp: warmer than the bleached white of the court', 'The trousers are tied at the ankle', 'Straw shoes'],
		board: '/research/still-commoners-white.jpg',
		...fig({
			height: 1.68,
			hair: 'topknot',
			inner: HEMP,
			trousers: { color: HEMP, wide: 0.1, tie: '#3a3530' },
			robe: { color: HEMP, hem: 0.8, collar: 'right', trim: '#2a2622', trimW: 0.04, sleeve: 0.065 },
			belt: { kind: 'sash', color: HEMP, tails: 2 },
			shoes: { color: '#b89c60' }
		})
	},
	{
		id: 'gwanchang',
		unique: true,
		nation: 'silla',
		category: 'daily',
		mount: 'mannequin',
		en: 'Gwanchang the hwarang',
		ko: '화랑 관창',
		status: 'fictional',
		date: '645–660',
		size: 'Figure 1.62 m',
		where: 'The chronicle’s board; Samguk Sagi 47, Biography of Gwanchang',
		note: 'The hwarang of the chronicle wear a white coat to the shin with the collar and sash in one colour of their own. Gwanchang’s is crimson. The cut is a young man’s: narrower sleeves than the court, trousers tucked into riding boots, a ring sword at the left hip. He is sixteen, and stands a head shorter than the generals.',
		look: ['Crimson only at the collar, the cuffs and the sash', 'The plain ring sword all Samhan carries'],
		story: 'At Hwangsanbeol in 660 he rides alone into the Baekje line, is taken and sent back by Gyebek for his youth, drinks a handful of well water and rides in again. Gyebek sends his head home tied to his saddle. The Silla army breaks the line that day.',
		board: '/ch_gwanchang.png',
		...fig({
			height: 1.62,
			hair: 'topknot',
			inner: '#c21f26',
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: WHITE, hem: 0.36, flare: 0.07, collar: 'right', trim: '#c21f26', trimW: 0.045, sleeve: 0.1 },
			belt: { kind: 'sash', color: '#c21f26' },
			shoes: { color: BLACK, boot: 0.3 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},
	{
		id: 'yushin',
		unique: true,
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Kim Yushin',
		ko: '김유신',
		status: 'fictional',
		date: '595–673',
		size: 'Figure 1.78 m; sword 1.04 m',
		where: 'The chronicle’s board; Samguk Sagi 41–43, Biography of Kim Yushin',
		note: 'A Silla-blue coat and trousers under a cuirass of blued iron lamellae, shoulder guards, dark wrapped forearms and a plum-violet sash knotted in front with the ends left long. Blue is Silla; the plum sash is the one colour he keeps from Gaya, whose last king was his great-grandfather. At his hip hangs the Four Tigers sword with the twin fish of Gaya in its ring.',
		look: ['Each plate is round at the head and square at the foot, and each row hangs outside the row above', 'The armour skirt is split front and back for the saddle', 'The sash is plum, not blue', 'Twin fish in the sword’s ring: the mark of Geumgwan Gaya'],
		story: 'Born in 595 to the Gaya royal line inside Silla. He makes the hwarang’s oath at fifteen, holds the Baekje frontier for thirty years, puts down Bidam in 647, takes Sabi in 660 and lives to see Pyongyang fall in 668.',
		yaw: 0.34,
		board: '/ch_kim_yushin.png',
		...fig({
			height: 1.78,
			hair: 'loose',
			headband: SILLA_BLUE,
			inner: WHITE,
			trousers: { color: '#1b3f86', wide: 0.105 },
			robe: { color: SILLA_BLUE, hem: 0.44, flare: 0.07, collar: 'right', trim: '#173a7c', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'blue', cord: '#16264a', skirt: 0.62, shoulders: true, arms: true },
			belt: { kind: 'sash', color: '#6a2a6e', tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('saingeom', 1.14)]
		})
	},
	{
		id: 'silla-soldier',
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Silla armoured rider',
		ko: '신라 찰갑 무사',
		status: 'excavated',
		date: '5th century',
		size: 'Figure 1.70 m; helmet bowl 23 cm',
		where: 'Jjoksaem tomb C10, Gyeongju (found 2009): a rider’s lamellar and his horse’s armour in one pit; Sara-ri tomb 130',
		note: 'A coat of small iron plates laced in rows from collar to thigh, a standing collar of longer plates round the neck, shoulder flaps, and a tall helmet of upright strips riveted together with a short red plume in a cup at the top. The Jjoksaem pit of the fifth century held a complete set laid out where it was buried, the horse’s armour underneath and the man’s on top, and so shows how the pieces go together. Silla learned heavy cavalry from Goguryeo, whose army came south in 400.',
		look: ['The helmet is made of some two dozen upright strips; count the rivet lines', 'A collar of lamellae stands round the neck and is open at the throat', 'Red cord and red cloth edging: Silla’s soldiers in the chronicle'],
		board: '/research/silla-sara-ri-armor.jpg',
		...fig({
			head: { relic: 'silla-helm' },
			inner: WHITE,
			trousers: { color: '#7a2a26', wide: 0.1 },
			robe: { color: '#8f2a26', hem: 0.46, flare: 0.07, collar: 'right', trim: '#5e1a18', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#a01c20', skirt: 0.6, collar: true, shoulders: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.2 },
			carry: [atHip('hwandudaedo')]
		})
	},
	{
		id: 'munmu',
		unique: true,
		nation: 'silla',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Munmu',
		ko: '문무왕',
		status: 'fictional',
		date: '626–681; r. 661–681',
		size: 'Figure 1.76 m; crown 32.5 cm',
		where: 'The chronicle’s board, over the Cheonmachong crown; Samguk Sagi 6–7; Samguk Yusa 2, Manpasikjeok',
		note: 'Crimson silk with a gold dragon climbing each sleeve, gold key-fret bands at the collar, and the blue yoke of Silla over the shoulders, the same yoke his aunt Sunduk wears. The robe is the chronicle’s. The crown is the excavated one, and the dragon is his by record: he asked to be burned and buried in the East Sea so that he could guard the coast as a dragon, and the rock of Daewangam off Gampo is still called his tomb. At his hip hangs the sea-dragon sword from the relic hall.',
		look: ['A dragon in gold on each sleeve, head up', 'A sea dragon coiled in the ring of his sword', 'The blue yoke: the queen’s, a generation on'],
		story: 'Bupmin, son of Chunchu and Munhee. He fights at Sabi in 660, takes the throne in 661, takes Pyongyang with Tang in 668 and then drives Tang out by 676. In 664 he orders the women of Silla into Tang dress.',
		board: '/ch_munmu.png',
		...fig({
			height: 1.76,
			beard: 0.03,
			head: { relic: 'silla' },
			inner: '#e3bd4a',
			trousers: { color: '#7a1a1c', wide: 0.11 },
			robe: { color: '#a31a20', figure: { kind: 'dragon', color: '#e0b040' }, hem: 0.1, flare: 0.14, collar: 'right', trim: '#c8962e', trimW: 0.05, fret: '#7a1a1c', sleeve: 0.29, yoke: '#1b3f86' },
			belt: { kind: 'gold', color: '#d9aa3a' },
			shoes: { color: BLACK, toe: true },
			pose: 'rest',
			carry: [atHip('pommel-rack', 1.12, seaDragonSword)]
		})
	},
	{
		id: 'hyukgose',
		unique: true,
		nation: 'silla',
		category: 'founders',
		mount: 'mannequin',
		en: 'Hyukgosé',
		ko: '박혁거세',
		status: 'fictional',
		date: 'Trad. r. 57 BCE–4 CE',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Samguk Sagi 1; Samguk Yusa 1',
		note: 'The legend gives the founder no dress at all: a white horse kneels by the well Najeong, a purple egg lies where it knelt, and the boy who comes out of it shines so that the birds and beasts dance. The chronicle dresses him in the brightest blue in the hall, the colour that becomes Silla’s, with yellow at the cuffs and a white sash tied in front. No cap and no gold: there is no court yet to rank.',
		look: ['Blue before there is a Silla to wear it', 'Yellow cuffs turned back', 'A plain white sash, its ends to the knee'],
		story: 'Hatched from an egg at Najeong and raised by the six village chiefs of Jinhan, who make him king at thirteen in 57 BCE. He rules sixty-one years, rises to heaven, and falls back to earth in five pieces a week later.',
		board: '/ch_hyukgose.png',
		...fig({
			height: 1.76,
			hair: 'topknot',
			hairColor: '#10201a',
			inner: WHITE,
			trousers: { color: '#1f6fc4', wide: 0.11 },
			robe: { color: '#1f78d2', hem: 0.2, flare: 0.1, collar: 'right', trim: '#1f78d2', sleeve: 0.13, cuff: '#e8d048' },
			belt: { kind: 'sash', color: WHITE, tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'alyoung',
		unique: true,
		nation: 'silla',
		category: 'founders',
		mount: 'mannequin',
		en: 'Lady Alyoung',
		ko: '알영부인',
		status: 'fictional',
		date: 'Trad. 53 BCE–4 CE',
		size: 'Figure 1.62 m',
		where: 'The chronicle’s board; Samguk Yusa 1; Samguk Sagi 1',
		note: 'A dragon comes to the well Alyeong and a girl is born from its right side; her lip is a chicken’s beak until she is bathed in the north stream, where it falls away. She is made queen beside Hyukgosé and the people call the pair the Two Sages. The chronicle gives her his blue, a shade toward violet, and a navy sash. Nothing in the record describes her dress.',
		look: ['His blue, turned toward violet', 'Hair wound up and pinned at the side'],
		story: 'Born of the well dragon in the same year the founder is found. She goes round the villages with him teaching farming and silk, and dies in the same year he does.',
		board: '/ch_alyoung.png',
		...fig({
			woman: true,
			height: 1.62,
			hair: 'wound',
			inner: WHITE,
			skirt: { color: '#2a6cb8', hem: 0.03, flare: 0.3, pleats: 20 },
			robe: { color: '#6f7fd0', hem: 0.86, flare: 0.04, collar: 'right', trim: '#2a3f8a', trimW: 0.04, sleeve: 0.16 },
			belt: { kind: 'sash', color: '#1b2a5a', tails: 2 },
			shoes: { color: '#1b2a5a', toe: true }
		})
	},
	{
		id: 'mishil',
		unique: true,
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Mishil',
		ko: '미실',
		status: 'fictional',
		date: '6th century, if she lived',
		size: 'Figure 1.64 m',
		where: 'The chronicle’s board; the Hwarang Segi manuscripts (surfaced 1989; authenticity disputed)',
		note: 'Mishil is in neither the Samguk Sagi nor the Samguk Yusa. She is known only from the Hwarang Segi, a text that surfaced in 1989 as a twentieth-century hand copy and that most historians do not accept as the lost eighth-century book. The chronicle keeps her as a character and marks her as one. Her dress is cream silk with great sleeves, navy at the collar and over the shoulders, a blue sash, a key-fret band in orange and blue at the hem, and her hair left long.',
		look: ['A key-fret woven into the hem band', 'Hair down, with one band across the crown', 'Navy over the shoulders, as Bidam wears it'],
		story: 'In the Hwarang Segi she is consort to three kings and keeper of the royal seal, and the hwarang rise and fall at her word.',
		board: '/ch_mishil.png',
		...fig({
			woman: true,
			height: 1.64,
			hair: 'loose',
			inner: '#2a4a7a',
			skirt: { color: '#efe7d2', hem: 0.03, flare: 0.26 },
			robe: { color: '#efe6cf', hem: 0.16, flare: 0.14, collar: 'right', trim: '#27406e', trimW: 0.05, fret: '#c8742a', sleeve: 0.28, yoke: '#27406e' },
			belt: { kind: 'sash', color: '#3f6fa8' },
			shoes: { color: '#27406e', toe: true }
		})
	},
	{
		id: 'munhee',
		unique: true,
		nation: 'silla',
		category: 'women',
		mount: 'mannequin',
		en: 'Munhee, Queen Munmyeong',
		ko: '문희 (문명왕후)',
		status: 'fictional',
		date: '7th century',
		size: 'Figure 1.60 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Taejong Chunchu-gong; Samguk Sagi 6',
		note: 'A rose dress tied above the breast and a pale blue-green robe with great sleeves worn open over it, gold pins in the hair. The high-tied dress is the Tang cut that Silla’s women take up in her lifetime, by her own son’s order of 664. The story the histories tell of her is about cloth too: her sister Bohee dreams of flooding the capital from the top of Seoak, and Munhee buys the dream from her for a silk skirt.',
		look: ['The robe is worn open, to show the dress', 'The dress is tied above the breast, not at the waist', 'Gold flower pins at the crown'],
		story: 'Kim Yushin’s younger sister. He tears Chunchu’s coat tie at a ball game and sends her to sew it. She marries Chunchu, and their son is Munmu.',
		board: '/ch_munhee.png',
		...fig({
			woman: true,
			height: 1.6,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#d2475a', top: 1.33, hem: 0.03, flare: 0.26, pleats: 18, band: '#b93a4c' },
			robe: { color: '#a9c9d8', hem: 0.2, flare: 0.12, collar: 'open', trim: '#efe6cf', trimW: 0.045, sleeve: 0.27 },
			shoes: { color: '#d2475a', toe: true },
			extras: (m) => pins(m)
		})
	},
	{
		id: 'sadaham',
		unique: true,
		nation: 'silla',
		category: 'armour',
		mount: 'mannequin',
		en: 'Sadaham the hwarang',
		ko: '화랑 사다함',
		status: 'fictional',
		date: 'c. 547–564',
		size: 'Figure 1.66 m',
		where: 'The chronicle’s board; Samguk Sagi 44, Biography of Sadaham',
		note: 'A sky-blue coat, dark splinted guards on the forearms, a cuirass of grey iron lamellae with shoulder rows, a dark blue band tied round the brow and a crimson sash knotted in front, its ends to the knee. The armour is the lamellar coat Silla’s riders wore in his century. He is fifteen or sixteen when he wears it.',
		look: ['A crimson sash over grey iron', 'Blue at the brow and in the coat', 'A head shorter than the generals: he is a boy'],
		story: 'In 562 he begs leave to ride with Isabu against Daegaya, and is first through the gate with five thousand horse. He frees the three hundred captives given him as his reward, takes only poor land by the river, and dies at seventeen of grief for his friend Mugwan.',
		board: '/ch_sadaham_armor.png',
		...fig({
			height: 1.66,
			hair: 'loose',
			headband: '#1b2f6a',
			inner: WHITE,
			trousers: { color: '#2a7fc8', wide: 0.1 },
			robe: { color: '#2f8bd6', hem: 0.4, flare: 0.07, collar: 'right', trim: '#1f5fa0', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#3a4250', skirt: 0.7, shoulders: true, arms: true },
			belt: { kind: 'sash', color: '#b3203f', tails: 2 },
			shoes: { color: BLACK, boot: 0.32 },
			carry: [atHip('hwandudaedo', 1.08)]
		})
	},

	/* -------------------------------------------------- Baekje */
	{
		id: 'baekje-king',
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King of Baekje in audience dress',
		ko: '백제 왕의 조복',
		status: 'recorded',
		date: '6th–7th century',
		size: 'Figure 1.72 m; gold flowers 30.7 cm',
		where: 'Old Book of Tang 199: 其王服大袖紫袍, 青錦袴, 烏羅冠, 金花為飾, 素皮帶, 烏革履; gold cap ornaments of King Muryeong (Gongju National Museum, National Treasure 154)',
		note: 'The Tang history gives the king’s dress piece by piece: a purple robe with great sleeves, trousers of blue brocade, a cap of black gauze dressed with gold flowers, a belt of white leather and shoes of black leather. Every piece is here. The gold flowers are the pair found beside King Muryeong’s head in 1971, thin sheets cut into honeysuckle flames, standing at either side of the black cap.',
		look: ['The sleeves are the widest in the hall: 大袖, great sleeves', 'Blue brocade shows below the robe', 'A plain white leather belt where Silla wears gold'],
		board: '/crown_baekje.jpeg',
		yaw: 0.4,
		...fig({
			height: 1.72,
			head: { relic: 'baekje' },
			inner: WHITE,
			trousers: { color: '#22508f', dots: '#3f74b8', wide: 0.125 },
			robe: { color: PURPLE, damask: true, hem: 0.52, flare: 0.1, collar: 'right', trim: '#2c1640', trimW: 0.05, sleeve: 0.33 },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'euija',
		unique: true,
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Euija',
		ko: '의자왕',
		status: 'fictional',
		date: 'r. 641–660',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Sagi 28',
		note: 'The chronicle’s Euija does not wear the purple of the histories. He wears crimson with a charcoal collar, gold at the hem and sash, and a yellow band round his brow in place of the black gauze cap: Baekje’s gold, and a soldier’s way of tying it. It is the dress of the king who took forty fortresses in his second year.',
		look: ['A yellow band tied at the back of the head, its ends flying', 'Charcoal collar on crimson', 'Roundels woven in the crimson'],
		story: 'Called the Zengzi of the East for his filial piety. In 642 he takes forty Silla fortresses and Daeya. In 660 Sabi falls; he surrenders at Ungjin and is carried to Luoyang with his court, and dies there the same year.',
		board: '/ch_euija_young.png',
		...fig({
			height: 1.74,
			hair: 'topknot',
			headband: '#dcb53a',
			inner: '#dcb53a',
			trousers: { color: CHARCOAL, wide: 0.11 },
			robe: { color: '#a3212a', figure: { kind: 'brocade', color: '#c8862e' }, hem: 0.14, flare: 0.1, collar: 'right', trim: CHARCOAL, trimW: 0.055, sleeve: 0.26 },
			belt: { kind: 'sash', color: '#c9a13a' },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'baekje-official',
		nation: 'baekje',
		category: 'court',
		mount: 'mannequin',
		en: 'Baekje minister with the silver flower',
		ko: '백제 나솔 이상 관인 (은화관식)',
		status: 'excavated',
		date: 'Sabi period, 538–660',
		size: 'Figure 1.70 m; silver flower 20.3 cm',
		where: 'Book of Zhou 49 and Samguk Sagi 24 (Goi 27); silver cap ornament from Neungsan-ri (Buyeo National Museum)',
		note: 'Baekje had sixteen ranks in three colours. The first six, Jwapyeong down to Nasol, wore purple and a flower of silver on the cap. The seventh to the eleventh wore crimson, the twelfth to the sixteenth blue, and below the sixth the belt told the rank: purple, black, red, blue, yellow, then white. A dozen of the silver flowers have been dug from Sabi-period tombs, each a single sheet folded down its spine with buds branching to either side. The Book of Zhou adds the cut: wide sleeves, and wide trousers.',
		look: ['The silver flower stands at the front of a black cap on an iron frame', 'Purple and silver: no gold, which was the king’s', 'Trousers wider than Silla’s'],
		board: '/research/abroad-liang-baekje-envoy.jpg',
		...fig({
			head: { relic: 'baekje-silver' },
			inner: WHITE,
			trousers: { color: '#e6dcc0', wide: 0.125 },
			robe: { color: '#6a3190', damask: true, hem: 0.36, flare: 0.08, collar: 'right', trim: '#34184a', sleeve: 0.2 },
			belt: { kind: 'sash', color: '#34184a' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'baekje-lady',
		nation: 'baekje',
		category: 'women',
		mount: 'mannequin',
		en: 'Baekje unmarried woman',
		ko: '백제 미혼 여인',
		status: 'recorded',
		date: '6th–7th century',
		size: 'Figure 1.58 m',
		where: 'Book of Zhou 49: 婦人衣似袍而袖微大. 在室者編髮盤於首, 後垂一道為飾; 出嫁者乃分為兩道焉',
		note: 'The Book of Zhou has two sentences on Baekje women. Their dress is like the long coat, with the sleeves a little wide. A girl still at home braids her hair, coils it on her head and lets one braid hang down behind as an ornament; once married she parts it in two. The Book of Sui adds that they used no powder or eyebrow paint. So: a long coat in Baekje’s gold over a pleated skirt, and one braid down the back.',
		look: ['Walk round her: one braid hangs from the coil to the waist', 'The coat reaches the knee and its sleeves are wider than a Goguryeo woman’s'],
		board: '/ref_hanbok_baekje_gaya.png',
		...fig({
			woman: true,
			height: 1.58,
			hair: 'coil',
			inner: WHITE,
			skirt: { color: '#7a2a40', hem: 0.03, flare: 0.27, pleats: 26 },
			robe: { color: '#d9ae4e', damask: true, hem: 0.56, flare: 0.09, collar: 'right', trim: '#7a2a22', trimW: 0.04, sleeve: 0.13 },
			belt: { kind: 'sash', color: '#7a2a22' },
			shoes: { color: '#7a2a40', toe: true }
		})
	},
	{
		id: 'gyebek',
		unique: true,
		nation: 'baekje',
		category: 'armour',
		mount: 'mannequin',
		en: 'General Gyebek',
		ko: '계백',
		status: 'fictional',
		date: 'd. 660',
		size: 'Figure 1.80 m',
		where: 'The chronicle’s board; Samguk Sagi 47, Biography of Gyebaek',
		note: 'Bright iron lamellae laced in red over a red coat and trousers, a broad red sash knotted in front, splinted forearm guards, and a round helmet with a deep neck guard and a spray of pheasant tail in its gilt cup. The round bowl is Baekje’s; Silla’s and Gaya’s helmets rise to a point.',
		look: ['Red lacing shows as two stitches on every plate', 'The helmet’s neck guard hangs in three rows to the shoulders', 'Forearm guards of long strips riveted side by side'],
		story: 'Dalsol of Baekje. In 660 he takes five thousand picked men to Hwangsanbeol against fifty thousand, wins four fights, sends the boy Gwanchang back alive once, and dies with his men when the line breaks.',
		yaw: 0.34,
		board: '/ch_gyebek_general.png',
		...fig({
			height: 1.8,
			head: { relic: 'baekje-helm' },
			inner: WHITE,
			trousers: { color: '#8f2a26', wide: 0.11 },
			robe: { color: '#9b2a26', hem: 0.44, flare: 0.07, collar: 'right', trim: '#5e1a18', sleeve: 0.075 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#a01c20', skirt: 0.6, shoulders: true, arms: true },
			belt: { kind: 'sash', color: '#a01c20', tails: 2 },
			shoes: { color: BLACK, boot: 0.34 },
			carry: [atHip('pommel-rack', 1.12, lotusSword)]
		})
	},
	{
		id: 'baekje-lacquer',
		nation: 'baekje',
		category: 'armour',
		mount: 'mannequin',
		en: 'Baekje lacquered armour of 645',
		ko: '백제 옻칠 갑옷 (공산성, 645년)',
		status: 'excavated',
		date: 'Dated 645',
		size: 'Figure 1.70 m; lacquer about 1 mm thick on each plate',
		where: 'Gongsanseong, Gongju: palace reservoir, excavated 2011 (Gongju National University Museum)',
		note: 'In 2011 a suit of lamellar armour came out of the mud of a reservoir inside Gongsanseong, the Ungjin palace fortress. The plates are leather, coated a millimetre thick in black lacquer that kept them whole for thirteen centuries. Red characters painted on them give a date: 行貞觀十九年四月二十一日, the twenty-first day of the fourth month of 645. It lay with a horse’s armour and a long sword under a thick layer of straw. The annals say Baekje sent ‘bright-light’ armour to the Tang court as a gift in 626.',
		look: ['Black, glossy and not metal: lacquer over hide', 'Yellow cord and yellow cloth edging: Baekje’s colour', 'A round helmet with a gilt knob in place of a plume'],
		board: '/research/still-baekje-lacquer.jpg',
		...fig({
			head: { relic: 'baekje-lacquer-helm' },
			inner: WHITE,
			trousers: { color: '#c9a03a', wide: 0.105 },
			robe: { color: '#d0a43c', hem: 0.46, flare: 0.07, collar: 'right', trim: '#8a641a', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'black', cord: '#c9981c', skirt: 0.58, collar: true, shoulders: true },
			belt: { kind: 'sash', color: '#a01c20', tails: 2 },
			shoes: { color: BLACK, boot: 0.32 }
		})
	},
	{
		id: 'gunchogo',
		unique: true,
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Gunchogo',
		ko: '근초고왕',
		status: 'fictional',
		date: 'r. 346–375',
		size: 'Figure 1.78 m; sword 74.9 cm',
		where: 'The chronicle’s board; Samguk Sagi 24; the Seven-Branched Sword (Isonokami Shrine, Nara)',
		note: 'Crimson on crimson: an open outer robe with gold-worked shoulders over a figured under-robe, a purple sash, and the winged gold cap on the topknot. The dress is the chronicle’s. What he holds is real. The Seven-Branched Sword kept at Isonokami carries a gold-inlaid inscription saying it was made of hundred-times-forged iron for the king of Wa by the heir of the king of Baekje; the Nihon Shoki enters its arrival under a year that works out to 372, in this reign. The reading of its date is still argued.',
		look: ['Six branches and the tip: count seven points', 'Gold wings on the cap rise taller than the cap itself', 'Gold worked over both shoulders'],
		story: 'The king who makes Baekje a power. In 371 he takes thirty thousand men to Pyongyang, where the king of Goguryeo dies of an arrow; he holds the west coast and the sea roads to Jin and to Wa.',
		board: '/ch_gunchogo.png',
		...fig({
			height: 1.78,
			beard: 0.045,
			head: { relic: 'geunchogo' },
			inner: '#ead9c0',
			trousers: { color: '#7a1a26', wide: 0.12 },
			robe: { color: '#b02235', figure: { kind: 'brocade', color: '#d04a58' }, hem: 0.1, flare: 0.14, collar: 'right', trim: '#8a1626', trimW: 0.05, sleeve: 0.29, yoke: '#c79a3a' },
			belt: { kind: 'sash', color: '#5a2452', tails: 2 },
			shoes: { color: BLACK, toe: true },
			pose: 'rest',
			carry: [inRightHand('chiljido')]
		})
	},
	{
		id: 'baekje-queen',
		nation: 'baekje',
		category: 'royal',
		mount: 'mannequin',
		en: 'Queen of Baekje, with King Muryeong’s queen’s gold',
		ko: '백제 왕비 (무령왕비 관식)',
		status: 'placed',
		date: 'd. 526, buried 529',
		size: 'Figure 1.60 m; cap ornaments 22.6 cm',
		where: 'Tomb of King Muryeong, Gongju: queen’s cap ornaments (National Treasure 155), silver bracelets (National Treasure 160); Book of Zhou 49',
		note: 'The queen’s things were found where she was laid in 529: a pair of gold cap ornaments by her head, gold earrings, necklaces, gilt-bronze shoes, and a silver bracelet with two dragons round it, signed inside by its maker: made in the gengzi year, 520, by Dari, for the great lady. The ornaments stand here on a black silk cap, as they stood then. Her dress did not survive, so it is placed from the Book of Zhou, a long coat with sleeves a little wide over a skirt, in crimson to stand beside the king’s purple.',
		look: ['Two gold palmettes, each a vase on a lotus, stand at the sides of a black cap', 'Unlike the king’s pair, hers are symmetrical and carry no spangles', 'A coat to the knee over a pleated skirt'],
		board: '/research/baekje-muryeong-queen-bracelets.jpg',
		yaw: 0.4,
		...fig({
			woman: true,
			height: 1.6,
			head: { relic: 'baekje-queen' },
			inner: WHITE,
			skirt: { color: '#ead9b0', hem: 0.03, flare: 0.28, pleats: 26 },
			robe: { color: '#a3212a', damask: true, hem: 0.5, flare: 0.1, collar: 'right', trim: '#c79a3a', trimW: 0.045, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#5a2a82' },
			shoes: { color: '#c79a3a', toe: true }
		})
	},

	/* -------------------------------------------------- Goguryeo */
	{
		id: 'goguryeo-king',
		nation: 'goguryeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King of Goguryeo',
		ko: '고구려 왕',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Figure 1.74 m',
		where: 'Old Book of Tang 199: 衣裳服飾, 唯王五綵, 以白羅為冠, 白皮小帶, 其冠及帶, 咸以金飾; tomb owner of Anak 3 (357)',
		note: 'Only the king wore the five colours, says the Tang history; his cap was white gauze and his narrow belt white leather, and both were dressed with gold. The lord painted in Anak tomb 3 in 357 sits under a canopy in a wide-sleeved red robe and a cap of white gauze over a black one, the nearest picture there is. The robe here is that red, woven with gold; the belt is white leather with a gold buckle. The crown is the gilt flame crown from the relic hall, standing in for the gauze cap.',
		look: ['Great sleeves and a hem to the floor: the long robe was for the court, the short jacket for everyone', 'White leather belt with gold fittings, as written'],
		board: '/research/goguryeo-anak-tomb-owner.jpg',
		...fig({
			height: 1.74,
			hair: 'bare',
			head: { relic: 'goguryeo' },
			inner: WHITE,
			trousers: { color: '#e6dcc0', wide: 0.12 },
			robe: { color: '#9b1a1f', figure: { kind: 'brocade', color: '#d9a43a' }, hem: 0.1, flare: 0.13, collar: 'right', trim: BLACK, trimW: 0.055, sleeve: 0.3 },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'goguryeo-noble',
		nation: 'goguryeo',
		category: 'court',
		mount: 'mannequin',
		en: 'Goguryeo noble in the feathered cap',
		ko: '고구려 귀족 (조우관)',
		status: 'recorded',
		date: '5th–7th century',
		size: 'Figure 1.72 m',
		where: 'Book of Zhou 49: 丈夫衣同袖衫, 大口袴, 白韋帶, 黃革履; murals of Muyongchong and Ssangyeongchong',
		note: 'A man of Goguryeo wore a jacket with tube sleeves, wide-mouthed trousers, a white leather belt and yellow leather shoes. Men of rank wore a cap of gauze, blue for the highest and crimson below, with two bird feathers set in it and gold or silver fittings. The murals add what the histories leave out: the jacket closes to the left as often as to the right, a dark band runs round collar, cuff and hem, and the silk is spotted all over with small dark dots.',
		look: ['Dotted silk: staggered rows of small spots', 'The collar band closes to the left here, the older way', 'Yellow leather shoes and a white belt, exactly as the Book of Zhou lists them'],
		board: '/hat_jougwan_types.png',
		...fig({
			height: 1.72,
			head: { relic: 'goguryeo-hat' },
			inner: WHITE,
			trousers: { color: '#e9dfc2', dots: '#8d1217', wide: 0.13 },
			robe: { color: '#d9b64e', figure: { kind: 'dots', color: '#4a1a14' }, hem: 0.78, collar: 'left', trim: BLACK, trimW: 0.05, sleeve: 0.075 },
			belt: { kind: 'leather', color: '#ece6d6' },
			shoes: { color: '#c79a3e', toe: true }
		})
	},
	{
		id: 'goguryeo-lady',
		nation: 'goguryeo',
		category: 'women',
		mount: 'mannequin',
		en: 'Goguryeo lady of Susan-ri',
		ko: '고구려 귀부인 (수산리 벽화)',
		status: 'recorded',
		date: 'Late 5th century',
		size: 'Figure 1.60 m',
		where: 'Susan-ri tomb mural, Nampo (World Heritage, Complex of Koguryo Tombs)',
		note: 'The lady walking behind her husband on the west wall at Susan-ri is the clearest picture of a Goguryeo woman of rank. Her jacket is long, to the hip, closed across the front and banded at the collar, cuffs and hem; a sash ties it. Under it falls a skirt pleated from waist to floor with each pleat a different colour, the striped saekdong skirt, with a band at the hem. Her cheeks are rouged. The women of Takamatsuzuka in Yamato, two centuries later, wear the same skirt.',
		look: ['One colour to a pleat: red, white and dark by turns', 'A dark band at collar, cuff and hem, lined with a second colour', 'The jacket hangs over the skirt, not tucked in'],
		board: '/research/goguryeo-susan-ri-lady.jpg',
		...fig({
			woman: true,
			height: 1.6,
			hair: 'updo',
			inner: '#c9342c',
			skirt: { color: '#a8231c', stripes: ['#a8231c', '#efe6d0', '#23233a', '#efe6d0'], hem: 0.03, flare: 0.29, pleats: 32, band: '#23233a' },
			robe: { color: '#7c2436', hem: 0.74, flare: 0.05, collar: 'right', trim: BLACK, trimW: 0.05, sleeve: 0.085 },
			belt: { kind: 'sash', color: '#efe6d0' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'goguryeo-dancer',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Goguryeo dancer of Muyongchong',
		ko: '고구려 무용수 (무용총)',
		status: 'recorded',
		date: '5th century',
		size: 'Figure 1.66 m',
		where: 'Muyongchong (Tomb of the Dancers), Ji’an: east wall',
		note: 'Five dancers stand in a line on the east wall of the Tomb of the Dancers, arms thrown back the same way. Their sleeves are cut a forearm longer than the arm, so the cuffs hang empty past the hands and trail the movement. Men wear a dotted coat to the knee over dotted trousers; women the same coat over a pleated skirt. The histories say Goguryeo’s people loved song and dance and gathered for it at night in every village.',
		look: ['The sleeves end well past the hands', 'Two dotted silks, coat and trousers, in different grounds', 'A red band at collar, cuff and hem'],
		board: '/research/still-muyongchong-hunt.jpg',
		...fig({
			height: 1.66,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#cf7a2e', dots: '#3a1a12', wide: 0.12 },
			robe: { color: '#ece2c6', figure: { kind: 'dots', color: '#1c1a1e' }, hem: 0.46, flare: 0.06, collar: 'left', trim: GOGURYEO_RED, trimW: 0.045, sleeve: 0.06, sleeveLen: 1.3 },
			belt: { kind: 'sash', color: GOGURYEO_RED },
			shoes: { color: '#c79a3e' }
		})
	},
	{
		id: 'goguryeo-hunter',
		nation: 'goguryeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Goguryeo mounted hunter',
		ko: '고구려 수렵 무사 (무용총 수렵도)',
		status: 'recorded',
		date: '5th century',
		size: 'Figure 1.70 m; plumes 30 cm',
		where: 'Muyongchong, Ji’an: west wall hunting scene',
		note: 'The riders of the hunting scene turn in the saddle to shoot behind them. They wear a short jacket belted at the hip and trousers narrower than the court’s, tucked into boots, and on the head a small cap with a spray of long tail feathers. The feathered cap is the mark of Goguryeo abroad: envoys in the Afrasiab mural at Samarkand and in Tang tomb paintings are picked out by it.',
		look: ['Two long plumes sweep back from a small cap that covers only the topknot', 'Narrow sleeves and narrow trousers: riding dress', 'The jacket closes to the left'],
		board: '/research/goguryeo-muyongchong-hunting.jpg',
		...fig({
			head: { relic: 'jougwan-plume' },
			inner: WHITE,
			trousers: { color: '#5f7046', dots: '#27301c', wide: 0.092 },
			robe: { color: '#c9a53c', figure: { kind: 'dots', color: '#4a1a14' }, hem: 0.8, collar: 'left', trim: BLACK, trimW: 0.045, sleeve: 0.055 },
			belt: { kind: 'leather', color: '#2a1a12' },
			shoes: { color: '#2a1a12', boot: 0.34 }
		})
	},
	{
		id: 'goguryeo-cavalry',
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Goguryeo armoured horseman',
		ko: '고구려 개마무사',
		status: 'recorded',
		date: '4th–6th century',
		size: 'Figure 1.76 m; lamellae 3–29 cm long',
		where: 'Murals of Anak 3 (357), Deokheung-ri (408), Yaksu-ri and Ssangyeongchong; iron lamellae from Goguryeo forts on the Imjin and Han',
		note: 'The gaemamusa is armoured from crown to ankle and rides an armoured horse. The murals show the same kit for two centuries: a helmet of upright plates with a neck guard and a plume, a wide collar of lamellae standing round the neck, a lamellar coat with separate skirts at waist and hip, and lamellar trousers to the ankle. He carries a lance more than three metres long, couched in both hands. Excavated lamellae run from three centimetres for the joints to twenty-nine for the collar.',
		look: ['Armoured trousers: rows of plates down each leg to the ankle', 'The collar stands as high as the jaw', 'Gilt horns at the temples and a red horsehair plume'],
		board: '/ref_gaemamusa.png',
		yaw: 0.34,
		...fig({
			height: 1.76,
			head: { relic: 'goguryeo-helm' },
			inner: WHITE,
			trousers: { color: '#3a2a2a', wide: 0.1 },
			robe: { color: '#7a1a1c', hem: 0.5, flare: 0.06, collar: 'right', trim: '#4a1012', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'steel', cord: GOGURYEO_RED, skirt: 0.56, collar: true, shoulders: true, legs: true, arms: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: BLACK, boot: 0.2 }
		})
	},
	{
		id: 'gesomun',
		unique: true,
		nation: 'goguryeo',
		category: 'armour',
		mount: 'mannequin',
		en: 'Yeon Gesomun',
		ko: '연개소문',
		status: 'fictional',
		date: 'd. 666',
		size: 'Figure 1.86 m; swords 86 and 92 cm',
		where: 'The chronicle’s board; Old Book of Tang 199: 身佩五刀, 左右莫敢仰視',
		note: 'Black lamellae edged and laced in red over a charcoal coat and trousers, a red leather belt, and a red cape to the calf. The histories say he wore five blades on his body and that no one near him dared look up. In the chronicle they ride fanned across his back, hilts above the shoulders: the four Crow Blades of the marches and the Grand Commander’s own in the middle, the longest. They are the five in the relic hall’s rack, and there is no sixth.',
		look: ['Walk round him: five hilts, each ring holding the three-legged crow', 'The middle sword is longer and carries a beast mask under its ring', 'The cape is the only cloth in the hall that reaches the calf at the back and leaves the front open'],
		story: 'In 642 he kills King Yeongnyu and the ministers at a banquet, sets Bojang on the throne and rules as Dae Mangniji. He holds off Taizong’s invasion in 645 and every Tang army after it until his death.',
		yaw: 0.5,
		board: '/ch_yeon_gesomun.png',
		...fig({
			height: 1.86,
			hair: 'topknot',
			trousers: { color: CHARCOAL, wide: 0.11 },
			robe: { color: CHARCOAL, hem: 0.42, flare: 0.07, collar: 'right', trim: GOGURYEO_RED, trimW: 0.04, sleeve: 0.075 },
			armor: { kind: 'lamellar', look: 'black', cord: '#a01c20', skirt: 0.5, shoulders: true, arms: true },
			belt: { kind: 'leather', color: '#8d1217' },
			cape: { kind: 'cape', color: '#9b161b', hem: 0.3 },
			shoes: { color: BLACK, boot: 0.36 },
			carry: fanOnBack()
		})
	},
	{
		id: 'gwanggeto',
		unique: true,
		nation: 'goguryeo',
		category: 'royal',
		mount: 'mannequin',
		en: 'King Gwanggeto',
		ko: '광개토왕',
		status: 'fictional',
		date: '374–412; r. 391–412',
		size: 'Figure 1.84 m',
		where: 'The chronicle’s board; the Gwanggaeto stele at Ji’an (414)',
		note: 'A king who is dressed as his own heavy cavalry: black-lacquered lamellae laced in red from the collar to the ankle, the horned helmet with its red plume, gilt guards on the forearms, and a red cape. The armour is the gaemamusa’s, which the murals of his century show in full. That he wore it is the chronicle’s choice. The stele his son raised in 414 is the record of what he did in it: sixty-four fortresses and fourteen hundred villages taken, by its own count.',
		look: ['Armoured to the ankle, like the horseman beside him', 'The cape is the only red cloth: everything else is iron', 'The same helmet stands in the relic hall'],
		story: 'He comes to the throne at eighteen by the stele’s count. In 396 he takes fifty-eight Baekje fortresses and the king’s oath; in 400 he sends fifty thousand foot and horse south to clear Silla of Wa and Gaya. He dies at thirty-nine. His era name is Yeongnak, eternal joy.',
		yaw: 0.34,
		board: '/ch_gwanggaeto.png',
		...fig({
			height: 1.84,
			beard: 0.05,
			head: { relic: 'goguryeo-helm' },
			inner: WHITE,
			trousers: { color: '#3a1a1c', wide: 0.1 },
			robe: { color: '#7a1a1c', hem: 0.5, flare: 0.06, collar: 'right', trim: '#4a1012', sleeve: 0.06 },
			armor: { kind: 'lamellar', look: 'black', cord: '#a01c20', skirt: 0.56, collar: true, shoulders: true, legs: true, arms: true },
			belt: { kind: 'leather', color: '#6a2a1a' },
			cape: { kind: 'cape', color: '#9b161b', hem: 0.34 },
			shoes: { color: BLACK, boot: 0.2 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},

	/* -------------------------------------------------- Gaya, Buyeo, Old Joseon */
	{
		id: 'suro',
		unique: true,
		nation: 'gaya',
		category: 'founders',
		mount: 'mannequin',
		en: 'King Suro',
		ko: '수로왕',
		status: 'fictional',
		date: 'Trad. r. 42–199',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Garakgukgi in the Samguk Yusa',
		note: 'Lilac-purple silk with great sleeves, a grey collar, gold-ochre bands and a gold-ochre sash, and a small gold crown tied on over a black headband. Purple is Gaya’s colour throughout the chronicle, and the Garakgukgi itself says the six eggs came down from heaven wrapped in red cloth inside a golden box on a purple cord.',
		look: ['A small upright crown tied on with a black band', 'Gold-ochre at the hem and sash against lilac', 'Hair worn long behind'],
		story: 'First of six kings hatched from golden eggs on Gujibong in the year 42. He founds Geumgwan Gaya at Gimhae and marries Heo Hwangok, who comes by sea from Ayuta. Kim Yushin is his descendant in the twelfth generation.',
		board: '/ch_suro.png',
		...fig({
			height: 1.76,
			hair: 'loose',
			headband: BLACK,
			head: { relic: 'gaya', lift: 0.02 },
			inner: '#f1ece0',
			trousers: { color: '#e9dfc2', wide: 0.11 },
			robe: { color: '#a67cc6', damask: true, hem: 0.1, flare: 0.14, collar: 'right', trim: '#5a5f6a', trimW: 0.055, sleeve: 0.3 },
			belt: { kind: 'sash', color: '#c9a13a', tails: 2 },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'gaya-plate',
		nation: 'gaya',
		category: 'armour',
		mount: 'mannequin',
		en: 'Gaya plate armour',
		ko: '가야 판갑옷과 투구',
		status: 'excavated',
		date: '4th–5th century',
		size: 'Figure 1.68 m; cuirass 64.8 cm; helmet 43.5 cm',
		where: 'Toerae-ri and Yangdong-ri tomb 78, Gimhae; Jisan-dong tomb 32, Goryeong',
		note: 'Gaya had the iron, and Gaya’s tombs are where the peninsula’s plate armour is found. The cuirass is a rigid shell of long iron strips riveted edge to edge, with a tall plate standing behind the neck; the one from Toerae-ri is 64.8 cm high and carries spiral ornaments on its breast. The helmet is a tall cone of upright strips, 43.5 cm in the Yangdong-ri example, with cheek pieces; the pheasant feathers at its crown follow the chronicle’s board. In the fifth century Gaya turns to lamellar like its neighbours, and Jisan-dong tomb 32 holds a riveted cuirass of horizontal plates with a beaked helmet beside a gilt-bronze crown.',
		look: ['The shell does not bend: it stands off the waist and flares to sit on the hips', 'Rows of rivet heads down every seam', 'A plate rises behind the neck as high as the ears'],
		board: '/research/gaya-iron-armor-helmet.jpg',
		...fig({
			height: 1.68,
			head: { relic: 'muryuk-helm' },
			inner: WHITE,
			trousers: { color: '#4a2a82', wide: 0.105 },
			robe: { color: '#572da2', hem: 0.5, flare: 0.07, collar: 'right', trim: '#2f1860', sleeve: 0.065 },
			armor: { kind: 'plate', cord: '#572da2', skirt: 0.93 },
			belt: { kind: 'sash', color: '#1f4c9e', y: 0.9, tails: 2 },
			shoes: { color: BLACK, boot: 0.32 }
		})
	},
	{
		id: 'heo',
		unique: true,
		nation: 'gaya',
		category: 'founders',
		mount: 'mannequin',
		en: 'Heo Hwangok',
		ko: '허황옥',
		status: 'fictional',
		date: 'Trad. arrived 48 CE',
		size: 'Figure 1.60 m',
		where: 'The chronicle’s board; Garakgukgi in the Samguk Yusa 2',
		note: 'A purple jacket and skirt, the sleeves worked with gold flowers, cream under-sleeves and a cream sash, and the hair bound in a blue cloth. Purple is Gaya’s. The Garakgukgi says she came from Ayuta across the sea at sixteen in a ship with a red sail and a red flag, bringing brocade, gold, jade and a household of twenty; and that when she landed she took off her silk trousers and offered them to the spirit of the mountain. Where Ayuta was is not known. The dress is the chronicle’s.',
		look: ['Gold flowers on the sleeves only', 'A blue cloth binds the hair', 'Purple jacket over a purple skirt, in two depths'],
		story: 'She tells Suro that the Lord on High came to her parents in a dream and told them to send her to him. She is queen for a hundred and forty years by the legend’s count; by later family tradition two of her sons take her name, Heo.',
		board: '/ch_heo.png',
		...fig({
			woman: true,
			height: 1.6,
			hair: 'wound',
			hairColor: '#1a1e3a',
			inner: '#f0e6cc',
			skirt: { color: '#5a2aa0', hem: 0.03, flare: 0.3, pleats: 22 },
			robe: { color: '#6a2a9a', figure: { kind: 'brocade', color: '#c79a3a' }, hem: 0.92, collar: 'right', trim: '#f0e6cc', trimW: 0.04, sleeve: 0.15, cuff: '#f0e6cc' },
			belt: { kind: 'sash', color: '#ead9a8', tails: 2 },
			shoes: { color: '#5a2aa0', toe: true }
		})
	},
	{
		id: 'muryuk',
		unique: true,
		nation: 'gaya',
		category: 'armour',
		mount: 'mannequin',
		en: 'Kim Muryuk',
		ko: '김무력',
		status: 'fictional',
		date: 'fl. 550–568',
		size: 'Figure 1.78 m; helmet 43.5 cm',
		where: 'The chronicle’s board; Samguk Sagi 4 and 41; the Danyang Jeokseong stele (c. 550) and Jinheung’s tour steles, which name him',
		note: 'Blued lamellae laced in purple over a purple coat, a purple cloak, splinted guards on the forearms and shins, and the tall Gaya cone helmet with its feathers. He is a prince of Geumgwan Gaya who rides for Silla after his father’s surrender in 532, so the iron is Gaya’s and so is the purple. The helmet is the excavated kind and stands in the relic hall. The rest is the chronicle’s. His name is cut on Silla’s own stones, which makes him one of the best attested men in the hall.',
		look: ['A cone of upright strips: Gaya’s helmet, not Silla’s', 'Purple cord through every plate', 'Guards on the shins as well as the arms'],
		story: 'Youngest son of Guhae, the last king of Geumgwan Gaya. In 553 he is made governor of the new province on the Han; in 554 his men kill King Seong of Baekje at Gwansan fortress. Kim Yushin is his grandson.',
		yaw: 0.34,
		board: '/ch_kim_muryuk_armor.png',
		...fig({
			height: 1.78,
			head: { relic: 'muryuk-helm' },
			inner: WHITE,
			trousers: { color: '#2a1f5a', wide: 0.105 },
			robe: { color: '#3a2a7a', hem: 0.44, flare: 0.07, collar: 'right', trim: '#241a52', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'blue', cord: '#5a2aa0', skirt: 0.58, collar: true, shoulders: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			cape: { kind: 'cape', color: '#5a2ab0', hem: 0.4 },
			shoes: { color: BLACK, boot: 0.2 },
			carry: [atHip('hwandudaedo', 1.1)]
		})
	},
	{
		id: 'buyeo-white',
		nation: 'buyeo',
		category: 'daily',
		mount: 'mannequin',
		en: 'Man of Buyeo in white',
		ko: '부여 사람의 흰 옷',
		status: 'recorded',
		date: '3rd century',
		size: 'Figure 1.74 m',
		where: 'Records of the Three Kingdoms 30, Account of the Eastern Barbarians: 在國衣尚白, 白布大袂袍袴, 履革鞜',
		note: 'At home the people of Buyeo esteemed white: a robe of white cloth with great sleeves, trousers, and leather shoes. Abroad they dressed in figured silk, brocade and wool, and their great men put on furs of fox, monkey and white and black sable, with gold and silver on their caps. This is the earliest notice of white dress anywhere in the Korean record, written in the third century, and the fur over the shoulders is the dress of a man of rank on the road.',
		look: ['White cloth with wide sleeves, as written', 'A sable collar: what a great man wore when he left the country', 'Leather shoes, not straw'],
		board: '/research/still-buyeo-white.jpg',
		...fig({
			height: 1.74,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.115 },
			robe: { color: '#f1ede2', hem: 0.3, flare: 0.08, collar: 'right', trim: '#f1ede2', sleeve: 0.22 },
			belt: { kind: 'leather', color: '#5a3a22' },
			cape: { kind: 'fur', color: '#2a211c', hem: 1.3 },
			shoes: { color: '#5a3a22' }
		})
	},
	{
		id: 'joseon-man',
		nation: 'joseon',
		category: 'daily',
		mount: 'mannequin',
		en: 'Man of Old Joseon',
		ko: '고조선 사람',
		status: 'placed',
		date: '4th–2nd century BCE',
		size: 'Figure 1.66 m',
		where: 'Records of the Grand Historian 115: 魋結蠻夷服 (hair in a mallet-knot, dressed as the easterners dress)',
		note: 'When Wiman crossed the Pae River with a thousand followers around 195 BCE, the Han historian noted just two things about how he made himself one of the people he was joining: he tied his hair in a topknot and wore their dress. Nothing more is written and no cloth survives, so the rest is placed from what comes later in the same country: a hemp jacket closed to the left, narrow trousers, a leather belt. The topknot is the one certain thing, and it lasts two thousand years.',
		look: ['The topknot: the one detail the record gives', 'Undyed hemp and no trim at all'],
		board: '/ref_hanbok_gojoseon.png',
		...fig({
			height: 1.66,
			hair: 'topknot',
			inner: '#cfc3a6',
			trousers: { color: '#c9bd9e', wide: 0.09, tie: '#5a4a32' },
			robe: { color: '#cdbf9f', hem: 0.74, collar: 'left', trim: '#b5a580', trimW: 0.04, sleeve: 0.065 },
			belt: { kind: 'leather', color: '#4a3220' },
			shoes: { color: '#6a4a2a' }
		})
	},

	/* -------------------------------------------------- Tang */
	{
		id: 'taizong',
		unique: true,
		nation: 'tang',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Taizong in everyday dress',
		ko: '당 태종 이세민 (상복)',
		status: 'fictional',
		date: 'r. 626–649',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Yan Liben’s Emperor Taizong Receiving the Tibetan Envoy (Palace Museum, Beijing)',
		note: 'A yellow cloak thrown over a round-collared robe of black brocade, a belt of plaques and a black futou with a tall crown. Yellow is the emperor’s: Tang emperors wore an ochre-yellow robe for ordinary audiences, and under Taizong’s son the colour was closed to everyone else. In Yan Liben’s painting of 641 he sits in just such a plain robe and soft cap, with no crown at all. His dress of state stands beside him.',
		look: ['The round collar of the black robe shows inside the cloak', 'Dim roundels woven black on black', 'A futou stiffened to stand tall'],
		story: 'Li Shimin, second emperor of Tang. In 645 he leads the army into Liaodong himself, takes ten fortresses and is stopped for three months before Ansi. He turns back in the autumn and tells his heir not to try again.',
		board: '/ch_taizong.png',
		...fig({
			height: 1.78,
			beard: 0.055,
			head: { relic: 'tang-hat' },
			inner: WHITE,
			trousers: { color: BLACK, wide: 0.1 },
			robe: { color: '#1c1a20', figure: { kind: 'brocade', color: '#3d3848' }, hem: 0.1, flare: 0.1, collar: 'round', trim: '#1c1a20', sleeve: 0.2 },
			belt: { kind: 'plaque', color: BLACK },
			cape: { kind: 'cape', color: '#e2b01e', hem: 0.14 },
			shoes: { color: BLACK, boot: 0.3 }
		})
	},
	{
		id: 'tang-official',
		nation: 'tang',
		category: 'court',
		mount: 'mannequin',
		en: 'Tang minister in purple',
		ko: '당 삼품 이상 관인 (자색 단령)',
		status: 'recorded',
		date: '7th century',
		size: 'Figure 1.72 m',
		where: 'Murals of the tombs of Li Xian and Li Zhongrun, Qianling (706); Tang Huiyao 31',
		note: 'The Tang official’s working dress is the pattern the whole region copies: a round-collared robe to the ankle, a soft black futou, a leather belt set with plaques, black boots, and a tablet held before the breast. The colour gives the rank. In the order usually cited from 630, purple is the third rank and above, crimson the fourth and fifth, green the sixth and seventh, blue the eighth and ninth; the belt plaques are jade and gold for purple and step down from there.',
		look: ['Purple: third rank and above', 'A belt of square plaques all the way round', 'The tablet tucked in the belt when the hands are free'],
		board: '/research/abroad-tang-civil-official.jpg',
		...fig({
			height: 1.72,
			head: { relic: 'tang-hat' },
			inner: WHITE,
			trousers: { color: WHITE, wide: 0.1 },
			robe: { color: '#5e2b86', damask: true, hem: 0.14, flare: 0.09, collar: 'round', trim: '#5e2b86', sleeve: 0.15 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'tang-lady',
		nation: 'tang',
		category: 'women',
		mount: 'mannequin',
		en: 'Tang court lady',
		ko: '당 궁정 여인',
		status: 'recorded',
		date: '7th century',
		size: 'Figure 1.62 m',
		where: 'Murals of the tomb of Princess Yongtai, Qianling (706)',
		note: 'The court ladies painted in Princess Yongtai’s tomb wear three pieces. A short jacket with narrow sleeves. A long skirt tied above the breast with a ribbon, so the body is one line from the bust to the floor; in the seventh century it is often striped in two colours. And a long gauze shawl, laid over the shoulders and held or left to trail. The hair is drawn up into high loops. This is the dress Silla’s women were ordered into in 664.',
		look: ['The skirt is striped in narrow panels: the two-colour skirt of early Tang', 'Hair in two tall loops, pinned with a gold comb', 'The shawl reaches the knee'],
		board: '/research/abroad-yongtai-court-ladies.jpg',
		...fig({
			woman: true,
			height: 1.62,
			hair: 'chignon',
			inner: WHITE,
			skirt: { color: '#a8231c', stripes: ['#a8231c', '#ecdfc4'], top: 1.33, hem: 0.03, flare: 0.24, pleats: 26, band: '#2f6a4a' },
			robe: { color: '#e6d6a8', hem: 1.22, collar: 'right', trim: '#e6d6a8', trimW: 0.03, sleeve: 0.055 },
			cape: { kind: 'shawl', color: '#7fae8e', hem: 0.5 },
			shoes: { color: '#a8231c', toe: true }
		})
	},
	{
		id: 'tang-mingguang',
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Tang ‘bright-light’ armour',
		ko: '당 명광개',
		status: 'recorded',
		date: '7th century',
		size: 'Figure 1.76 m',
		where: 'Tang Liu Dian 16 (thirteen kinds of armour, mingguang first); tomb guardian figures of the 7th century',
		note: 'The Tang Liu Dian lists thirteen kinds of armour and names the mingguang first. It is built on a lamellar coat, with a polished round plate on each breast that flashes in the sun and gives the armour its name, held by straps that cross over the shoulders; shoulder guards in overlapping rows, a broad cloth belly-band, and a lamellar skirt to the knee. Exactly how the breast plates were made and fixed is still argued, since what survives is mostly tomb sculpture. The helmet is a round bowl with a neck guard and side flaps.',
		look: ['Two polished discs on the breast, rimmed in gold', 'Straps cross from the shoulders to hold them', 'A gilt boss on each shoulder'],
		yaw: 0.34,
		...fig({
			height: 1.76,
			head: { relic: 'tang-helm' },
			inner: WHITE,
			trousers: { color: '#7a2a1a', wide: 0.105 },
			robe: { color: '#96391a', hem: 0.44, flare: 0.07, collar: 'round', trim: '#96391a', sleeve: 0.07 },
			armor: { kind: 'mingguang', look: 'steel', cord: '#96391a', skirt: 0.52, arms: true, greaves: true },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.36 }
		})
	},
	{
		id: 'xue-rengui',
		unique: true,
		nation: 'tang',
		category: 'armour',
		mount: 'mannequin',
		en: 'Xue Rengui',
		ko: '설인귀',
		status: 'fictional',
		date: '614–683',
		size: 'Figure 1.82 m; halberd 2.34 m',
		where: 'The chronicle’s board; Old Book of Tang 83, Biography of Xue Rengui',
		note: 'The Tang history tells it this way. In 645, at the fight below Ansi, a common soldier who wanted to be noticed put on white clothes where everyone else wore dark, took a halberd, hung a bow case at his waist and rode shouting into the Goguryeo line ahead of the army. Taizong saw the white figure from the hill, sent to ask his name and made him a general. The chronicle keeps him in white for the rest of his life: armour lacquered white and edged in grey-blue over a white coat, a red sash, his hair in a topknot with no helmet, and the crescent-bladed halberd taller than he is.',
		look: ['White plates over a white coat: the only colour is the sash', 'The halberd stands half a metre over his head'],
		story: 'A farmer from Longmen who enlists for the Liaodong war. After Ansi he rises to command; in 668 he takes Pyongyang with Li Ji and stays as Protector-General of the East, and in 675 Silla beats him at Cheonseong.',
		yaw: 0.34,
		board: '/ch_xue_rengui.png',
		...fig({
			height: 1.82,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#ece7da', wide: 0.105 },
			robe: { color: '#f1ede2', hem: 0.36, flare: 0.08, collar: 'round', trim: '#f1ede2', sleeve: 0.075 },
			armor: { kind: 'mingguang', look: 'white', cord: '#7d8ea3', skirt: 0.54, arms: true, greaves: true },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: BLACK, boot: 0.36 },
			carry: [stoodBeside('fangtian-ji')]
		})
	},
	{
		id: 'taizong-mian',
		unique: true,
		nation: 'tang',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Taizong in the dragon robe and crown of twelve strings',
		ko: '당 태종의 곤면 (십이류 면류관·십이장복)',
		status: 'recorded',
		date: 'r. 626–649; statute of 624',
		size: 'Figure 1.78 m; crown board 42 × 20 cm',
		where: 'Old Book of Tang 45, Treatise on Carriages and Dress (輿服志): 袞冕; the Thirteen Emperors scroll attributed to Yan Liben (Museum of Fine Arts, Boston)',
		note: 'This is Li Shimin’s imperial dress, the gunmian, piece by piece from the Tang statute. The crown is a board on a cap with twelve strings of white beads before and behind, a jade pin through it and a plug hung by each ear. The upper robe is black and the skirt pale crimson, and between them they carry the Twelve Ornaments: eight on the robe (sun, moon, stars, dragon, mountain, pheasant, fire, the pair of temple cups) and four on the skirt (pondweed, rice grains, the axe, the 黻 fret). Under it is an inner robe of white gauze. Over the skirt hangs a knee cover, and round the waist a leather belt and a great sash of white silk, with jade pendants at the hips and a broad ribbon behind. The shoes are red with a thick sole. He wore it to sacrifice to Heaven and the ancestors, to send a general out and receive him back, at his accession, and to take the court’s greeting on New Year’s Day. The scroll in Boston, attributed to his court painter, shows earlier emperors in the same dress. The statute also gives him a jade-fitted sword, which is not yet in the relic hall, so he stands without it.',
		look: ['Sun on the left shoulder, moon on the right, stars behind the neck', 'Twelve strings of twelve beads hang before the eyes, and twelve behind', 'Four ornaments on the skirt: find the axe', 'Red shoes on a white sole a hand thick'],
		story: 'Li Shimin puts this on in the autumn of 626, when his father gives up the throne to him. In 645 he leaves it in Luoyang and goes to Liaodong in armour.',
		board: '/ch_taizong.png',
		yaw: 0.3,
		...fig({
			height: 1.78,
			beard: 0.055,
			head: { relic: 'mian' },
			inner: WHITE,
			skirt: { color: '#b8492e', figure: 'four', hem: 0.035, flare: 0.2, pleats: 12 },
			robe: { color: '#15131a', figure: { kind: 'twelve' }, hem: 0.52, flare: 0.1, collar: 'right', trim: '#15131a', trimW: 0.05, sleeve: 0.34 },
			belt: { kind: 'sash', color: '#ece7da', tails: 2 },
			apron: { color: '#a8231c', trim: '#c79a3a', hem: 0.44 },
			shoes: { color: '#a8231c', toe: true, sole: '#ece7da' },
			extras: (m, f) => pendants(m, f)
		})
	},
	{
		id: 'gaozong',
		unique: true,
		nation: 'tang',
		category: 'royal',
		mount: 'mannequin',
		en: 'Emperor Gaozong in the ochre robe',
		ko: '당 고종 이치 (자황포)',
		status: 'recorded',
		date: '628–683; r. 649–683',
		size: 'Figure 1.74 m',
		where: 'Old Book of Tang 45; Tang Huiyao 31 (the order of 668 closing yellow to all others); the chronicle’s board',
		note: 'Li Zhi in the dress a Tang emperor wore on most days: a round-collared robe of ochre yellow, shading to red, with a soft black cap, a belt hung with nine rings and black boots of six pieces. Sui’s emperors began it and Tang kept it. In 668, the year Pyongyang fell, an order under this emperor forbade officials and commoners to wear yellow at all, and from then the colour was the throne’s alone. The chronicle’s board puts him in exactly this coral-ochre over black.',
		look: ['Ochre shading to red: the colour called zhehuang', 'Black shows at the collar and inside the sleeves', 'The same soft cap his ministers wear'],
		story: 'Ninth son of Taizong. In his reign Tang takes Baekje in 660 with Silla and Goguryeo in 668, and loses both to Silla by 676. From 660 his eyes fail and Empress Wu reads the memorials for him.',
		board: '/ch_gaozong.png',
		...fig({
			height: 1.74,
			beard: 0.05,
			head: { relic: 'tang-hat' },
			inner: BLACK,
			trousers: { color: BLACK, wide: 0.1 },
			robe: { color: '#dd6a3a', damask: true, hem: 0.1, flare: 0.12, collar: 'round', trim: '#dd6a3a', sleeve: 0.26 },
			belt: { kind: 'plaque', color: BLACK },
			shoes: { color: BLACK, boot: 0.3 }
		})
	},
	{
		id: 'wu-zetian',
		unique: true,
		nation: 'tang',
		category: 'women',
		mount: 'mannequin',
		en: 'Wu Zetian as consort',
		ko: '무측천 (소의 시절의 전채예의)',
		status: 'recorded',
		date: '624–705; consort c. 652–655',
		size: 'Figure 1.64 m',
		where: 'Old Book of Tang 45: 鈿釵禮衣 (the dress of flower plaques and pins); the chronicle’s board',
		note: 'Before she is empress, Wu is zhaoyi, Lady of Bright Deportment, first of the nine consorts of the second rank. The statute gives a palace lady of rank a dress for ordinary audience called the dress of plaques and pins: of any colour, cut like the great pheasant robe but with no pheasants, no pendants and no ribbon, and on the head gold flower plaques by rank, nine for the first, eight for the second. So eight plaques stand in her high-dressed hair, with the pair of side wings and long pins. The colours are the chronicle’s: a red dress tied above the breast and a wide-sleeved robe of blue-green lined in yellow, worn open. How the robe was cut in the 650s is not drawn anywhere; it follows the wide-sleeved robes of the early Tang tomb murals.',
		look: ['Count the gold flowers in her hair: eight, the second rank', 'No pheasants on the robe: those are the empress’s', 'Red dress, blue-green robe, yellow lining'],
		story: 'She enters Taizong’s palace at thirteen in 637 as a lady of the fifth rank. After his death Gaozong brings her back from the convent, and in 655 he sets aside Empress Wang for her. In 690 she takes the throne herself as emperor of Zhou, the only woman ever to hold it.',
		board: '/ch_wu_zetian.png',
		...fig({
			woman: true,
			height: 1.64,
			hair: 'high',
			head: { relic: 'flower-hairpins' },
			inner: WHITE,
			skirt: { color: '#d3261e', top: 1.33, hem: 0.03, flare: 0.3, pleats: 16, band: '#c79a3a' },
			robe: { color: '#8fc0b4', hem: 0.16, flare: 0.14, collar: 'open', trim: '#e3cf6a', trimW: 0.05, sleeve: 0.3 },
			shoes: { color: '#d3261e', toe: true }
		})
	},

	/* -------------------------------------------------- Yamato */
	{
		id: 'tenji',
		unique: true,
		nation: 'yamato',
		category: 'royal',
		mount: 'mannequin',
		en: 'Prince Naka no Ōe (Emperor Tenji)',
		ko: '나카노오에 황자 (덴지 천황)',
		status: 'fictional',
		date: '626–672; r. 668–672',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Nihon Shoki 22 (cap ranks of 603) and 25–27',
		note: 'A deep indigo-purple robe figured with dim roundels, lined in pale blue, with a tall black lacquered cap and a wooden tablet of office. The Yamato court had ranked its officials by cap since 603: twelve grades, each named for a virtue and each with its own silk. The Nihon Shoki names the grades but not the colours; the purple-for-the-highest scheme in every textbook is a later reconstruction. The cut of the robe, wide-sleeved and closed in front, is the continental one that came through Baekje.',
		look: ['Pale blue lining shows at the collar and inside the sleeves', 'The cap is lacquered gauze, stiff, with a tall back', 'The tablet in the belt: a shaku'],
		story: 'In 645 he cuts down Soga no Iruka in the audience hall and begins the Taika reforms. In 663 he sends the fleet that burns at Baekgang trying to restore Baekje, then fortifies the coast and moves the capital to Ōtsu.',
		board: '/ch_tenji.png',
		...fig({
			height: 1.74,
			head: { relic: 'yamato-hat' },
			inner: '#a9c6ea',
			trousers: { color: '#ece7da', wide: 0.115 },
			robe: { color: '#2a2456', figure: { kind: 'brocade', color: '#4f4290' }, hem: 0.12, flare: 0.12, collar: 'right', trim: '#2a2456', sleeve: 0.3 },
			belt: { kind: 'sash', color: '#1a1838' },
			shoes: { color: BLACK, toe: true },
			extras: (m, f) => [tablet(m, f)]
		})
	},
	{
		id: 'yamato-lady',
		nation: 'yamato',
		category: 'women',
		mount: 'mannequin',
		en: 'Yamato court lady of Takamatsuzuka',
		ko: '왜 궁정 여인 (다카마쓰즈카 벽화)',
		status: 'recorded',
		date: 'c. 700',
		size: 'Figure 1.56 m',
		where: 'Takamatsuzuka tomb, Asuka: west wall, group of four women (National Treasure)',
		note: 'Four women walk on the west wall of the Takamatsuzuka tomb, found in 1972. Each wears a long jacket to below the hip in one strong colour, closed across the front and tied with a narrow sash, over a skirt pleated in upright stripes of red, green, blue and white with a frill at the hem. It is the Goguryeo lady’s dress of Susan-ri almost piece for piece, two hundred years on and across the sea, and the best evidence there is for what both courts wore.',
		look: ['Four colours in the skirt where Susan-ri has three', 'The jacket closes to the left: the court did not order right-over-left until 719', 'Compare her with the Goguryeo lady'],
		board: '/research/abroad-takamatsuzuka-women.jpg',
		...fig({
			woman: true,
			height: 1.56,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#b3261a', stripes: ['#b3261a', '#2f6a3a', '#2b4a8a', '#efe6d0'], hem: 0.03, flare: 0.27, pleats: 32, band: '#efe6d0' },
			robe: { color: '#dba52c', hem: 0.68, flare: 0.05, collar: 'left', trim: '#dba52c', trimW: 0.04, sleeve: 0.09 },
			belt: { kind: 'sash', color: '#b3261a' },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'yamato-keiko',
		nation: 'yamato',
		category: 'armour',
		mount: 'mannequin',
		en: 'Yamato warrior in keikō armour',
		ko: '왜 괘갑 무사 (하니와)',
		status: 'excavated',
		date: '6th century',
		size: 'Figure 1.66 m; the clay warrior is 130.5 cm',
		where: 'Haniwa warrior from Iizuka-machi, Ōta, Gunma (Tokyo National Museum, National Treasure)',
		note: 'The clay warrior from Ōta stands a metre thirty high in full keikō, the lamellar armour that reached the islands from the peninsula in the fifth century and replaced the older plate cuirass. A coat of small plates flares over the hips; shoulder and arm guards, and plates down the shin. The helmet has a ridge that runs over the crown and juts at the brow like a beak, with cheek guards hanging beside the face. He wears a sword at the left hip, a bow in the left hand and a quiver on his back, and his trousers are tied below the knee.',
		look: ['A beaked ridge over the helmet: the shōkaku-tsuki kabuto', 'The coat flares like a bell over the hips', 'Compare the plates with Silla’s and Goguryeo’s: the same armour, a century later'],
		yaw: 0.34,
		...fig({
			height: 1.66,
			head: { relic: 'yamato-helm' },
			inner: WHITE,
			trousers: { color: '#e2dac6', wide: 0.12, tie: '#952759' },
			robe: { color: '#d8cfb8', hem: 0.52, flare: 0.07, collar: 'left', trim: '#b9ad8e', sleeve: 0.065 },
			armor: { kind: 'lamellar', look: 'steel', cord: '#5a2a22', skirt: 0.62, shoulders: true, arms: true, greaves: true },
			belt: { kind: 'leather', color: '#3a2218' },
			shoes: { color: '#3a2218', boot: 0.3 },
			carry: [atHip('hwandudaedo', 1.08)]
		})
	},

	/* -------------------------------------------------- myth */
	{
		id: 'haemosu',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Haemosu, son of heaven',
		ko: '해모수',
		status: 'fictional',
		date: 'Trad. 59 BCE',
		size: 'Figure 1.80 m; feathers 27 cm',
		where: 'The chronicle’s board; Yi Gyubo, Lay of King Dongmyeong (1193), quoting the Old History of the Three Kingdoms',
		note: 'Yi Gyubo’s poem gives him two things: 首戴烏羽之冠, 腰帶龍光之劍, on his head a cap of crow feathers, at his waist the sword of dragon light. He comes down to Buyeo in a chariot drawn by five dragons, hears the court in the morning and goes back up at dusk. The chronicle puts the rest in white silk, the colour of Buyeo and of the sun at noon, with a sky-blue sash.',
		look: ['Black crow feathers standing from a small cap', 'A dragon coils round the grip of the sword at his hip', 'White silk, wide-sleeved, with nothing woven in it'],
		story: 'He meets Yuhwa, daughter of the river god Habaek, by the Ungsim pool, wins her from her father in a contest of shape-changing and leaves her. Her son, hatched from an egg, is Jumong.',
		board: '/ch_haemosu.png',
		...fig({
			height: 1.8,
			head: { relic: 'crow-cap' },
			inner: '#bcd6ee',
			trousers: { color: '#f1ede2', wide: 0.115 },
			robe: { color: '#f4f0e6', damask: true, hem: 0.12, flare: 0.12, collar: 'right', trim: '#f4f0e6', sleeve: 0.26 },
			belt: { kind: 'sash', color: '#3f79c4', tails: 2 },
			shoes: { color: '#f1ede2', toe: true },
			pose: 'rest',
			carry: [atHip('dragon-sword', 1.1)]
		})
	},
	{
		id: 'jumong',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Jumong',
		ko: '주몽 (동명성왕)',
		status: 'fictional',
		date: 'Trad. r. 37–19 BCE',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Gwanggaeto stele (414) and Samguk Sagi 13',
		note: 'A red coat over a charcoal under-robe, a red band tied round the brow with the ends loose, a dark sash wound twice and roped, and riding boots. Red is Goguryeo’s colour before there is a Goguryeo. He is dressed for the road, not a court: this is what he wears when he rides south from Buyeo with three companions and the river’s fish and turtles rise to make him a bridge.',
		look: ['The headband’s ends fly behind in the wind', 'Charcoal under red at the collar', 'The horn bow in his hand and the quiver at his hip are the ones in the relic hall'],
		story: 'Son of Haemosu and Yuhwa, hatched from an egg in Buyeo, the best archer in the kingdom at seven. He flees the king’s sons, crosses the Eom River and founds Goguryeo at Jolbon.',
		board: '/ch_jumong.png',
		...fig({
			height: 1.78,
			hair: 'loose',
			headband: '#b3201f',
			inner: CHARCOAL,
			trousers: { color: CHARCOAL, wide: 0.105 },
			robe: { color: '#a8231c', hem: 0.36, flare: 0.08, collar: 'right', trim: '#8a1a16', sleeve: 0.1 },
			belt: { kind: 'sash', color: '#2b2a30', tails: 2 },
			shoes: { color: '#2a1a12', boot: 0.34 },
			pose: 'rest',
			beard: 0.02,
			carry: [bowInHand(), quiverAtHip()]
		})
	},
	{
		id: 'sosuno',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Sosuno',
		ko: '소서노',
		status: 'fictional',
		date: 'Trad. 66–6 BCE',
		size: 'Figure 1.66 m',
		where: 'The chronicle’s board; Samguk Sagi 23, the alternative account of Baekje’s founding',
		note: 'A dusty-rose jacket and skirt with a broad black sash wrapped at the waist. The cut is the old one, jacket long over a full pleated skirt, with nothing of the court about it: she is a merchant’s daughter of Jolbon with her own wealth, and the sash is black because she is twice widowed.',
		look: ['One colour, jacket and skirt, in two weights of silk', 'The black sash is as wide as a hand'],
		story: 'Daughter of Yeon Tabal of Jolbon. She marries Jumong and bankrolls his kingdom; when his first son arrives from Buyeo to inherit it, she takes her own two, Biryu and Onjo, south. Onjo founds Baekje.',
		board: '/ch_sosuno.png',
		...fig({
			woman: true,
			height: 1.66,
			hair: 'updo',
			inner: WHITE,
			skirt: { color: '#bd7f86', hem: 0.03, flare: 0.28, pleats: 24 },
			robe: { color: '#cf9499', damask: true, hem: 0.72, flare: 0.05, collar: 'right', trim: '#b06c74', trimW: 0.045, sleeve: 0.1 },
			belt: { kind: 'sash', color: BLACK, tails: 2 },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'yuhwa',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Lady Yuhwa',
		ko: '유화부인',
		status: 'fictional',
		date: 'Trad. 1st century BCE',
		size: 'Figure 1.62 m',
		where: 'The chronicle’s board; Samguk Sagi 13; Book of Zhou 49, on Goguryeo’s two shrines',
		note: 'Willow Flower, eldest daughter of the river god Habaek, in the pale blue of river water, a long loose robe and her hair half down. The dress is the chronicle’s. Her worship is on record: the Book of Zhou says Goguryeo kept two shrines, one to the god of Buyeo, a woman carved in wood, and one to the god Deunggo, her son the founder, and that these were Habaek’s daughter and Jumong. She is a mother goddess with a temple, not only a character in her son’s story.',
		look: ['River blue, with nothing woven in it', 'One braid left down the back'],
		story: 'Haemosu takes her by the Ungsim pool and leaves her. Her father banishes her; King Geumwa of Buyeo shuts her in a room, where sunlight follows her and she bears an egg. She sends her son south with the five grains, and doves carry him the barley he forgets.',
		board: '/ch_yuhwa.png',
		...fig({
			woman: true,
			height: 1.62,
			hair: 'braid',
			inner: WHITE,
			skirt: { color: '#cfe2ee', hem: 0.03, flare: 0.3, pleats: 18 },
			robe: { color: '#b9d6ea', hem: 0.3, flare: 0.12, collar: 'right', trim: '#e9f1f4', trimW: 0.04, sleeve: 0.22 },
			belt: { kind: 'sash', color: '#e9f1f4', tails: 2 },
			shoes: { color: '#b9d6ea', toe: true }
		})
	},
	{
		id: 'chunjiwang',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'The Heaven–Earth King',
		ko: '천지왕',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.78 m; hoop 19 cm',
		where: 'The chronicle’s board; Cheonjiwang bonpuri, sung in the Chogamje rite of Jeju',
		note: 'The king of heaven in the creation song of Jeju, as an old man: white hair in a topknot, a white beard, a cream robe banded in blue, and a red-brown mantle over one shoulder. The song survives only as shamans sing it; it was first written down in the twentieth century. In his hands is the iron hoop from the relic hall, the one he drops on the head of the miser Sumyung Jangja, where it tightens. The dress is the chronicle’s.',
		look: ['The hoop is iron, not gold, with cock feathers at the temples', 'Blue bands at the collar and the cuffs', 'An old man: the only white topknot in the hall'],
		story: 'He comes down to punish Sumyung Jangja, stays some nights with the lady Chongmyeong, and leaves her two gourd seeds. Her sons Daebyul and Sobyul climb the vines to heaven to find him, and he gives one the living and one the dead.',
		board: '/ch_heaven_earth_king.png',
		...fig({
			height: 1.78,
			hair: 'topknot',
			hairColor: '#dcd8d0',
			beard: 0.09,
			inner: '#2f5a9a',
			trousers: { color: '#e9e2d0', wide: 0.11 },
			robe: { color: '#efe9da', hem: 0.1, flare: 0.13, collar: 'right', trim: '#2f5a9a', trimW: 0.05, sleeve: 0.26 },
			belt: { kind: 'sash', color: '#2f5a9a', tails: 2 },
			cape: { kind: 'cape', color: '#8a3a22', hem: 0.5, wrap: 1.1 },
			shoes: { color: BLACK, toe: true },
			carry: [inBothHands('chunji-band')]
		})
	},
	{
		id: 'daebyul',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Daebyul, the Great Star',
		ko: '대별왕',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.78 m',
		where: 'The chronicle’s board; Cheonjiwang bonpuri',
		note: 'The elder twin, who is given the world of the dead: a black robe with cobalt at the collar and sash, white at the throat, hair tied back. In the song the brothers shoot down the second sun and the second moon with iron bows and make the stars of them. Black and cobalt are the chronicle’s colours for him, and for the country he rules, where the law is clear and nothing is stolen.',
		look: ['Black on black, with one line of cobalt', 'Stand him beside his brother: the cut is the same, the colours reversed'],
		story: 'He wins the contest of flowers fairly, sleeps, and wakes to find his bowl changed for his brother’s. He lets Sobyul keep the living world and tells him what will come of it: thieves, traitors and unfaithful husbands.',
		board: '/ch_big_star.png',
		...fig({
			height: 1.78,
			hair: 'loose',
			inner: WHITE,
			trousers: { color: '#17151a', wide: 0.11 },
			robe: { color: '#17151c', damask: true, hem: 0.14, flare: 0.1, collar: 'right', trim: '#1f3fa0', trimW: 0.035, sleeve: 0.2 },
			belt: { kind: 'sash', color: '#1f3fa0', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'sobyul',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Sobyul, the Little Star',
		ko: '소별왕',
		status: 'fictional',
		date: 'The Tamla creation song',
		size: 'Figure 1.76 m',
		where: 'The chronicle’s board; Cheonjiwang bonpuri',
		note: 'The younger twin, who takes the world of the living by a trick: a white robe with dark cuffs and a dark sash edged in red. On the chronicle’s board the white is streaked with crimson; the hall shows the robe before the stain. He is why, the song says, this world is the disordered one.',
		look: ['White where his brother is black', 'Dark cuffs: the same cut, turned inside out'],
		story: 'The brothers plant flowers to decide who rules the living. His withers, his brother’s blooms; he swaps the bowls while Daebyul sleeps.',
		board: '/ch_little_star.png',
		...fig({
			height: 1.76,
			hair: 'topknot',
			inner: WHITE,
			trousers: { color: '#ece7da', wide: 0.11 },
			robe: { color: '#f3efe6', hem: 0.14, flare: 0.1, collar: 'right', trim: '#f3efe6', trimW: 0.035, sleeve: 0.2, cuff: '#1c1a22' },
			belt: { kind: 'sash', color: '#2a2630', tails: 2 },
			shoes: { color: BLACK }
		})
	},
	{
		id: 'hwanin',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Hwanin',
		ko: '환인',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 1.74 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon, quoting the Old Record',
		note: 'The lord of heaven in the Dangun story gets one sentence in the Samguk Yusa: he knew his son’s mind, looked down on Mount Taebaek, saw that it could benefit mankind widely, and gave him three heavenly seals to rule with. The monk Iryeon, writing in the 1280s, glosses his name as Indra. The chronicle makes him an old man in undyed hemp, with short grey hair and nothing in his hands: the plainest figure in the hall, on purpose.',
		look: ['Hemp, not silk, and no band of any colour', 'Short grey hair: no topknot, no crown'],
		story: 'He sends Hwanung down with three thousand followers and the lords of wind, rain and cloud.',
		board: '/ch_hwanin.png',
		...fig({
			height: 1.74,
			hair: 'bare',
			hairColor: '#a7a39c',
			beard: 0.05,
			inner: '#f1ede2',
			trousers: { color: HEMP, wide: 0.11 },
			robe: { color: '#ebe4d2', hem: 0.12, flare: 0.1, collar: 'right', trim: '#ebe4d2', trimW: 0.04, sleeve: 0.2, loose: true },
			belt: { kind: 'sash', color: '#e2dac6' },
			shoes: { color: '#b89c60' }
		})
	},
	{
		id: 'hwanung',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Hwanung',
		ko: '환웅',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 1.82 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon',
		note: 'Heaven’s son who wants the world of men. He comes down under the sacred sandalwood tree on Mount Taebaek, calls the place the City of God, and with the lords of wind, rain and cloud takes charge of grain, life, sickness, punishment, good and evil: three hundred and sixty human matters. The chronicle dresses him in a robe of the palest blue, edged all down the front in white fur like cloud, with his hair long and a beard.',
		look: ['White fur at the collar and down both front edges', 'Hair left long: he is not of any court'],
		story: 'A bear and a tiger ask him to make them human. He gives them a bundle of mugwort and twenty cloves of garlic and a hundred days in the dark. The tiger leaves. The bear becomes a woman, and he takes human form to give her a child.',
		board: '/ch_hwanung.png',
		...fig({
			height: 1.82,
			hair: 'loose',
			hairColor: '#2a2018',
			beard: 0.05,
			inner: WHITE,
			trousers: { color: '#e4eef2', wide: 0.11 },
			robe: { color: '#dceaf0', hem: 0.1, flare: 0.14, collar: 'open', trim: '#f4f4f0', trimW: 0.06, sleeve: 0.27 },
			belt: { kind: 'sash', color: '#dceaf0' },
			cape: { kind: 'fur', color: '#f1efe8', hem: 1.3 },
			shoes: { color: '#e4eef2', toe: true }
		})
	},
	{
		id: 'ungnyeo',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Ungnyeo, the Bear Woman',
		ko: '웅녀',
		status: 'fictional',
		date: 'Before the founding',
		size: 'Figure 1.60 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon',
		note: 'The bear who kept to the cave. The Samguk Yusa says she ate the mugwort and garlic, stayed out of the sun, and had a woman’s body after three times seven days; then, having no one to marry, she prayed under the sandalwood tree for a child. The chronicle dresses her in white, the first of the white-clad people, with her own bear’s pelt worn as a stole and a braid tied in red.',
		look: ['A brown pelt over white: what she was, worn on what she is', 'The braid ends in a red ribbon'],
		story: 'Hwanung answers her prayer. Her son is Dangun Wanggeom.',
		board: '/ch_ungnyeo.png',
		...fig({
			woman: true,
			height: 1.6,
			hair: 'braid',
			ribbon: '#b3201f',
			inner: WHITE,
			skirt: { color: '#f1ede2', hem: 0.03, flare: 0.3, pleats: 16 },
			robe: { color: '#f4f0e6', hem: 0.6, flare: 0.08, collar: 'right', trim: '#f4f0e6', trimW: 0.04, sleeve: 0.17 },
			belt: { kind: 'sash', color: '#f1ede2' },
			cape: { kind: 'fur', color: '#5a4030', hem: 1.22 },
			shoes: { color: '#b89c60' }
		})
	},
	{
		id: 'dangun',
		unique: true,
		nation: 'myth',
		category: 'founders',
		mount: 'mannequin',
		en: 'Dangun Wanggeom',
		ko: '단군왕검',
		status: 'fictional',
		date: 'Trad. founded Joseon 2333 BCE',
		size: 'Figure 1.84 m',
		where: 'The chronicle’s board; Samguk Yusa 1, Gojoseon; Jewang Ungi (1287)',
		note: 'The founder of the first kingdom: a white coat to the shin, white trousers bound into boots, a broad leather belt, a pelt over one shoulder and a red-brown scarf, with long hair and a full beard. It is the white dress of Buyeo and the fur of its great men, carried back to the beginning, because nothing from his own age says how he dressed. The Samguk Yusa says he set his capital at Pyongyang and called the country Joseon, moved it to Asadal, ruled fifteen hundred years, and became the mountain god at the age of 1,908. The year 2333 BCE is a later reckoning from the same texts.',
		look: ['White, as the Buyeo man wears it two thousand years on', 'A pelt on the left shoulder: his mother’s people', 'Boots and a belt: a king who walks his country'],
		story: 'Son of Hwanung and the Bear Woman. He founds Joseon in the fiftieth year of the sage king Yao, by the Old Record’s count.',
		board: '/ch_dangun.png',
		...fig({
			height: 1.84,
			hair: 'loose',
			hairColor: '#1a1410',
			beard: 0.07,
			inner: WHITE,
			trousers: { color: '#ece7da', wide: 0.105 },
			robe: { color: '#f1ede2', hem: 0.36, flare: 0.08, collar: 'right', trim: '#e2dac6', trimW: 0.045, sleeve: 0.12 },
			belt: { kind: 'leather', color: '#5a3a22' },
			cape: { kind: 'fur', color: '#d8d0c0', hem: 1.28 },
			shoes: { color: '#4a3020', boot: 0.34 }
		})
	},
	{
		id: 'samsin',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Samsin, grandmother of births',
		ko: '삼신할머니',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.56 m',
		where: 'The chronicle’s board; Samseung-halmang bonpuri of Jeju; household worship across Korea',
		note: 'The goddess who gives children and watches them to the age of seven, and who is still given rice, seaweed soup and clear water in houses where a child is born. On the chronicle’s board she is an old woman with white hair pinned with a gold flower, in a deep blue jacket with cream cuffs and a full red skirt. The cut is not ancient: a short jacket over a wide skirt is the hanbok of the last few centuries, which is how shaman paintings show her, and the hall keeps it because that is her image.',
		look: ['The only short jacket in the hall: later dress, on purpose', 'White hair, a gold flower pin', 'Blue over red'],
		story: 'In the Jeju song she wins the right to give births from the Dragon King’s daughter in a contest of flowers, and plants the Western Flower Field where every child’s flower grows.',
		board: '/ch_samsin.png',
		...fig({
			woman: true,
			height: 1.56,
			hair: 'updo',
			hairColor: '#e4e0d8',
			inner: WHITE,
			skirt: { color: '#b8232a', top: 1.26, hem: 0.03, flare: 0.36, pleats: 22 },
			robe: { color: '#1f3f8a', hem: 1.16, collar: 'right', trim: '#f0e9d6', trimW: 0.035, sleeve: 0.075, cuff: '#f0e9d6' },
			shoes: { color: '#f0e9d6', toe: true },
			extras: (m, f) => [...bow(m, f, '#7a1a2a', 1.3), ...pins(m)]
		})
	},
	{
		id: 'yumla',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Yumla, king of the dead',
		ko: '염라대왕',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.80 m',
		where: 'The chronicle’s board; Chasa bonpuri of Jeju; the Ten Kings of Buddhist painting',
		note: 'Yama came to Korea with Buddhism as the fifth of the Ten Kings who judge the dead, and musok took him in: in the Jeju song of the messenger he is the king whom Kangrim is sent to fetch. Temple paintings give him a judge’s cap and a board of scriptures on it. The chronicle strips that off and leaves an old man with a grey topknot and beard, a black robe over orange-red silk, and a long string of wooden beads.',
		look: ['A string of wooden beads to the belt', 'Orange-red shows below the black', 'Grey hair, grey beard, no crown'],
		story: 'Kangrim binds him and makes him promise to come to the magistrate’s court. He comes, answers the case, and takes Kangrim’s soul back with him to be his messenger.',
		board: '/ch_yumla.png',
		...fig({
			height: 1.8,
			hair: 'topknot',
			hairColor: '#8f8c88',
			beard: 0.08,
			inner: '#c8452a',
			skirt: { color: '#c8452a', hem: 0.04, flare: 0.2, pleats: 12 },
			robe: { color: '#16141a', damask: true, hem: 0.34, flare: 0.12, collar: 'right', trim: '#16141a', trimW: 0.05, sleeve: 0.27 },
			belt: { kind: 'sash', color: '#2a262c' },
			shoes: { color: BLACK, toe: true },
			extras: (m, f) => beads(m, f)
		})
	},
	{
		id: 'ibiga',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Ibiga, god of the sky',
		ko: '이비가',
		status: 'fictional',
		date: 'Gaya’s founding legend',
		size: 'Figure 1.82 m',
		where: 'The chronicle’s board; Choe Chiwon’s life of the monk Ijeong, quoted in the Sinjeung Dongguk Yeoji Seungnam 29',
		note: 'Gaya has a second founding story besides the golden eggs. Choe Chiwon wrote in the ninth century that Jeonggyeon, mother goddess of Mount Gaya, was moved by the sky god Ibiga and bore two sons, the first kings of Daegaya and of Geumgwan Gaya. That sentence is all there is of him. The chronicle gives him a blue-violet robe with a wide collar of white fur like cloud, a black sash, and long black hair.',
		look: ['A cloud of white fur round the shoulders', 'Sky colour at dusk: blue toward violet'],
		story: 'He comes down on Mount Gaya to the goddess Jeonggyeon. Their sons are Noejil Juil and Noejil Cheongye, whom the other story calls Ijinasi and Suro.',
		board: '/ch_ibiga.png',
		...fig({
			height: 1.82,
			hair: 'loose',
			inner: WHITE,
			trousers: { color: '#2a2f7a', wide: 0.11 },
			robe: { color: '#4a48b0', damask: true, hem: 0.1, flare: 0.14, collar: 'right', trim: '#34328a', trimW: 0.045, sleeve: 0.28 },
			belt: { kind: 'sash', color: BLACK, tails: 2 },
			cape: { kind: 'fur', color: '#f1efe8', hem: 1.3 },
			shoes: { color: BLACK, toe: true }
		})
	},
	{
		id: 'bari',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Princess Bari',
		ko: '바리공주',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.62 m; hat 48 cm across',
		where: 'The chronicle’s board; the Bari-gongju song of the rites for the dead (Seoul, Hamgyeong and the east coast)',
		note: 'The abandoned seventh daughter who goes to the far side of the world for the water of life and comes back to become the first shaman, the one who leads the dead across. Her song is still sung at the rites for the dead. The chronicle’s board dresses her as she is painted for those rites and adds its own hat: a wide black gat with two orange feathers and red strings, sleeves banded in the five colours, a dark teal over-vest, a cream skirt, and long tassels at the sash. Like Samsin’s, the cut is late; it is the dress the song is sung in.',
		look: ['Sleeves banded in colour: saekdong', 'Two orange feathers in a black hat', 'Tassels in red and yellow hang from the sash'],
		story: 'Thrown away at birth for being a seventh girl, she is the only one of the seven who will go for the water that can raise her father. She works nine years for its keeper, bears him seven sons, and gets back as the bier leaves the gate.',
		board: '/ch_bari.png',
		...fig({
			woman: true,
			height: 1.62,
			hair: 'braid',
			ribbon: '#b3201f',
			head: { relic: 'bari-gat' },
			inner: WHITE,
			skirt: { color: '#efe7d2', hem: 0.03, flare: 0.3, pleats: 20 },
			robe: { color: '#1f4a4f', hem: 0.74, flare: 0.05, collar: 'right', trim: '#16363a', trimW: 0.04, sleeve: 0.13, sleeveBands: ['#c8281e', '#e8c63a', '#2a5fb0', '#efe7d2', '#2f8a4a'] },
			belt: { kind: 'sash', color: '#b3201f', tails: 2 },
			shoes: { color: '#efe7d2', toe: true },
			extras: (m, f) => tassels(m, f, ['#c8281e', '#e8c63a'])
		})
	},
	{
		id: 'kangrim',
		unique: true,
		nation: 'myth',
		category: 'gods',
		mount: 'mannequin',
		en: 'Kangrim, the messenger of death',
		ko: '강림도령 (저승차사)',
		status: 'fictional',
		date: 'Living worship',
		size: 'Figure 1.80 m; hat 50 cm across',
		where: 'The chronicle’s board; Chasa bonpuri of Jeju',
		note: 'A black gat pulled low, white strings under the chin, and a black coat over blue with a vermilion sash. Kangrim is the constable of the Jeju song who goes down alive to arrest the king of the dead and ends as his messenger, the one who comes for each soul with a red paper in his hand. The black hat and black coat are not old: they are how the messenger has been pictured since twentieth-century screens. The chronicle keeps the image because everyone knows it, and says so.',
		look: ['The brim hides the eyes', 'White hat strings on black', 'Blue and vermilion show only at the collar and the sash'],
		story: 'A magistrate with three dead boys to explain sends his boldest officer to fetch Yumla. Kangrim’s wife gives him rice cakes for the road and a needle in his collar; he finds the road, binds the king, and brings back his promise.',
		board: '/ch_kangrim.png',
		...fig({
			height: 1.8,
			hair: 'sides',
			head: { relic: 'reaper-gat' },
			inner: '#2a4fa8',
			trousers: { color: '#17151a', wide: 0.105 },
			robe: { color: '#141318', hem: 0.16, flare: 0.1, collar: 'right', trim: '#141318', trimW: 0.04, sleeve: 0.19 },
			belt: { kind: 'sash', color: '#c8301e', tails: 2 },
			shoes: { color: BLACK }
		})
	}
];

const ATTIRE: HallSpec = {
	id: 'attire',
	exhibits: EXHIBITS,
	categories: {
		royal: { en: 'Thrones', ko: '왕과 여왕' },
		founders: { en: 'Founders & First Kings', ko: '시조와 건국' },
		gods: { en: 'Gods & Heaven', ko: '신과 하늘' },
		court: { en: 'Court & Rank', ko: '관인과 귀족' },
		women: { en: 'Women’s Dress', ko: '여인의 옷' },
		daily: { en: 'Daily Dress & Youth', ko: '평민과 화랑' },
		armour: { en: 'Armour', ko: '갑옷' }
	},
	nationRows: [
		{ nations: ['silla'], categories: ['royal', 'founders', 'court', 'women'], en: 'Silla · throne and court', ko: '신라 · 왕과 조정' },
		{ nations: ['silla', 'gaya'], categories: ['daily', 'armour', 'royal', 'founders'], en: 'Silla in the field · Gaya', ko: '신라의 들과 싸움터 · 가야' },
		['baekje'],
		['goguryeo', 'buyeo', 'joseon'],
		['tang', 'yamato'],
		{ nations: ['myth'], categories: ['gods'], en: 'Myth · the gods', ko: '신화 · 신들' },
		{ nations: ['myth'], categories: ['founders'], en: 'Myth · the founders', ko: '신화 · 시조들' }
	],
	kindRows: [
		{ en: 'Characters · thrones', ko: '인물 · 왕과 여왕', unique: true, categories: ['royal'] },
		{ en: 'Characters · founders', ko: '인물 · 시조', unique: true, categories: ['founders'] },
		{ en: 'Characters · gods', ko: '인물 · 신', unique: true, categories: ['gods'] },
		{ en: 'Characters · court, women and youth', ko: '인물 · 조정·여인·화랑', unique: true, categories: ['court', 'women', 'daily'] },
		{ en: 'Characters · armour', ko: '인물 · 갑옷', unique: true, categories: ['armour'] },
		{ en: 'Types · thrones, court and women', ko: '복식 유형 · 왕·관인·여인', unique: false, categories: ['royal', 'court', 'women'] },
		{ en: 'Types · daily dress and armour', ko: '복식 유형 · 평민·갑옷', unique: false, categories: ['daily', 'armour'] }
	],
	genderRows: [
		{ en: 'Women · thrones, founders and gods', ko: '여성 · 왕·시조·신', gender: 'f', categories: ['royal', 'founders', 'gods'] },
		{ en: 'Women · court and daily dress', ko: '여성 · 조정과 일상', gender: 'f', categories: ['court', 'women', 'daily', 'armour'] },
		{ en: 'Men · thrones', ko: '남성 · 왕', gender: 'm', categories: ['royal'] },
		{ en: 'Men · gods', ko: '남성 · 신', gender: 'm', categories: ['gods'] },
		{ en: 'Men · founders and court', ko: '남성 · 시조와 조정', gender: 'm', categories: ['founders', 'court'] },
		{ en: 'Men · daily dress and youth', ko: '남성 · 평민과 화랑', gender: 'm', categories: ['daily'] },
		{ en: 'Men · armour', ko: '남성 · 갑옷', gender: 'm', categories: ['armour'] }
	],
	wears: { site: 'crowns', find: (id) => relic(id) },
	marks: { unique: { en: 'Character', ko: '인물', seal: '人' }, common: { en: 'Type', ko: '복식 유형' } },
	pitch: 2.2,
	step: 0.36,
	width: 16.6,
	board: { pos: [0, 6.4, 11.4], target: [0, 2.3, -5.6], fov: 46 }
};

export function buildAttire(opts: BuildOptions): SiteBuild {
	return buildHall(ATTIRE, opts);
}
