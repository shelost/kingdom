import * as THREE from 'three';
import type { BuildOptions, SiteBuild, LabelStatus } from './types';
import { buildHall, type ExhibitSpec, type HallGrounds, type HallSpec, type Nation } from './hall';
import { stoneLantern } from './kit';
import { buildTomb, footprint } from './tombModels';
import { loadSite, siteOf } from './tombSites';
import { TOMBS, type Tomb, type TombSide, type TombShape } from '$lib/tombs';
import { TOMB_TEXT } from '$lib/tombText';

/**
 * The hall of tombs: every tomb of the wiki (`src/lib/tombs.ts`) at true size on one open lawn under the
 * sky, as the hall of vehicles sets its ships on a river. A Silla king's double mound beside a Goguryeo
 * stone pyramid and a dolmen, so the sizes argue with each other. There is no building: each tomb stands
 * on its own ground, the whole site baked in Blender (`scripts/blender/tomb-sites.py`, loaded by
 * `tombSites.ts`): mound, kerb, stele, offering table, gate, hall and pines. Until a site has arrived its
 * mound stands in the code-built model of the map (`tombModels.ts`), at true size.
 *
 * What is record and what is not is the tombs' own (see docs/brain/world/tombs.md): the measures are the
 * surveys', who lies there carries its mark (confirmed, speculation, legend, unknown), and the ground,
 * trees, gate and hall round each tomb are the bake's invention.
 */

/**
 * Each site's extent as baked, metres in the glb's own frame: x0, x1, z0, z1 and the top. Measured from
 * the glbs' bounds (read from each glb's accessor bounds), so the rows are laid out by the whole
 * precinct before any site has loaded. A tomb not listed is laid out by its mound alone.
 */
const EXTENT: Record<string, [number, number, number, number, number]> = {
	anak3: [-53.2, 51.7, -53.8, 52.7, 11.3],
	bannam: [-48.9, 46.1, -48.2, 49, 11.9],
	beopheungneung: [-17.1, 15.6, -16.1, 15.2, 11.3],
	cheonchugchong: [-80.7, 85.2, -82.6, 85.5, 13.8],
	daereungwon: [-168.2, 158.5, -165.6, 168.3, 22.6],
	daeseongdong: [-91.5, 87.4, -87.6, 91.3, 11.8],
	daewangam: [-36.6, 36.6, -36.6, 36.6, 4.8],
	dongmyeongneung: [-37, 38.7, -37.4, 39, 12.3],
	gakjeochong: [-41.5, 41.1, -42.5, 41.5, 11.9],
	ganghwadolmen: [-45.4, 46.3, -46.6, 47.1, 9.7],
	gangseodaemyo: [-94.3, 99.4, -98.6, 97.5, 11.6],
	gochangdolmen: [-77.6, 79.1, -77.7, 80.5, 9.6],
	gyebaekmyo: [-15.6, 14.3, -13.4, 13.2, 11.3],
	gyodong: [-136.1, 137, -140.5, 137.2, 13.2],
	heohwangokneung: [-33.2, 35.3, -34.7, 34.6, 11.7],
	janggobong: [-68.6, 66.7, -69.4, 68, 11.7],
	janggunchong: [-68.9, 67.7, -66.6, 70.2, 14.5],
	jindeokneung: [-15.8, 15.4, -15.2, 15.8, 11.1],
	jinheungneung: [-20.1, 18.8, -20.1, 18.7, 11.9],
	jinjineung: [-21.4, 20.1, -18.1, 18.9, 12.1],
	jinpyeongneung: [-33.5, 31.7, -32.2, 33.1, 11.2],
	jisandong: [-169.6, 173.7, -176.3, 172.5, 18.9],
	kiminmunmyo: [-26.2, 26.3, -26.4, 27.7, 11.4],
	kimyushinmyo: [-26.4, 25.7, -25.2, 26.3, 11.1],
	malisan: [-147.4, 148.4, -152.1, 148.6, 18.9],
	michuneung: [-34.9, 34.1, -33.4, 35.3, 12.2],
	muryeongneung: [-16.3, 18.6, -16.5, 18.1, 11.2],
	muyeolneung: [-183.7, 191.2, -191.9, 188.6, 11.8],
	muyongchong: [-36.5, 36.1, -37.4, 36.5, 11.9],
	neungsanri: [-58.5, 56.6, -55.9, 59, 11.5],
	noseori: [-85.2, 85.8, -88, 85.9, 14.3],
	okjeon: [-100.1, 100.3, -96.8, 103.1, 11.9],
	oneung: [-67.3, 67.4, -65.1, 69.3, 13.2],
	seokchon3: [-73.2, 73.9, -75.7, 74.4, 13.5],
	seondeokneung: [-21.8, 21.5, -21.8, 21.9, 12.1],
	songhakdong: [-60.2, 56.8, -59.3, 60.3, 11.6],
	ssangneung: [-66.4, 64.3, -63.5, 67, 11.9],
	suroneung: [-41, 42, -42.6, 41.7, 11.9],
	taewangneung: [-90, 96.9, -86.5, 91.7, 17.2],
};

const SIDE: Record<TombSide, Nation> = { goguryeo: 'goguryeo', baekje: 'baekje', silla: 'silla', gaya: 'gaya', mahan: 'hans', gojoseon: 'joseon' };

/** The kinds of tomb, as rows under the sort by kind. */
const KIND: Record<TombShape['kind'], string> = {
	stepped: 'stepped',
	square: 'square',
	round: 'round',
	gourd: 'joined',
	keyhole: 'joined',
	dolmen: 'dolmen',
	searock: 'sea'
};

const HIDDEN = new THREE.MeshBasicMaterial({ visible: false });
let moundMat: THREE.MeshStandardMaterial | null = null;

/** A tomb as a hall piece: its baked site once it arrives, its code-built mound until then. */
function tombPiece(t: Tomb): () => THREE.Group {
	return () => {
		const g = new THREE.Group();
		const e = EXTENT[t.id];
		if (e) {
			// the whole precinct, unseen, so the row keeps room for the site before it has come
			const [x0, x1, z0, z1, top] = e;
			const box = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, top + 1.4, z1 - z0), HIDDEN);
			box.position.set((x0 + x1) / 2, (top - 1.4) / 2, (z0 + z1) / 2);
			box.visible = false;
			box.raycast = () => {};
			g.add(box);
		}
		moundMat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
		const mound = new THREE.Mesh(buildTomb(t), moundMat);
		mound.receiveShadow = true;
		g.add(mound);
		void loadSite(t.id).then(() => {
			const site = siteOf(t.id);
			if (!site) return;
			g.remove(mound);
			mound.geometry.dispose();
			site.traverse((o) => (o.raycast = () => {}));
			g.add(site);
		});
		return g;
	};
}

function exhibit(t: Tomb): ExhibitSpec {
	const x = TOMB_TEXT[t.id];
	const status: LabelStatus = t.sure === 'story' ? 'recorded' : 'standing';
	const size = Math.round(footprint(t.shape));
	return {
		id: t.id,
		nation: SIDE[t.side],
		category: KIND[t.shape.kind],
		mount: 'ground',
		unique: true,
		en: t.en,
		ko: t.ko,
		status,
		date: t.from < 0 ? `${-t.from} BCE` : `${t.from}`,
		size: `About ${size} m across`,
		where: x?.known ?? t.note,
		note: x?.look ?? t.note,
		look: x ? [`Who lies there: ${x.lies.en}`] : undefined,
		story: x?.story,
		// the bigger first along a row, so a dolmen is seen against a king's mound
		rank: -size,
		yaw: 0.5,
		make: tombPiece(t)
	};
}

const EXHIBITS: ExhibitSpec[] = TOMBS.map(exhibit);

/** Pines round the lawn's near edge and stone lanterns at its head, as at a kept royal tomb. */
function lawn(o: HallGrounds): void {
	const { b, forest, foot } = o;
	let seed = 11;
	const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
	const front = foot.z1 + 30;
	for (let x = foot.x0 - 40; x <= foot.x1 + 40; x += 14 + rand() * 10) {
		if (Math.abs(x) < 60) continue;
		forest.add('pine', x, 0, front + rand() * 30, 12 + rand() * 6);
	}
	for (let z = foot.z1; z > foot.z0; z -= 30 + rand() * 20)
		for (const sx of [-1, 1]) forest.add(rand() < 0.7 ? 'pine' : 'zelkova', sx * (Math.max(-foot.x0, foot.x1) + 30 + rand() * 20), 0, z, 12 + rand() * 6);
	for (const sx of [-1, 1]) stoneLantern(b, sx * 6, 0, foot.z1 + 12);
}

const TOMB_HALL: HallSpec = {
	id: 'tombs',
	exhibits: EXHIBITS,
	sign: { en: 'Tombs', ko: '무덤' },
	categories: {
		stepped: { en: 'Stone Pyramids', ko: '돌무지무덤', sign: { en: 'Pyramids', ko: '돌무지' } },
		square: { en: 'Square Mounds over Painted Chambers', ko: '방대형 봉토무덤', sign: { en: 'Square', ko: '방대형' } },
		round: { en: 'Round Mounds', ko: '원형 봉토무덤', sign: { en: 'Round', ko: '원형' } },
		joined: { en: 'Double and Keyhole Mounds', ko: '표형분·전방후원형', sign: { en: 'Joined', ko: '표형·장고형' } },
		dolmen: { en: 'Dolmens', ko: '고인돌', sign: { en: 'Dolmens', ko: '고인돌' } },
		sea: { en: 'In the Sea', ko: '바다의 무덤', sign: { en: 'Sea', ko: '바다' } }
	},
	nationRows: [['goguryeo'], ['baekje', 'hans'], ['silla'], ['gaya'], ['joseon']],
	kindRows: [{ en: 'Tombs', ko: '무덤', unique: true, categories: ['stepped', 'square', 'round', 'joined', 'dolmen', 'sea'] }],
	marks: { unique: { en: 'Tomb', ko: '무덤', seal: '陵' }, common: { en: 'Type', ko: '유형' } },
	sorts: ['nation', 'category'],
	start: { sort: 'nation' },
	// the great precincts (Daereungwon, Muyeol's, the Gaya ridges) run to some 380 m: the rows lie that far apart
	pitch: 400,
	step: 0,
	width: 1100,
	open: true,
	// from high over the near edge of the lawn, the field of tombs running away to the hills
	board: { pos: [0, 620, 760], target: [0, 0, -560], fov: 50 },
	grounds: lawn
};

export function buildTombs(opts: BuildOptions): SiteBuild {
	return buildHall(TOMB_HALL, opts);
}

/** The hall's tombs by name, for the stage's search: nothing is modelled. */
export const exhibitNames = (): { id: string; en: string; ko: string }[] => EXHIBITS.map(({ id, en, ko }) => ({ id, en, ko }));
