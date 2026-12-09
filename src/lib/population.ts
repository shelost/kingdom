/**
 * Where the people lived: the population centres that deepen a nation's colour on the Political map.
 * Each centre is a soft spot, its weight how many people crowded round it, so Silla reads dark and
 * saturated round Surabol and pale on the empty Taebaek ridges, Tang dark on the Wei and the Yellow
 * River plain, Yamato dark in the Nara basin and on the Kawachi plain.
 *
 * What is real. The places are RECORD (capitals and great towns named in the Samguk Sagi, the Samguk
 * Yusa, the dynastic histories, the Nihon Shoki, or found by archaeology). The few household counts
 * that survive are RECORD:
 *   - Silla's capital at its height, 178,936 households (Samguk Yusa, 진한 조);
 *   - Sabi at its height, 152,300 households (Samguk Yusa, 남부여 조);
 *   - Baekje at its fall, 760,000 households, and Goguryeo at its fall, 697,000 (Old Book of Tang,
 *     Samguk Sagi);
 *   - Lelang commandery in 2 CE, 62,812 households (Han Shu, geography treatise);
 *   - Tang's census of 639, some three million households (Old Book of Tang, geography treatise).
 * Japan's numbers are modern estimates (some five million people in the 8th century). Each centre's
 * `weight` and reach are INVENTION: the chronicle's estimate, scaled from those figures and from the
 * size of the tombs, walls and temples, and only relative within a frame.
 */
import { cosmosProject } from '$lib/cosmos';

export type PopulationSure = 'record' | 'approx';

export interface PopulationCentre {
	id: string;
	en: string;
	lon: number;
	lat: number;
	/** How far its countryside reaches, in km. */
	km: number;
	/** Relative crowding, 0–1 (1: a great capital). Estimated. */
	weight: number;
	from: number;
	to: number;
	/** `record`: the place is named or dug where it stands; `approx`: the spot is placed for a region. */
	sure: PopulationSure;
	note?: string;
}

const END = 2100;
const c = (id: string, en: string, lon: number, lat: number, km: number, weight: number, from: number, to: number, sure: PopulationSure = 'record', note?: string): PopulationCentre => ({ id, en, lon, lat, km, weight, from, to, sure, note });

export const POPULATION_CENTRES: PopulationCentre[] = [
	// ── Silla, Gaya, and the southeast ──
	c('saro', 'Saro (early Surabol)', 129.21, 35.84, 32, 0.5, -57, 299),
	c('surabol', 'Surabol (Geumseong)', 129.21, 35.84, 48, 1, 300, 935, 'record', 'Samguk Yusa: 178,936 households at its height, 1,360 wards, 35 gold-entry houses.'),
	c('donggyeong', 'Donggyeong (Gyeongju)', 129.21, 35.84, 34, 0.45, 936, END),
	c('dalgubeol', 'Dalgubeol (Daegu) and Aryang', 128.6, 35.87, 34, 0.4, 100, END, 'record', 'King Sinmun meant to move the capital here in 689.'),
	c('sangju', 'Sangju', 128.16, 36.41, 30, 0.32, 525, END),
	c('haseo', 'Haseo (Gangneung)', 128.9, 37.75, 24, 0.26, 512, END),
	c('geumgwan', 'Geumgwan Gaya (Gimhae)', 128.88, 35.23, 30, 0.6, 42, 532, 'record', 'The iron port of the south, trading to Lelang and Wa.'),
	c('gimhae-sogyeong', 'Geumgwan small capital (Gimhae)', 128.88, 35.23, 26, 0.42, 533, END),
	c('daegaya', 'Daegaya (Goryeong)', 128.27, 35.73, 26, 0.48, 400, 562),
	c('ara', 'Ara Gaya (Haman)', 128.41, 35.27, 22, 0.34, 100, 560),
	c('jungwon', 'Jungwon small capital (Chungju)', 127.93, 36.97, 26, 0.4, 557, END, 'record', 'Gugwon from 557, one of the five small capitals from 685.'),
	c('bukwon', 'Bukwon small capital (Wonju)', 127.95, 37.34, 22, 0.3, 678, END),
	c('seowon', 'Seowon small capital (Cheongju)', 127.49, 36.64, 24, 0.34, 685, END),
	c('namwon', 'Namwon small capital', 127.39, 35.42, 22, 0.3, 685, END),

	// ── Baekje and the southwest ──
	c('wiryeseong', 'Wiryeseong (Hanseong)', 127.12, 37.53, 40, 0.8, -18, 475, 'record', 'Pungnap and Mongchon fortresses on the Han.'),
	c('hansan', 'Hansan-ju (the Han basin)', 127.15, 37.5, 34, 0.42, 476, 1066),
	c('namgyeong', 'Namgyeong (Seoul)', 127.0, 37.57, 34, 0.48, 1067, END),
	c('ungjin', 'Ungjin (Gongju)', 127.12, 36.46, 34, 0.78, 475, 538),
	c('ungju', 'Ungjin, the old capital', 127.12, 36.46, 26, 0.34, 539, END),
	c('sabi', 'Sabi (Buyeo)', 126.91, 36.28, 46, 1, 538, 660, 'record', 'Samguk Yusa: 152,300 households at its height. Baekje at its fall: 760,000 households.'),
	c('sabi-after', 'Buyeo after the fall', 126.91, 36.28, 22, 0.25, 661, END),
	c('geumma', 'Geumma (Iksan)', 127.06, 35.99, 26, 0.5, 600, 660, 'record', 'Wanggung-ri palace and Mireuk-sa, King Mu’s second seat.'),
	c('yeongsan', 'The Yeongsan basin (Naju)', 126.71, 35.03, 34, 0.42, -100, END, 'record', 'Mahan’s great jar-coffin mounds; the rice of the southwest.'),
	c('wansan', 'Wansan (Jeonju)', 127.15, 35.82, 28, 0.4, 685, END, 'record', 'Wansan-ju from 685; Hubaekje’s capital 900–936.'),
	c('mujin', 'Mujin (Gwangju)', 126.85, 35.16, 24, 0.32, 685, END),

	// ── Goguryeo, the north and Liaodong ──
	c('jolbon', 'Jolbon', 125.36, 41.27, 26, 0.45, -37, 3),
	c('gungnae', 'Gungnae (Ji’an)', 126.18, 41.12, 38, 0.9, 3, 427, 'record', 'The capital on the middle Yalu, its tombs in thousands.'),
	c('gungnae-after', 'Gungnae, one of the three capitals', 126.18, 41.12, 28, 0.45, 428, 668),
	c('wanggeom', 'Wanggeom-seong and Lelang (Pyongyang)', 125.75, 39.02, 36, 0.7, -194, 313, 'record', 'Han Shu: Lelang commandery, 62,812 households in 2 CE.'),
	c('pyongyang', 'Pyongyang (Jangan-seong)', 125.75, 39.02, 50, 1, 427, 668, 'record', 'Goguryeo at its fall: 697,000 households, 176 fortresses.'),
	c('pyongyang-tang', 'Pyongyang under the protectorate', 125.75, 39.02, 22, 0.25, 669, 918),
	c('seogyeong', 'Seogyeong (Pyongyang)', 125.75, 39.02, 36, 0.6, 919, END),
	c('hanseong-gg', 'Hanseong (Jaeryeong), the third capital', 125.6, 38.4, 30, 0.4, 450, 668, 'record', 'Sui Shu: the third of Goguryeo’s three capitals.'),
	c('hwanghae', 'The Hwanghae plains', 125.95, 38.2, 34, 0.28, -100, END, 'approx'),
	c('liaodong', 'Liaodong-seong (Liaoyang)', 123.17, 41.27, 40, 0.6, 404, 668, 'record', 'Xiangping, the Han commandery seat, then Goguryeo’s great western fortress.'),
	c('xiangping', 'Xiangping (Liaoyang)', 123.17, 41.27, 34, 0.42, -200, 403),
	c('liaoyang-after', 'Liaoyang', 123.17, 41.27, 30, 0.35, 669, END),
	c('sinseong', 'Sinseong (Fushun)', 123.9, 41.88, 24, 0.28, 350, 668),
	c('ansi', 'Ansi and the lower Liao', 122.7, 40.7, 28, 0.3, 350, 668, 'approx'),
	c('buyeo', 'Buyeo’s capital (Jilin)', 126.55, 43.84, 34, 0.48, -200, 494),
	c('buyeo-seong', 'Buyeo-seong', 126.55, 43.84, 26, 0.26, 495, 926),
	c('chaekseong', 'Chaekseong (Hunchun)', 130.32, 42.86, 24, 0.25, 400, 784),
	c('hamheung', 'The Hamheung plain (Okjeo)', 127.53, 39.92, 28, 0.3, -100, END, 'approx'),

	// ── Balhae ──
	c('dongmo', 'Dongmo-san (Dunhua)', 128.23, 43.37, 28, 0.45, 698, 741),
	c('junggyeong', 'Junggyeong (Helong)', 128.95, 42.6, 26, 0.42, 742, 755),
	c('sanggyeong', 'Sanggyeong (Ning’an)', 129.1, 43.95, 40, 0.8, 756, 926, 'record', 'Laid out on Chang’an’s grid; one of the great cities of the north.'),
	c('donggyeong-bh', 'Donggyeong (Hunchun)', 130.32, 42.86, 26, 0.4, 785, 926),

	// ── Goryeo ──
	c('songak', 'Songak', 126.55, 37.97, 24, 0.25, 500, 918),
	c('gaegyeong', 'Gaegyeong (Kaesong)', 126.55, 37.97, 46, 1, 919, END),

	// ── Japan ──
	c('makimuku', 'Makimuku and the Yamato basin', 135.84, 34.55, 36, 0.7, 200, 400, 'record', 'The first great kofun, Hashihaka.'),
	c('asuka', 'Asuka and the Yamato basin', 135.82, 34.47, 42, 1, 401, 709),
	c('heijo', 'Heijō-kyō (Nara)', 135.79, 34.69, 46, 1, 710, 784),
	c('nara-after', 'Nara', 135.79, 34.69, 32, 0.45, 785, END),
	c('heian', 'Heian-kyō (Kyoto)', 135.76, 35.01, 46, 1, 794, END),
	c('naniwa', 'Naniwa and the Kawachi plain', 135.52, 34.66, 40, 0.62, 400, END, 'record', 'Mozu and Furuichi, the greatest kofun; Naniwa’s palaces from 645.'),
	c('kibi', 'Kibi (Okayama)', 133.8, 34.67, 34, 0.45, 250, END, 'record', 'Tsukuriyama, the fourth-largest kofun.'),
	c('izumo', 'Izumo', 132.76, 35.37, 26, 0.32, 100, END),
	c('tsukushi', 'Tsukushi (Hakata, Dazaifu)', 130.45, 33.55, 32, 0.48, -100, END, 'record', 'Na’s king of the gold seal (57 CE); Dazaifu from 664.'),
	c('omi', 'Ōmi', 135.9, 35.05, 26, 0.36, 400, END),
	c('owari', 'Owari', 136.9, 35.17, 26, 0.3, 300, END),
	c('kenu', 'Kamitsukeno (Gunma)', 139.07, 36.3, 30, 0.36, 400, END, 'record', 'The east’s densest kofun fields.'),
	c('musashi', 'Musashi', 139.5, 35.75, 32, 0.28, 600, END, 'approx'),
	c('hyuga', 'Hyūga (Saitobaru)', 131.4, 32.1, 22, 0.24, 300, 700),

	// ── China ──
	c('changan-han', 'Chang’an', 108.94, 34.27, 90, 1, -202, 24),
	c('changan-mid', 'Chang’an', 108.94, 34.27, 70, 0.5, 25, 581),
	c('changan', 'Chang’an (Daxing)', 108.94, 34.27, 100, 1, 582, 906, 'record', 'Tang’s capital, near a million people in the 8th century (estimate).'),
	c('changan-after', 'Chang’an', 108.94, 34.27, 60, 0.4, 907, END),
	c('luoyang-han', 'Luoyang', 112.45, 34.62, 90, 1, 25, 310),
	c('luoyang-lo', 'Luoyang', 112.45, 34.62, 70, 0.45, -770, 24),
	c('luoyang-ruin', 'Luoyang', 112.45, 34.62, 60, 0.4, 311, 493),
	c('luoyang-wei', 'Luoyang (Northern Wei)', 112.45, 34.62, 85, 0.85, 494, 534),
	c('luoyang-mid', 'Luoyang', 112.45, 34.62, 60, 0.4, 535, 604),
	c('luoyang', 'Luoyang, the eastern capital', 112.45, 34.62, 90, 0.9, 605, 906),
	c('luoyang-after', 'Luoyang', 112.45, 34.62, 70, 0.55, 907, END),
	c('ye', 'Ye (Linzhang)', 114.6, 36.33, 70, 0.6, 204, 577, 'record', 'Cao Wei’s, then Eastern Wei’s and Northern Qi’s capital.'),
	c('pingcheng', 'Pingcheng (Datong)', 113.3, 40.08, 60, 0.6, 398, 494),
	c('jiankang', 'Jiankang (Nanjing)', 118.78, 32.05, 80, 0.9, 229, 589),
	c('nanjing-after', 'Jiangning (Nanjing)', 118.78, 32.05, 60, 0.4, 590, END),
	c('yangzhou', 'Yangzhou', 119.42, 32.39, 70, 0.65, 590, END, 'record', 'Where the Grand Canal meets the Yangtze; Tang’s richest market.'),
	c('chengdu', 'Chengdu', 104.07, 30.67, 80, 0.6, -300, END),
	c('jinyang', 'Jinyang (Taiyuan)', 112.55, 37.87, 60, 0.45, -300, END),
	c('ji', 'Ji, Youzhou (Beijing)', 116.4, 39.9, 70, 0.45, -300, END),
	c('bianzhou', 'Bianzhou (Kaifeng)', 114.35, 34.8, 60, 0.45, 590, 959),
	c('kaifeng', 'Kaifeng', 114.35, 34.8, 90, 1, 960, 1127),
	c('hangzhou', 'Hangzhou', 120.16, 30.27, 60, 0.45, 590, 1126),
	c('linan', 'Lin’an (Hangzhou)', 120.16, 30.27, 90, 1, 1127, END),
	c('suzhou', 'Suzhou', 120.62, 31.3, 55, 0.42, 300, END),
	c('jiangling', 'Jiangling (Jingzhou)', 112.19, 30.35, 60, 0.45, -300, END),
	c('linzi', 'Linzi and Qingzhou', 118.3, 36.8, 70, 0.5, -300, END, 'record', 'Qi’s capital, the largest city of the Warring States.'),
	c('dingzhou', 'Dingzhou and the Hebei plain', 115.0, 38.5, 80, 0.45, -200, END, 'approx'),
	c('weizhou', 'Weizhou (Daming)', 115.15, 36.28, 70, 0.4, -200, END, 'approx'),
	c('xuzhou', 'Pengcheng (Xuzhou)', 117.2, 34.26, 60, 0.4, -200, END),
	c('bozhou', 'Bozhou and the Huai plain', 116.0, 33.85, 70, 0.35, -200, END, 'approx'),
	c('handan', 'Handan', 114.5, 36.6, 50, 0.32, -400, 203),
	c('longcheng', 'Longcheng (Chaoyang)', 120.45, 41.57, 40, 0.42, 342, 436, 'record', 'The Former Yan’s and Northern Yan’s capital.'),
	c('yingzhou', 'Yingzhou (Chaoyang)', 120.45, 41.57, 34, 0.28, 437, END, 'record', 'Tang’s frontier hub against the Khitan and Goguryeo.'),
	c('dengzhou', 'Donglai and Dengzhou', 120.75, 37.6, 40, 0.28, -200, END, 'approx', 'The Shandong ports for the crossing to Korea.'),
	c('guangzhou', 'Panyu (Guangzhou)', 113.26, 23.13, 60, 0.4, -200, END)
];

export function populationAt(year: number): PopulationCentre[] {
	return POPULATION_CENTRES.filter((p) => year >= p.from && year <= p.to);
}

export interface PopulationPaint {
	year: number;
	/** Canvas size in pixels, and pixels per sheet unit. */
	w: number;
	h: number;
	k: number;
	light: boolean;
	/** Sets a context to sheet units. */
	sheet: (ctx: CanvasRenderingContext2D) => void;
	scratch: (role: string, w: number, h: number) => HTMLCanvasElement;
}

/** Sheet units per km at a place, through the lens (the fish-eye swells the peninsula). */
function unitsPerKm(lon: number, lat: number): number {
	const [x0, y0] = cosmosProject(lon, lat - 0.25);
	const [x1, y1] = cosmosProject(lon, lat + 0.25);
	return Math.hypot(x1 - x0, y1 - y0) / 55.5;
}

/**
 * Deepen the nations' paint on `paint` (a canvas holding only the nations' fills) where people
 * crowded, and thin it where few lived. The colour deepens by multiplying with itself, so blue goes to
 * a saturated deep blue and yellow to gold, never to grey.
 */
export function paintPopulation(paint: HTMLCanvasElement, o: PopulationPaint): void {
	const live = populationAt(o.year);
	if (!live.length) return;
	const { w, h } = o;
	const dens = o.scratch('pop-density', w, h);
	const dc = dens.getContext('2d')!;
	dc.setTransform(1, 0, 0, 1, 0, 0);
	dc.globalCompositeOperation = 'source-over';
	dc.globalAlpha = 1;
	dc.clearRect(0, 0, w, h);
	o.sheet(dc);
	/* the spots add up: two towns side by side make one crowded plain */
	dc.globalCompositeOperation = 'lighter';
	for (const p of live) {
		const [x, y] = cosmosProject(p.lon, p.lat);
		/* the reach doubles as the bell's radius; China's plains were wider than a peninsula valley */
		const r = p.km * (p.lon < 122 ? 1.5 : 1.25) * unitsPerKm(p.lon, p.lat);
		if (!(r > 0)) continue;
		const a = p.weight;
		const g = dc.createRadialGradient(x, y, 0, x, y, r);
		/* a broad bell, not a dot: the town and the farmland that fed it */
		g.addColorStop(0, `rgba(255,255,255,${a})`);
		g.addColorStop(0.3, `rgba(255,255,255,${a * 0.72})`);
		g.addColorStop(0.6, `rgba(255,255,255,${a * 0.32})`);
		g.addColorStop(0.85, `rgba(255,255,255,${a * 0.08})`);
		g.addColorStop(1, 'rgba(255,255,255,0)');
		dc.fillStyle = g;
		dc.fillRect(x - r, y - r, r * 2, r * 2);
	}
	dc.setTransform(1, 0, 0, 1, 0, 0);
	dc.globalCompositeOperation = 'source-over';

	/* the paint where people were, to multiply back onto itself */
	const deep = o.scratch('pop-deep', w, h);
	const pc = deep.getContext('2d')!;
	pc.setTransform(1, 0, 0, 1, 0, 0);
	pc.globalCompositeOperation = 'source-over';
	pc.globalAlpha = 1;
	pc.clearRect(0, 0, w, h);
	pc.drawImage(paint, 0, 0);
	pc.globalCompositeOperation = 'destination-in';
	pc.drawImage(dens, 0, 0);
	pc.globalCompositeOperation = 'source-over';

	/* the empty land: everywhere, less what the spots cover */
	const thin = o.scratch('pop-thin', w, h);
	const tc = thin.getContext('2d')!;
	tc.setTransform(1, 0, 0, 1, 0, 0);
	tc.globalCompositeOperation = 'source-over';
	tc.globalAlpha = 1;
	tc.fillStyle = '#000';
	tc.fillRect(0, 0, w, h);
	tc.globalCompositeOperation = 'destination-out';
	tc.drawImage(dens, 0, 0);
	tc.globalCompositeOperation = 'source-over';

	const ctx = paint.getContext('2d')!;
	ctx.save();
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	ctx.globalCompositeOperation = 'multiply';
	ctx.globalAlpha = o.light ? 1 : 0.85;
	ctx.drawImage(deep, 0, 0);
	/* a second pass in the cores: a crowded capital reads as deep as the colour goes */
	ctx.globalAlpha = o.light ? 0.6 : 0.45;
	ctx.drawImage(deep, 0, 0);
	ctx.globalCompositeOperation = 'destination-out';
	ctx.globalAlpha = o.light ? 0.34 : 0.3;
	ctx.drawImage(thin, 0, 0);
	ctx.restore();
}
